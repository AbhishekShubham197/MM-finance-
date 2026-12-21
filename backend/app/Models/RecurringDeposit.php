<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RecurringDeposit extends Model
{
    use HasFactory;

    protected $fillable = [
        'rd_code',
        'client_id',
        'deposit_amount',
        'deposit_frequency',
        'interest_rate',
        'interest_calculation_type',
        'start_date',
        'duration_value',
        'duration_unit',
        'maturity_date',
        'total_deposited_amount',
        'total_interest_earned',
        'status',
        'notes',
        'closed_at',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'maturity_date' => 'date',
            'closed_at' => 'datetime',
            'deposit_amount' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'total_deposited_amount' => 'decimal:2',
            'total_interest_earned' => 'decimal:2',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function transactions()
    {
        return $this->hasMany(RecurringDepositTransaction::class, 'recurring_deposit_id')
            ->orderBy('payment_date', 'desc')
            ->orderBy('id', 'desc');
    }
}
