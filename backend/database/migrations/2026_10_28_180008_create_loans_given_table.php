<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('loans_given', function (Blueprint $table) {
            $table->id();
            $table->string('loan_code')->unique();
            $table->foreignId('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('loan_agreement_number')->unique();
            $table->decimal('principal_amount', 15, 2);
            $table->decimal('interest_rate', 8, 2); // e.g., 2% per month or 18% per year
            $table->enum('interest_frequency', ['monthly', 'yearly', 'custom'])->default('monthly');
            $table->enum('interest_calculation_method', ['flat', 'reducing_balance', 'simple', 'compound'])->default('flat');
            $table->date('start_date');
            $table->date('maturity_date')->nullable();
            $table->enum('repayment_frequency', ['daily', 'weekly', 'monthly', 'quarterly', 'lump_sum'])->default('monthly');
            $table->integer('number_of_installments')->default(1);
            $table->decimal('installment_amount', 15, 2)->default(0.00);
            $table->decimal('processing_fee', 15, 2)->default(0.00);
            $table->decimal('other_charges', 15, 2)->default(0.00);
            $table->decimal('total_expected_interest', 15, 2)->default(0.00);
            $table->decimal('total_expected_repayment', 15, 2)->default(0.00);
            $table->decimal('amount_disbursed', 15, 2)->default(0.00);
            $table->decimal('amount_repaid', 15, 2)->default(0.00);
            $table->decimal('principal_outstanding', 15, 2)->default(0.00);
            $table->decimal('interest_outstanding', 15, 2)->default(0.00);
            $table->date('next_due_date')->nullable();
            $table->foreignId('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->enum('status', [
                'draft',
                'pending_approval',
                'approved',
                'active',
                'overdue',
                'closed',
                'rejected',
                'cancelled'
            ])->default('draft');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('loans_given');
    }
};
