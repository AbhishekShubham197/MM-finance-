<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('phone')->nullable()->after('email');
            $table->enum('role', ['super_admin', 'manager', 'accountant', 'associate', 'employee', 'client', 'customer'])->default('client')->after('phone');
            $table->enum('status', ['active', 'inactive', 'blocked'])->default('active')->after('role');
            $table->json('custom_permissions')->nullable()->after('status');
            $table->string('avatar')->nullable()->after('custom_permissions');
            $table->foreignId('client_id')->nullable()->after('avatar')->constrained('clients')->nullOnDelete();
            $table->foreignId('customer_id')->nullable()->after('client_id')->constrained('customers')->nullOnDelete();
            $table->foreignId('associate_id')->nullable()->after('customer_id')->constrained('associates')->nullOnDelete();
            $table->foreignId('employee_id')->nullable()->after('associate_id')->constrained('employees')->nullOnDelete();
            $table->timestamp('last_login_at')->nullable()->after('remember_token');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['client_id']);
            $table->dropForeign(['customer_id']);
            $table->dropForeign(['associate_id']);
            $table->dropForeign(['employee_id']);
            $table->dropColumn([
                'phone',
                'role',
                'status',
                'custom_permissions',
                'avatar',
                'client_id',
                'customer_id',
                'associate_id',
                'employee_id',
                'last_login_at',
            ]);
        });
    }
};
