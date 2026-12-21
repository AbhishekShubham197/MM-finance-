<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transactions', function (Blueprint $table) {
            $table->id();
            $table->string('transaction_number')->unique();
            $table->date('transaction_date');
            $table->enum('transaction_type', [
                'loan_disbursement',
                'loan_repayment',
                'principal_received',
                'interest_received',
                'principal_repaid',
                'interest_paid',
                'fund_transfer',
                'capital_introduced',
                'capital_withdrawn',
                'expense',
                'salary_payment',
                'associate_commission',
                'bank_deposit',
                'bank_withdrawal',
                'other'
            ]);
            $table->enum('type_flow', ['inflow', 'outflow', 'transfer'])->default('inflow'); // Helper for cash flow calculation
            $table->decimal('amount', 15, 2);
            $table->decimal('fee_amount', 15, 2)->default(0.00);
            $table->foreignId('account_id')->constrained('accounts')->cascadeOnDelete();
            $table->string('related_entity_type')->nullable(); // customer, associate, employee, lender, fund
            $table->unsignedBigInteger('related_entity_id')->nullable();
            $table->unsignedBigInteger('related_loan_id')->nullable();
            $table->enum('payment_method', ['cash', 'bank_transfer', 'upi', 'cheque', 'other'])->default('cash');
            $table->string('reference_number')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('status', ['posted', 'reversed', 'pending_approval'])->default('posted');
            $table->boolean('is_reversed')->default(false);
            $table->unsignedBigInteger('reversed_transaction_id')->nullable();
            $table->text('reversal_reason')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transactions');
    }
};
