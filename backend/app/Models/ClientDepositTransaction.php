<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ClientDepositTransaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'client_deposit_id',
        'client_id',
        'transaction_type',
        'payment_date',
        'amount',
        'principal_component',
        'interest_component',
        'payment_method',
        'reference_number',
        'notes',
        'recorded_by',
    ];

    protected function casts(): array
    {
        return [
            'payment_date' => 'date',
            'amount' => 'decimal:2',
            'principal_component' => 'decimal:2',
            'interest_component' => 'decimal:2',
        ];
    }

    public function deposit()
    {
        return $this->belongsTo(ClientDeposit::class, 'client_deposit_id');
    }

    public function client()
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
