<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class EntityPhoto extends Model
{
    use HasFactory;

    protected $fillable = [
        'entity_type',
        'entity_id',
        'file_path',
        'original_name',
        'mime_type',
        'file_size',
        'is_profile',
        'caption',
        'uploaded_by',
    ];

    protected $appends = ['url'];

    protected function casts(): array
    {
        return [
            'is_profile' => 'boolean',
            'file_size' => 'integer',
        ];
    }

    public function getUrlAttribute(): string
    {
        return url('/storage/' . ltrim($this->file_path, '/'));
    }
}
