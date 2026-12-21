<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Update clients table with client_type and unique phone
        Schema::table('clients', function (Blueprint $table) {
            if (!Schema::hasColumn('clients', 'client_type')) {
                $table->enum('client_type', ['fixed_deposit', 'normal_interest'])
                    ->default('normal_interest')
                    ->after('client_code');
            }
        });

        // Add unique index on phone if not already unique
        Schema::table('clients', function (Blueprint $table) {
            $table->string('phone', 20)->nullable(false)->change();
            $table->unique('phone', 'clients_phone_unique');
        });

        // 2. Create client_deposits table for Fixed Deposit Clients
        if (!Schema::hasTable('client_deposits')) {
            Schema::create('client_deposits', function (Blueprint $table) {
                $table->id();
                $table->string('deposit_code')->unique();
                $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
                $table->decimal('deposit_amount', 15, 2);
                $table->decimal('interest_rate', 8, 2);
                $table->enum('interest_calculation_type', ['monthly', 'yearly'])->default('yearly');
                $table->date('deposit_start_date');
                $table->integer('duration_value');
                $table->enum('duration_unit', ['days', 'months', 'years'])->default('months');
                $table->date('maturity_date');
                $table->enum('interest_payout_type', ['monthly', 'quarterly', 'yearly', 'at_maturity'])->default('at_maturity');
                $table->decimal('total_interest_amount', 15, 2)->default(0.00);
                $table->decimal('total_maturity_amount', 15, 2)->default(0.00);
                $table->decimal('interest_paid', 15, 2)->default(0.00);
                $table->decimal('principal_withdrawn', 15, 2)->default(0.00);
                $table->decimal('remaining_principal', 15, 2)->default(0.00);
                $table->enum('status', ['active', 'matured', 'closed'])->default('active');
                $table->text('notes')->nullable();
                $table->timestamp('closed_at')->nullable();
                $table->timestamps();
            });
        }

        // 3. Create client_deposit_transactions table for FD interest payouts & withdrawals
        if (!Schema::hasTable('client_deposit_transactions')) {
            Schema::create('client_deposit_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('client_deposit_id')->constrained('client_deposits')->cascadeOnDelete();
                $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
                $table->enum('transaction_type', ['deposit', 'interest_payout', 'partial_withdrawal', 'full_withdrawal', 'account_closed']);
                $table->date('payment_date');
                $table->decimal('amount', 15, 2);
                $table->decimal('principal_component', 15, 2)->default(0.00);
                $table->decimal('interest_component', 15, 2)->default(0.00);
                $table->string('payment_method')->default('bank_transfer');
                $table->string('reference_number')->nullable();
                $table->text('notes')->nullable();
                $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        // 4. Extend loans_taken for Normal Interest Clients
        Schema::table('loans_taken', function (Blueprint $table) {
            if (!Schema::hasColumn('loans_taken', 'expected_return_date')) {
                $table->date('expected_return_date')->nullable()->after('maturity_date');
            }
            if (!Schema::hasColumn('loans_taken', 'interest_payment_frequency')) {
                $table->string('interest_payment_frequency')->default('monthly')->after('return_method');
            }
            if (!Schema::hasColumn('loans_taken', 'principal_return_amount')) {
                $table->decimal('principal_return_amount', 15, 2)->default(0.00)->after('amount_returned');
            }
            if (!Schema::hasColumn('loans_taken', 'interest_paid')) {
                $table->decimal('interest_paid', 15, 2)->default(0.00)->after('principal_return_amount');
            }
            if (!Schema::hasColumn('loans_taken', 'pending_interest')) {
                $table->decimal('pending_interest', 15, 2)->default(0.00)->after('interest_paid');
            }
        });

        // 5. Extend loan_taken_repayments with payment_type (interest_payment / principal_return / combined)
        Schema::table('loan_taken_repayments', function (Blueprint $table) {
            if (!Schema::hasColumn('loan_taken_repayments', 'payment_type')) {
                $table->enum('payment_type', ['interest_payment', 'principal_return', 'combined'])
                    ->default('combined')
                    ->after('payment_date');
            }
        });
    }

    public function down(): void
    {
        Schema::table('loan_taken_repayments', function (Blueprint $table) {
            if (Schema::hasColumn('loan_taken_repayments', 'payment_type')) {
                $table->dropColumn('payment_type');
            }
        });

        Schema::table('loans_taken', function (Blueprint $table) {
            foreach (['expected_return_date', 'interest_payment_frequency', 'principal_return_amount', 'interest_paid', 'pending_interest'] as $col) {
                if (Schema::hasColumn('loans_taken', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::dropIfExists('client_deposit_transactions');
        Schema::dropIfExists('client_deposits');

        Schema::table('clients', function (Blueprint $table) {
            $table->dropUnique('clients_phone_unique');
            if (Schema::hasColumn('clients', 'client_type')) {
                $table->dropColumn('client_type');
            }
        });
    }
};
