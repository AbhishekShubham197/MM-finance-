<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('associates', function (Blueprint $table) {
            $table->id();
            $table->string('associate_code')->unique();
            $table->string('full_name');
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->text('address')->nullable();
            $table->date('joining_date')->nullable();
            $table->enum('commission_type', ['fixed', 'percentage_principal', 'percentage_interest', 'custom'])->default('percentage_principal');
            $table->decimal('commission_rate', 8, 2)->default(0.00); // e.g. 1.50% or flat amount
            $table->decimal('commission_payable', 15, 2)->default(0.00);
            $table->decimal('commission_paid', 15, 2)->default(0.00);
            $table->decimal('commission_outstanding', 15, 2)->default(0.00);
            $table->enum('status', ['active', 'inactive'])->default('active');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('associates');
    }
};
