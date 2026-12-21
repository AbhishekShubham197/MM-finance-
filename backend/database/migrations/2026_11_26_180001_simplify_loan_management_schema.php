<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Customers
        Schema::table('customers', function (Blueprint $table) {
            if (!Schema::hasColumn('customers', 'id_proof')) {
                $table->string('id_proof')->nullable()->after('address');
            }
        });

        // 2. Loans Given
        Schema::table('loans_given', function (Blueprint $table) {
            if (!Schema::hasColumn('loans_given', 'duration_value')) {
                $table->integer('duration_value')->nullable()->after('interest_rate');
            }
            if (!Schema::hasColumn('loans_given', 'duration_unit')) {
                $table->string('duration_unit')->default('months')->after('duration_value'); // days, months
            }
            if (!Schema::hasColumn('loans_given', 'interest_type')) {
                $table->string('interest_type')->default('monthly')->after('duration_unit'); // daily, monthly, yearly
            }
            if (!Schema::hasColumn('loans_given', 'payment_type')) {
                $table->string('payment_type')->default('monthly')->after('interest_type'); // daily, weekly, monthly, custom
            }
            if (!Schema::hasColumn('loans_given', 'total_interest')) {
                $table->decimal('total_interest', 15, 2)->default(0.00)->after('installment_amount');
            }
            if (!Schema::hasColumn('loans_given', 'total_payable')) {
                $table->decimal('total_payable', 15, 2)->default(0.00)->after('total_interest');
            }
            if (!Schema::hasColumn('loans_given', 'remaining_amount')) {
                $table->decimal('remaining_amount', 15, 2)->default(0.00)->after('amount_repaid');
            }
        });

        // 3. Loan Repayments
        Schema::table('loan_repayments', function (Blueprint $table) {
            if (!Schema::hasColumn('loan_repayments', 'installment_number')) {
                $table->integer('installment_number')->default(1)->after('payment_date');
            }
            if (!Schema::hasColumn('loan_repayments', 'remaining_balance')) {
                $table->decimal('remaining_balance', 15, 2)->default(0.00)->after('total_amount');
            }
            if (!Schema::hasColumn('loan_repayments', 'remarks')) {
                $table->text('remarks')->nullable()->after('notes');
            }
        });

        // 4. Clients
        Schema::table('clients', function (Blueprint $table) {
            if (!Schema::hasColumn('clients', 'id_proof')) {
                $table->string('id_proof')->nullable()->after('address');
            }
        });

        // 5. Loans Taken
        Schema::table('loans_taken', function (Blueprint $table) {
            if (!Schema::hasColumn('loans_taken', 'client_id')) {
                $table->foreignId('client_id')->nullable()->after('id')->constrained('clients')->nullOnDelete();
            }
            if (!Schema::hasColumn('loans_taken', 'interest_type')) {
                $table->string('interest_type')->default('monthly')->after('interest_rate'); // daily, monthly, yearly
            }
            if (!Schema::hasColumn('loans_taken', 'return_duration_value')) {
                $table->integer('return_duration_value')->nullable()->after('interest_type');
            }
            if (!Schema::hasColumn('loans_taken', 'return_duration_unit')) {
                $table->string('return_duration_unit')->default('months')->after('return_duration_value');
            }
            if (!Schema::hasColumn('loans_taken', 'return_method')) {
                $table->string('return_method')->default('monthly')->after('return_duration_unit'); // daily, weekly, monthly, custom
            }
            if (!Schema::hasColumn('loans_taken', 'amount_received')) {
                $table->decimal('amount_received', 15, 2)->default(0.00)->after('return_method');
            }
            if (!Schema::hasColumn('loans_taken', 'total_interest')) {
                $table->decimal('total_interest', 15, 2)->default(0.00)->after('amount_received');
            }
            if (!Schema::hasColumn('loans_taken', 'total_return_amount')) {
                $table->decimal('total_return_amount', 15, 2)->default(0.00)->after('total_interest');
            }
            if (!Schema::hasColumn('loans_taken', 'amount_returned')) {
                $table->decimal('amount_returned', 15, 2)->default(0.00)->after('total_return_amount');
            }
            if (!Schema::hasColumn('loans_taken', 'remaining_amount')) {
                $table->decimal('remaining_amount', 15, 2)->default(0.00)->after('amount_returned');
            }
            if (!Schema::hasColumn('loans_taken', 'installment_amount')) {
                $table->decimal('installment_amount', 15, 2)->default(0.00)->after('remaining_amount');
            }
            if (!Schema::hasColumn('loans_taken', 'remarks')) {
                $table->text('remarks')->nullable()->after('notes');
            }
        });

        // 6. Loan Taken Repayments
        Schema::table('loan_taken_repayments', function (Blueprint $table) {
            if (!Schema::hasColumn('loan_taken_repayments', 'client_id')) {
                $table->foreignId('client_id')->nullable()->after('loan_taken_id')->constrained('clients')->nullOnDelete();
            }
            if (!Schema::hasColumn('loan_taken_repayments', 'installment_number')) {
                $table->integer('installment_number')->default(1)->after('payment_date');
            }
            if (!Schema::hasColumn('loan_taken_repayments', 'remaining_balance')) {
                $table->decimal('remaining_balance', 15, 2)->default(0.00)->after('total_paid');
            }
            if (!Schema::hasColumn('loan_taken_repayments', 'remarks')) {
                $table->text('remarks')->nullable()->after('notes');
            }
        });

        // 7. Backup Records
        if (!Schema::hasTable('backup_records')) {
            Schema::create('backup_records', function (Blueprint $table) {
                $table->id();
                $table->string('filename');
                $table->string('file_path')->nullable();
                $table->string('type')->default('backup'); // backup, export, restore
                $table->unsignedBigInteger('file_size')->default(0);
                $table->string('status')->default('completed');
                $table->integer('records_count')->default(0);
                $table->text('notes')->nullable();
                $table->timestamps();
            });
        }

        // Initialize total_payable / remaining_amount for existing records if any
        DB::statement("UPDATE loans_given SET 
            total_interest = total_expected_interest,
            total_payable = total_expected_repayment,
            remaining_amount = (total_expected_repayment - amount_repaid)
            WHERE total_payable = 0");

        DB::statement("UPDATE loans_taken SET 
            amount_received = principal_amount,
            total_interest = total_interest_payable,
            total_return_amount = total_amount_payable,
            amount_returned = amount_repaid,
            remaining_amount = (total_amount_payable - amount_repaid)
            WHERE total_return_amount = 0");
    }

    public function down(): void
    {
        Schema::dropIfExists('backup_records');
    }
};
