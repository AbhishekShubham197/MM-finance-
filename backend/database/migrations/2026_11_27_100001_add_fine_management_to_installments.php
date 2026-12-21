<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. loan_installments table
        Schema::table('loan_installments', function (Blueprint $table) {
            if (!Schema::hasColumn('loan_installments', 'fine_amount')) {
                $table->decimal('fine_amount', 15, 2)->default(0.00)->after('total_due');
            }
            if (!Schema::hasColumn('loan_installments', 'fine_paid')) {
                $table->decimal('fine_paid', 15, 2)->default(0.00)->after('fine_amount');
            }
            if (!Schema::hasColumn('loan_installments', 'overdue_days')) {
                $table->integer('overdue_days')->default(0)->after('fine_paid');
            }
            if (!Schema::hasColumn('loan_installments', 'last_fine_calculated_at')) {
                $table->date('last_fine_calculated_at')->nullable()->after('overdue_days');
            }
        });

        // 2. loans_given table
        Schema::table('loans_given', function (Blueprint $table) {
            if (!Schema::hasColumn('loans_given', 'total_fine')) {
                $table->decimal('total_fine', 15, 2)->default(0.00)->after('total_payable');
            }
            if (!Schema::hasColumn('loans_given', 'total_fine_paid')) {
                $table->decimal('total_fine_paid', 15, 2)->default(0.00)->after('total_fine');
            }
            if (!Schema::hasColumn('loans_given', 'first_due_date')) {
                $table->date('first_due_date')->nullable()->after('start_date');
            }
            if (!Schema::hasColumn('loans_given', 'completion_date')) {
                $table->date('completion_date')->nullable()->after('maturity_date');
            }
        });
    }

    public function down(): void
    {
        Schema::table('loan_installments', function (Blueprint $table) {
            $table->dropColumn(['fine_amount', 'fine_paid', 'overdue_days', 'last_fine_calculated_at']);
        });

        Schema::table('loans_given', function (Blueprint $table) {
            $table->dropColumn(['total_fine', 'total_fine_paid', 'first_due_date', 'completion_date']);
        });
    }
};
