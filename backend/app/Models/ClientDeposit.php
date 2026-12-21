<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClientDeposit extends Model
{
    use HasFactory;

    protected $fillable = [
        'deposit_code',
        'client_id',
        'deposit_amount',
        'interest_rate',
        'interest_calculation_type',
        'deposit_start_date',
        'duration_value',
        'duration_unit',
        'maturity_date',
        'interest_payout_type',
        'total_interest_amount',
        'total_maturity_amount',
        'interest_paid',
        'principal_withdrawn',
        'remaining_principal',
        'status',
        'notes',
        'closed_at',
    ];

    protected function casts(): array
    {
        return [
            'deposit_start_date' => 'date',
            'maturity_date' => 'date',
            'closed_at' => 'datetime',
            'deposit_amount' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'total_interest_amount' => 'decimal:2',
            'total_maturity_amount' => 'decimal:2',
            'interest_paid' => 'decimal:2',
            'principal_withdrawn' => 'decimal:2',
            'remaining_principal' => 'decimal:2',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function transactions()
    {
        return $this->hasMany(ClientDepositTransaction::class, 'client_deposit_id')
            ->orderBy('payment_date', 'desc')
            ->orderBy('id', 'desc');
    }
}
