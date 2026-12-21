<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LoanRepayment extends Model
{
    use HasFactory;

    protected $fillable = [
        'repayment_code',
        'loan_given_id',
        'customer_id',
        'loan_installment_id',
        'payment_date',
        'installment_number',
        'principal_amount',
        'interest_amount',
        'penalty_amount',
        'total_amount',
        'remaining_balance',
        'payment_method',
        'account_id',
        'reference_number',
        'receipt_number',
        'remarks',
        'notes',
        'received_by',
        'status',
        'reversal_reason',
    ];

    protected function casts(): array
    {
        return [
            'payment_date' => 'date',
            'installment_number' => 'integer',
            'principal_amount' => 'decimal:2',
            'interest_amount' => 'decimal:2',
            'penalty_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'remaining_balance' => 'decimal:2',
        ];
    }

    public function loanGiven()
    {
        return $this->belongsTo(LoanGiven::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function installment()
    {
        return $this->belongsTo(LoanInstallment::class, 'loan_installment_id');
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function receiver()
    {
        return $this->belongsTo(User::class, 'received_by');
    }
}
