<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('loans_given', function (Blueprint $table) {
            $table->boolean('fine_enabled')->default(true)->after('total_fine_paid');
            $table->string('fine_frequency', 20)->default('daily')->after('fine_enabled'); // daily, weekly, monthly, yearly
            $table->string('fine_type', 20)->default('fixed')->after('fine_frequency'); // fixed, percentage
            $table->decimal('fine_amount', 15, 2)->default(10.00)->after('fine_type');
            $table->decimal('fine_percentage', 5, 2)->default(1.00)->after('fine_amount');
            $table->integer('fine_grace_period_days')->default(0)->after('fine_percentage');
            $table->decimal('max_fine_limit', 15, 2)->default(0.00)->after('fine_grace_period_days');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('loans_given', function (Blueprint $table) {
            $table->dropColumn([
                'fine_enabled',
                'fine_frequency',
                'fine_type',
                'fine_amount',
                'fine_percentage',
                'fine_grace_period_days',
                'max_fine_limit',
            ]);
        });
    }
};