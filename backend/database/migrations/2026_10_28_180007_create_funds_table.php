<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('funds', function (Blueprint $table) {
            $table->id();
            $table->string('fund_code')->unique();
            $table->string('fund_name');
            $table->enum('category', [
                'own_capital',
                'borrowed_funds',
                'investor_borrowed',
                'lent_to_customers',
                'available_for_lending',
                'reserved_future',
                'bank_funds',
                'cash_in_hand'
            ])->default('own_capital');
            $table->string('provider_name')->nullable();
            $table->decimal('principal_amount', 15, 2)->default(0.00);
            $table->decimal('interest_rate', 8, 2)->default(0.00);
            $table->enum('interest_rate_type', ['monthly', 'yearly', 'custom'])->default('yearly');
            $table->enum('interest_calculation_method', ['flat', 'reducing_balance', 'simple', 'compound', 'custom'])->default('flat');
            $table->date('start_date')->nullable();
            $table->date('maturity_date')->nullable();
            $table->enum('repayment_frequency', ['daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'lump_sum'])->default('monthly');
            $table->decimal('total_interest_payable', 15, 2)->default(0.00);
            $table->decimal('total_amount_payable', 15, 2)->default(0.00);
            $table->decimal('amount_repaid', 15, 2)->default(0.00);
            $table->decimal('outstanding_amount', 15, 2)->default(0.00);
            $table->foreignId('account_id')->nullable()->constrained('accounts')->nullOnDelete();
            $table->enum('status', ['active', 'matured', 'closed', 'cancelled'])->default('active');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('funds');
    }
};
