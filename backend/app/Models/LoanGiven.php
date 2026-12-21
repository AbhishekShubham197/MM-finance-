<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LoanGiven extends Model
{
    use HasFactory;

    protected $table = 'loans_given';

    protected $fillable = [
        'loan_code',
        'customer_id',
        'loan_agreement_number',
        'principal_amount',
        'interest_rate',
        'duration_value',
        'duration_unit',
        'interest_type',
        'payment_type',
        'interest_frequency',
        'interest_calculation_method',
        'start_date',
        'first_due_date',
        'maturity_date',
        'completion_date',
        'repayment_frequency',
        'number_of_installments',
        'installment_amount',
        'total_interest',
        'total_payable',
        'total_fine',
        'total_fine_paid',
        'fine_enabled',
        'fine_frequency',
        'fine_type',
        'fine_amount',
        'fine_percentage',
        'fine_grace_period_days',
        'max_fine_limit',
        'remaining_amount',
        'processing_fee',
        'other_charges',
        'total_expected_interest',
        'total_expected_repayment',
        'amount_disbursed',
        'amount_repaid',
        'principal_outstanding',
        'interest_outstanding',
        'next_due_date',
        'account_id',
        'status',
        'created_by',
        'approved_by',
        'approved_at',
        'remarks',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'first_due_date' => 'date',
            'maturity_date' => 'date',
            'completion_date' => 'date',
            'next_due_date' => 'date',
            'approved_at' => 'datetime',
            'principal_amount' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'installment_amount' => 'decimal:2',
            'total_interest' => 'decimal:2',
            'total_payable' => 'decimal:2',
            'total_fine' => 'decimal:2',
            'total_fine_paid' => 'decimal:2',
            'fine_enabled' => 'boolean',
            'fine_amount' => 'decimal:2',
            'fine_percentage' => 'decimal:2',
            'fine_grace_period_days' => 'integer',
            'max_fine_limit' => 'decimal:2',
            'remaining_amount' => 'decimal:2',
            'processing_fee' => 'decimal:2',
            'other_charges' => 'decimal:2',
            'total_expected_interest' => 'decimal:2',
            'total_expected_repayment' => 'decimal:2',
            'amount_disbursed' => 'decimal:2',
            'amount_repaid' => 'decimal:2',
            'principal_outstanding' => 'decimal:2',
            'interest_outstanding' => 'decimal:2',
        ];
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function installments()
    {
        return $this->hasMany(LoanInstallment::class)->orderBy('installment_number');
    }

    public function repayments()
    {
        return $this->hasMany(LoanRepayment::class)->orderBy('payment_date', 'desc')->orderBy('id', 'desc');
    }

    public function transactions()
    {
        return $this->hasMany(Transaction::class, 'related_loan_id');
    }
}
