<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Customer;
use App\Models\EntityPhoto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class PhotoController extends Controller
{
    private function resolveEntity(string $entityType, int $entityId)
    {
        if (!in_array($entityType, ['customer', 'client'], true)) {
            abort(404, 'Invalid entity type');
        }
        return $entityType === 'customer'
            ? Customer::findOrFail($entityId)
            : Client::findOrFail($entityId);
    }

    /**
     * List all photos for a customer or client
     */
    public function index(string $entityType, int $entityId): JsonResponse
    {
        $entity = $this->resolveEntity($entityType, $entityId);
        $photos = EntityPhoto::where('entity_type', $entityType)
            ->where('entity_id', $entity->id)
            ->orderByDesc('is_profile')
            ->orderByDesc('id')
            ->get();

        return response()->json([
            'profile_photo_url' => $entity->profile_photo_url,
            'photos' => $photos,
        ]);
    }

    /**
     * Upload single profile photo and/or multiple additional photos
     */
    public function store(Request $request, string $entityType, int $entityId): JsonResponse
    {
        $entity = $this->resolveEntity($entityType, $entityId);

        $request->validate([
            'profile_photo' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:5120',
            'photos' => 'nullable|array',
            'photos.*' => 'file|mimes:jpg,jpeg,png,webp|max:5120',
            'caption' => 'nullable|string|max:255',
        ]);

        if (!$request->hasFile('profile_photo') && !$request->hasFile('photos')) {
            return response()->json(['message' => 'Please select at least one photo (JPG, JPEG, PNG, or WEBP).'], 422);
        }

        $folder = "{$entityType}s/{$entity->id}";
        $uploaded = [];

        DB::beginTransaction();
        try {
            if ($request->hasFile('profile_photo')) {
                $file = $request->file('profile_photo');
                $path = $file->store($folder, 'public');

                EntityPhoto::where('entity_type', $entityType)
                    ->where('entity_id', $entity->id)
                    ->where('is_profile', true)
                    ->update(['is_profile' => false]);

                $photo = EntityPhoto::create([
                    'entity_type' => $entityType,
                    'entity_id' => $entity->id,
                    'file_path' => $path,
                    'original_name' => $file->getClientOriginalName(),
                    'mime_type' => $file->getClientMimeType(),
                    'file_size' => $file->getSize(),
                    'is_profile' => true,
                    'caption' => $request->input('caption', 'Profile Photo'),
                    'uploaded_by' => $request->user()?->id,
                ]);

                $entity->profile_photo = $path;
                $entity->save();
                $uploaded[] = $photo;
            }

            if ($request->hasFile('photos')) {
                foreach ($request->file('photos') as $file) {
                    $path = $file->store($folder, 'public');
                    $isFirstProfile = !$entity->profile_photo && empty($uploaded);

                    $photo = EntityPhoto::create([
                        'entity_type' => $entityType,
                        'entity_id' => $entity->id,
                        'file_path' => $path,
                        'original_name' => $file->getClientOriginalName(),
                        'mime_type' => $file->getClientMimeType(),
                        'file_size' => $file->getSize(),
                        'is_profile' => $isFirstProfile,
                        'caption' => $request->input('caption'),
                        'uploaded_by' => $request->user()?->id,
                    ]);

                    if ($isFirstProfile) {
                        $entity->profile_photo = $path;
                        $entity->save();
                    }
                    $uploaded[] = $photo;
                }
            }

            DB::commit();
            return response()->json([
                'message' => count($uploaded) . ' photo(s) uploaded successfully',
                'uploaded' => $uploaded,
                'profile_photo_url' => $entity->fresh()->profile_photo_url,
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Photo upload failed: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Update photo: replace file, update caption, or set as main profile photo
     */
    public function update(Request $request, EntityPhoto $photo): JsonResponse
    {
        $request->validate([
            'is_profile' => 'nullable|boolean',
            'caption' => 'nullable|string|max:255',
            'photo' => 'nullable|file|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        $entity = $this->resolveEntity($photo->entity_type, $photo->entity_id);

        DB::beginTransaction();
        try {
            if ($request->hasFile('photo')) {
                if (Storage::disk('public')->exists($photo->file_path)) {
                    Storage::disk('public')->delete($photo->file_path);
                }
                $file = $request->file('photo');
                $newPath = $file->store("{$photo->entity_type}s/{$photo->entity_id}", 'public');
                $photo->file_path = $newPath;
                $photo->original_name = $file->getClientOriginalName();
                $photo->mime_type = $file->getClientMimeType();
                $photo->file_size = $file->getSize();

                if ($photo->is_profile) {
                    $entity->profile_photo = $newPath;
                    $entity->save();
                }
            }

            if ($request->has('caption')) {
                $photo->caption = $request->input('caption');
            }

            if ($request->boolean('is_profile')) {
                EntityPhoto::where('entity_type', $photo->entity_type)
                    ->where('entity_id', $photo->entity_id)
                    ->where('id', '!=', $photo->id)
                    ->update(['is_profile' => false]);
                $photo->is_profile = true;
                $entity->profile_photo = $photo->file_path;
                $entity->save();
            }

            $photo->save();
            DB::commit();

            return response()->json([
                'message' => 'Photo updated successfully',
                'photo' => $photo->fresh(),
                'profile_photo_url' => $entity->fresh()->profile_photo_url,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to update photo: ' . $e->getMessage()], 500);
        }
    }

    /**
     * Delete a photo and its physical file from storage
     */
    public function destroy(EntityPhoto $photo): JsonResponse
    {
        $entity = $this->resolveEntity($photo->entity_type, $photo->entity_id);
        $wasProfile = $photo->is_profile || ($entity->profile_photo === $photo->file_path);

        DB::beginTransaction();
        try {
            if (Storage::disk('public')->exists($photo->file_path)) {
                Storage::disk('public')->delete($photo->file_path);
            }
            $photo->delete();

            if ($wasProfile) {
                $nextPhoto = EntityPhoto::where('entity_type', $entity instanceof Customer ? 'customer' : 'client')
                    ->where('entity_id', $entity->id)
                    ->orderByDesc('id')
                    ->first();

                if ($nextPhoto) {
                    $nextPhoto->is_profile = true;
                    $nextPhoto->save();
                    $entity->profile_photo = $nextPhoto->file_path;
                } else {
                    $entity->profile_photo = null;
                }
                $entity->save();
            }

            DB::commit();
            return response()->json([
                'message' => 'Photo deleted successfully',
                'profile_photo_url' => $entity->fresh()->profile_photo_url,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();
            return response()->json(['message' => 'Failed to delete photo: ' . $e->getMessage()], 500);
        }
    }
}
