<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LoanInstallment extends Model
{
    use HasFactory;

    protected $fillable = [
        'loan_given_id',
        'installment_number',
        'due_date',
        'principal_due',
        'interest_due',
        'total_due',
        'fine_amount',
        'fine_paid',
        'overdue_days',
        'last_fine_calculated_at',
        'principal_paid',
        'interest_paid',
        'total_paid',
        'status',
        'paid_date',
    ];

    protected $casts = [
        'due_date' => 'date',
        'paid_date' => 'date',
        'last_fine_calculated_at' => 'date',
        'principal_due' => 'decimal:2',
        'interest_due' => 'decimal:2',
        'total_due' => 'decimal:2',
        'fine_amount' => 'decimal:2',
        'fine_paid' => 'decimal:2',
        'principal_paid' => 'decimal:2',
        'interest_paid' => 'decimal:2',
        'total_paid' => 'decimal:2',
        'overdue_days' => 'integer',
    ];

    public function loanGiven()
    {
        return $this->belongsTo(LoanGiven::class, 'loan_given_id');
    }

    public function loan()
    {
        return $this->belongsTo(LoanGiven::class, 'loan_given_id');
    }
}
