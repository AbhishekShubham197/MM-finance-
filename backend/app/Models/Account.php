<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Account extends Model
{
    use HasFactory;

    protected $fillable = [
        'account_code',
        'account_name',
        'account_type',
        'bank_name',
        'account_number',
        'ifsc_code',
        'branch',
        'opening_balance',
        'current_balance',
        'is_active',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'opening_balance' => 'decimal:2',
            'current_balance' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class);
    }

    public function loansGiven()
    {
        return $this->hasMany(LoanGiven::class);
    }

    public function loanRepayments()
    {
        return $this->hasMany(LoanRepayment::class);
    }

    public function expenses()
    {
        return $this->hasMany(Expense::class);
    }

    public function transfersOut()
    {
        return $this->hasMany(AccountTransfer::class, 'from_account_id');
    }

    public function transfersIn()
    {
        return $this->hasMany(AccountTransfer::class, 'to_account_id');
    }
}
