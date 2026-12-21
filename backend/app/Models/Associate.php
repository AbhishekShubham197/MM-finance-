<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Associate extends Model
{
    use HasFactory;

    protected $fillable = [
        'associate_code',
        'full_name',
        'phone',
        'email',
        'address',
        'joining_date',
        'commission_type',
        'commission_rate',
        'commission_payable',
        'commission_paid',
        'commission_outstanding',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'joining_date' => 'date',
            'commission_rate' => 'decimal:2',
            'commission_payable' => 'decimal:2',
            'commission_paid' => 'decimal:2',
            'commission_outstanding' => 'decimal:2',
        ];
    }

    public function user()
    {
        return $this->hasOne(User::class);
    }

    public function clients()
    {
        return $this->hasMany(Client::class, 'assigned_associate_id');
    }

    public function customers()
    {
        return $this->hasMany(Customer::class, 'assigned_associate_id');
    }

    public function loansTaken()
    {
        return $this->hasMany(LoanTaken::class);
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }
}
