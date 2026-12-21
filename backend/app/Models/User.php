<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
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
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
            'custom_permissions' => 'array',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function associate()
    {
        return $this->belongsTo(Associate::class);
    }

    public function employee()
    {
        return $this->belongsTo(Employee::class);
    }

    public function auditLogs()
    {
        return $this->hasMany(AuditLog::class);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin';
    }

    /**
     * Check if user has permission for a specific module and action
     */
    public function hasPermission(string $module, string $action): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        if ($this->status !== 'active') {
            return false;
        }

        // Custom individual overrides
        if ($this->custom_permissions && is_array($this->custom_permissions)) {
            if (isset($this->custom_permissions[$module][$action])) {
                return (bool) $this->custom_permissions[$module][$action];
            }
        }

        // Role defaults
        $rolePermissions = [
            'manager' => [
                'dashboard' => ['view' => true],
                'clients' => ['view' => true, 'create' => true, 'edit' => true],
                'customers' => ['view' => true, 'create' => true, 'edit' => true],
                'associates' => ['view' => true],
                'employees' => ['view' => true],
                'funds' => ['view' => true],
                'loans_given' => ['view' => true, 'create' => true, 'edit' => true],
                'repayments' => ['view' => true, 'create' => true],
                'loans_taken' => ['view' => true],
                'transactions' => ['view' => true, 'create' => true],
                'expenses' => ['view' => true, 'create' => true],
                'accounts' => ['view' => true],
                'reports' => ['view' => true],
            ],
            'accountant' => [
                'dashboard' => ['view' => true],
                'clients' => ['view' => true],
                'customers' => ['view' => true],
                'repayments' => ['view' => true, 'create' => true],
                'loans_given' => ['view' => true],
                'loans_taken' => ['view' => true, 'create' => true],
                'transactions' => ['view' => true, 'create' => true, 'approve' => true],
                'expenses' => ['view' => true, 'create' => true, 'approve' => true],
                'accounts' => ['view' => true, 'create' => true, 'edit' => true],
                'transfers' => ['view' => true, 'create' => true],
                'reports' => ['view' => true, 'export' => true],
                'profit_loss' => ['view' => true, 'export' => true],
            ],
            'associate' => [
                'dashboard' => ['view' => true],
                'clients' => ['view' => true, 'create' => true],
                'customers' => ['view' => true, 'create' => true],
                'loans_given' => ['view' => true, 'create' => true],
                'repayments' => ['view' => true],
                'commissions' => ['view' => true],
            ],
            'employee' => [
                'dashboard' => ['view' => true],
                'clients' => ['view' => true, 'create' => true],
                'customers' => ['view' => true, 'create' => true],
                'loans_given' => ['view' => true, 'create' => true],
                'repayments' => ['view' => true, 'create' => true],
                'expenses' => ['view' => true, 'create' => true],
            ],
            'client' => [
                'profile' => ['view' => true],
                'loans' => ['view' => true],
                'repayments' => ['view' => true],
                'receipts' => ['view' => true, 'download' => true],
            ],
            'customer' => [
                'profile' => ['view' => true],
                'loans' => ['view' => true],
                'repayments' => ['view' => true],
                'receipts' => ['view' => true, 'download' => true],
            ],
        ];

        return $rolePermissions[$this->role][$module][$action] ?? false;
    }
}
