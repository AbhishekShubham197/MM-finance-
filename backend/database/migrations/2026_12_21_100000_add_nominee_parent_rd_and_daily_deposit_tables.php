<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Add Father/Mother (S/O, D/O) and Nominee details to customers
        Schema::table('customers', function (Blueprint $table) {
            if (!Schema::hasColumn('customers', 'son_of')) {
                $table->string('son_of')->nullable()->after('full_name');
            }
            if (!Schema::hasColumn('customers', 'daughter_of')) {
                $table->string('daughter_of')->nullable()->after('son_of');
            }
            if (!Schema::hasColumn('customers', 'nominee_name')) {
                $table->string('nominee_name')->nullable()->after('notes');
            }
            if (!Schema::hasColumn('customers', 'nominee_phone')) {
                $table->string('nominee_phone', 20)->nullable()->after('nominee_name');
            }
            if (!Schema::hasColumn('customers', 'nominee_address')) {
                $table->text('nominee_address')->nullable()->after('nominee_phone');
            }
            if (!Schema::hasColumn('customers', 'nominee_relationship')) {
                $table->string('nominee_relationship', 100)->nullable()->after('nominee_address');
            }
        });

        // 2. Add Father/Mother (S/O, D/O) and expand client_type on clients
        Schema::table('clients', function (Blueprint $table) {
            if (!Schema::hasColumn('clients', 'son_of')) {
                $table->string('son_of')->nullable()->after('full_name');
            }
            if (!Schema::hasColumn('clients', 'daughter_of')) {
                $table->string('daughter_of')->nullable()->after('son_of');
            }
        });

        if (DB::getDriverName() === 'sqlite') {
            Schema::table('clients', function (Blueprint $table) {
                $table->string('client_type')->default('normal_interest')->change();
            });
        } else {
            DB::statement("ALTER TABLE `clients` MODIFY COLUMN `client_type` ENUM('fixed_deposit','normal_interest','recurring_deposit','daily_deposit') NOT NULL DEFAULT 'normal_interest'");
        }

        // 3. Create recurring_deposits table
        if (!Schema::hasTable('recurring_deposits')) {
            Schema::create('recurring_deposits', function (Blueprint $table) {
                $table->id();
                $table->string('rd_code')->unique();
                $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
                $table->decimal('deposit_amount', 15, 2);
                $table->string('deposit_frequency', 30)->default('monthly'); // daily, weekly, monthly, quarterly, yearly
                $table->decimal('interest_rate', 8, 2)->default(0.00);
                $table->string('interest_calculation_type', 20)->default('yearly'); // monthly, yearly
                $table->date('start_date');
                $table->integer('duration_value')->default(12);
                $table->string('duration_unit', 20)->default('months'); // days, months, years
                $table->date('maturity_date');
                $table->decimal('total_deposited_amount', 15, 2)->default(0.00);
                $table->decimal('total_interest_earned', 15, 2)->default(0.00);
                $table->string('status', 30)->default('active'); // active, matured, closed
                $table->text('notes')->nullable();
                $table->timestamp('closed_at')->nullable();
                $table->timestamps();
            });
        }

        // 4. Create recurring_deposit_transactions table
        if (!Schema::hasTable('recurring_deposit_transactions')) {
            Schema::create('recurring_deposit_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('recurring_deposit_id')->constrained('recurring_deposits')->cascadeOnDelete();
                $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
                $table->string('transaction_type', 40)->default('deposit'); // deposit, withdrawal, interest_payout, account_closed
                $table->date('payment_date');
                $table->decimal('amount', 15, 2);
                $table->string('payment_method', 40)->default('cash');
                $table->string('reference_number', 100)->nullable();
                $table->text('notes')->nullable();
                $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        // 5. Create daily_deposits table
        if (!Schema::hasTable('daily_deposits')) {
            Schema::create('daily_deposits', function (Blueprint $table) {
                $table->id();
                $table->string('daily_deposit_code')->unique();
                $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
                $table->decimal('target_amount', 15, 2);
                $table->decimal('total_accumulated', 15, 2)->default(0.00);
                $table->decimal('interest_rate', 8, 2)->default(0.00);
                $table->date('start_date');
                $table->date('target_reached_at')->nullable();
                $table->boolean('interest_applied')->default(false);
                $table->decimal('interest_amount', 15, 2)->default(0.00);
                $table->decimal('final_amount', 15, 2)->default(0.00);
                $table->string('status', 30)->default('active'); // active, target_reached, closed
                $table->text('notes')->nullable();
                $table->timestamp('closed_at')->nullable();
                $table->timestamps();
            });
        }

        // 6. Create daily_deposit_transactions table
        if (!Schema::hasTable('daily_deposit_transactions')) {
            Schema::create('daily_deposit_transactions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('daily_deposit_id')->constrained('daily_deposits')->cascadeOnDelete();
                $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
                $table->string('transaction_type', 40)->default('daily_deposit'); // daily_deposit, interest_applied, withdrawal, account_closed
                $table->date('payment_date');
                $table->decimal('amount', 15, 2);
                $table->string('payment_method', 40)->default('cash');
                $table->string('reference_number', 100)->nullable();
                $table->text('notes')->nullable();
                $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_deposit_transactions');
        Schema::dropIfExists('daily_deposits');
        Schema::dropIfExists('recurring_deposit_transactions');
        Schema::dropIfExists('recurring_deposits');

        Schema::table('clients', function (Blueprint $table) {
            foreach (['son_of', 'daughter_of'] as $col) {
                if (Schema::hasColumn('clients', $col)) {
                    $table->dropColumn($col);
                }
            }
        });

        Schema::table('customers', function (Blueprint $table) {
            foreach (['son_of', 'daughter_of', 'nominee_name', 'nominee_phone', 'nominee_address', 'nominee_relationship'] as $col) {
                if (Schema::hasColumn('customers', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
