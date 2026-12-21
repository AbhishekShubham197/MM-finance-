<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Add profile_photo to customers if missing
        Schema::table('customers', function (Blueprint $table) {
            if (!Schema::hasColumn('customers', 'profile_photo')) {
                $table->string('profile_photo')->nullable()->after('full_name');
            }
        });

        // Create entity_photos table for Customers and Clients (supports multiple photos + profile flag)
        if (!Schema::hasTable('entity_photos')) {
            Schema::create('entity_photos', function (Blueprint $table) {
                $table->id();
                $table->enum('entity_type', ['customer', 'client']);
                $table->unsignedBigInteger('entity_id');
                $table->string('file_path');
                $table->string('original_name')->nullable();
                $table->string('mime_type', 100)->nullable();
                $table->unsignedBigInteger('file_size')->default(0);
                $table->boolean('is_profile')->default(false);
                $table->string('caption')->nullable();
                $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();

                $table->index(['entity_type', 'entity_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('entity_photos');

        Schema::table('customers', function (Blueprint $table) {
            if (Schema::hasColumn('customers', 'profile_photo')) {
                $table->dropColumn('profile_photo');
            }
        });
    }
};
