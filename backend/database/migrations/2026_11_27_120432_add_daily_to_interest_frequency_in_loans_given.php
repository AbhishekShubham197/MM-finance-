<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (DB::getDriverName() === 'sqlite') {
            Schema::table('loans_given', function (Blueprint $table) {
                $table->string('interest_frequency')->default('monthly')->change();
            });
            return;
        }
        DB::statement("ALTER TABLE `loans_given` MODIFY COLUMN `interest_frequency` ENUM('daily','weekly','monthly','quarterly','yearly','custom') NOT NULL DEFAULT 'monthly'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::getDriverName() === 'sqlite') {
            return;
        }
        DB::statement("ALTER TABLE `loans_given` MODIFY COLUMN `interest_frequency` ENUM('monthly','yearly','custom') NOT NULL DEFAULT 'monthly'");
    }
};