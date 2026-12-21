<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DailyDeposit extends Model
{
    use HasFactory;

    protected $fillable = [
        'daily_deposit_code',
        'client_id',
        'target_amount',
        'total_accumulated',
        'interest_rate',
        'start_date',
        'target_reached_at',
        'interest_applied',
        'interest_amount',
        'final_amount',
        'status',
        'notes',
        'closed_at',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'target_reached_at' => 'date',
            'closed_at' => 'datetime',
            'interest_applied' => 'boolean',
            'target_amount' => 'decimal:2',
            'total_accumulated' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'interest_amount' => 'decimal:2',
            'final_amount' => 'decimal:2',
        ];
    }

    public function client()
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function transactions()
    {
        return $this->hasMany(DailyDepositTransaction::class, 'daily_deposit_id')
            ->orderBy('payment_date', 'desc')
            ->orderBy('id', 'desc');
    }
}
