<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Fund extends Model
{
    use HasFactory;

    protected $fillable = [
        'fund_code',
        'fund_name',
        'category',
        'provider_name',
        'principal_amount',
        'interest_rate',
        'interest_rate_type',
        'interest_calculation_method',
        'start_date',
        'maturity_date',
        'repayment_frequency',
        'total_interest_payable',
        'total_amount_payable',
        'amount_repaid',
        'outstanding_amount',
        'account_id',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'maturity_date' => 'date',
            'principal_amount' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'total_interest_payable' => 'decimal:2',
            'total_amount_payable' => 'decimal:2',
            'amount_repaid' => 'decimal:2',
            'outstanding_amount' => 'decimal:2',
        ];
    }

    public function account()
    {
        return $this->belongsTo(Account::class);
    }
}
