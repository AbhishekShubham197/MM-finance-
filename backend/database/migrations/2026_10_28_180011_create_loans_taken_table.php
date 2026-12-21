<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('loans_taken', function (Blueprint $table) {
            $table->id();
            $table->string('borrowing_code')->unique();
            $table->string('lender_name');
            $table->enum('lender_type', ['individual', 'associate', 'investor', 'financial_institution', 'other'])->default('individual');
            $table->foreignId('associate_id')->nullable()->constrained('associates')->nullOnDelete();
            $table->decimal('principal_amount', 15, 2);
            $table->decimal('interest_rate', 8, 2);
            $table->enum('interest_frequency', ['monthly', 'yearly'])->default('monthly');
            $table->enum('interest_calculation_method', ['flat', 'reducing_balance', 'simple', 'compound'])->default('flat');
            $table->date('borrowing_date');
            $table->date('maturity_date')->nullable();
            $table->enum('repayment_frequency', ['monthly', 'quarterly', 'yearly', 'lump_sum'])->default('monthly');
            $table->decimal('total_interest_payable', 15, 2)->default(0.00);
            $table->decimal('total_amount_payable', 15, 2)->default(0.00);
            $table->decimal('amount_repaid', 15, 2)->default(0.00);
            $table->decimal('outstanding_principal', 15, 2)->default(0.00);
            $table->decimal('outstanding_interest', 15, 2)->default(0.00);
            $table->date('next_due_date')->nullable();
            $table->foreignId('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->enum('status', ['active', 'overdue', 'closed'])->default('active');
            $table->string('agreement_document')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('loans_taken');
    }
};
