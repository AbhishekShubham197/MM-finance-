<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LoanTakenRepayment extends Model
{
    use HasFactory;

    protected $table = 'loan_taken_repayments';

    protected $fillable = [
        'loan_taken_id',
        'client_id',
        'payment_date',
        'payment_type',
        'installment_number',
        'principal_paid',
        'interest_paid',
        'total_paid',
        'remaining_balance',
        'payment_method',
        'account_id',
        'reference_number',
        'remarks',
        'notes',
        'recorded_by',
    ];

    protected function casts(): array
    {
        return [
            'payment_date' => 'date',
            'installment_number' => 'integer',
            'principal_paid' => 'decimal:2',
            'interest_paid' => 'decimal:2',
            'total_paid' => 'decimal:2',
            'remaining_balance' => 'decimal:2',
        ];
    }

    public function loanTaken()
    {
        return $this->belongsTo(LoanTaken::class, 'loan_taken_id');
    }

    public function client()
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
