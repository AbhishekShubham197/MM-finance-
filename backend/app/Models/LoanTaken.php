<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LoanTaken extends Model
{
    use HasFactory;

    protected $table = 'loans_taken';

    protected $fillable = [
        'borrowing_code',
        'client_id',
        'lender_name',
        'lender_type',
        'associate_id',
        'principal_amount',
        'interest_rate',
        'interest_type',
        'return_duration_value',
        'return_duration_unit',
        'return_method',
        'amount_received',
        'total_interest',
        'total_return_amount',
        'amount_returned',
        'remaining_amount',
        'installment_amount',
        'interest_frequency',
        'interest_calculation_method',
        'borrowing_date',
        'maturity_date',
        'expected_return_date',
        'repayment_frequency',
        'interest_payment_frequency',
        'total_interest_payable',
        'total_amount_payable',
        'amount_repaid',
        'principal_return_amount',
        'interest_paid',
        'pending_interest',
        'outstanding_principal',
        'outstanding_interest',
        'next_due_date',
        'account_id',
        'status',
        'agreement_document',
        'remarks',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'borrowing_date' => 'date',
            'maturity_date' => 'date',
            'expected_return_date' => 'date',
            'next_due_date' => 'date',
            'principal_amount' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'amount_received' => 'decimal:2',
            'total_interest' => 'decimal:2',
            'total_return_amount' => 'decimal:2',
            'amount_returned' => 'decimal:2',
            'remaining_amount' => 'decimal:2',
            'installment_amount' => 'decimal:2',
            'total_interest_payable' => 'decimal:2',
            'total_amount_payable' => 'decimal:2',
            'amount_repaid' => 'decimal:2',
            'principal_return_amount' => 'decimal:2',
            'interest_paid' => 'decimal:2',
            'pending_interest' => 'decimal:2',
            'outstanding_principal' => 'decimal:2',
            'outstanding_interest' => 'decimal:2',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function associate()
    {
        return $this->belongsTo(Associate::class);
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function repayments()
    {
        return $this->hasMany(LoanTakenRepayment::class, 'loan_taken_id')->orderBy('payment_date', 'desc')->orderBy('id', 'desc');
    }
}
