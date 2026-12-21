<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Employee extends Model
{
    use HasFactory;

    protected $fillable = [
        'employee_code',
        'full_name',
        'phone',
        'email',
        'address',
        'designation',
        'department',
        'joining_date',
        'salary',
        'payment_frequency',
        'assigned_branch',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'joining_date' => 'date',
            'salary' => 'decimal:2',
        ];
    }

    public function user()
    {
        return $this->hasOne(User::class);
    }

    public function clients()
    {
        return $this->hasMany(Client::class, 'assigned_employee_id');
    }

    public function customers()
    {
        return $this->hasMany(Customer::class, 'assigned_employee_id');
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }
}
