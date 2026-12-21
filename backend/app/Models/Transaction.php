<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Transaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'transaction_number',
        'transaction_date',
        'transaction_type',
        'type_flow',
        'amount',
        'fee_amount',
        'account_id',
        'related_entity_type',
        'related_entity_id',
        'related_loan_id',
        'payment_method',
        'reference_number',
        'notes',
        'created_by',
        'approved_by',
        'status',
        'is_reversed',
        'reversed_transaction_id',
        'reversal_reason',
    ];

    protected function casts(): array
    {
        return [
            'transaction_date' => 'date',
            'amount' => 'decimal:2',
            'fee_amount' => 'decimal:2',
            'is_reversed' => 'boolean',
        ];
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function loanGiven()
    {
        return $this->belongsTo(LoanGiven::class, 'related_loan_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function reversedTransaction()
    {
        return $this->belongsTo(Transaction::class, 'reversed_transaction_id');
    }
}
