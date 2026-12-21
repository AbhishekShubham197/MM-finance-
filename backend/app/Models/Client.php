<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Client extends Model
{
    use HasFactory;

    protected $fillable = [
        'client_code',
        'client_type',
        'full_name',
        'son_of',
        'daughter_of',
        'wife_of',
        'profile_photo',
        'phone',
        'alternate_phone',
        'email',
        'address',
        'id_proof',
        'city',
        'state',
        'pin_code',
        'occupation',
        'company_name',
        'kyc_status',
        'kyc_document_type',
        'kyc_document_ref',
        'assigned_associate_id',
        'assigned_employee_id',
        'registration_date',
        'status',
        'remarks',
    ];

    protected $appends = [
        'total_received',
        'total_return_amount',
        'amount_already_returned',
        'remaining_amount',
        'next_due_date',
        'calculated_status',
        'total_interest_amount',
        'interest_rate_display',
        'profile_photo_url',
    ];

    protected function casts(): array
    {
        return [
            'registration_date' => 'date',
        ];
    }

    public function user()
    {
        return $this->hasOne(User::class);
    }

    public function loansTaken()
    {
        return $this->hasMany(LoanTaken::class, 'client_id')->orderBy('id', 'desc');
    }

    public function repayments()
    {
        return $this->hasMany(LoanTakenRepayment::class, 'client_id')->orderBy('payment_date', 'desc')->orderBy('id', 'desc');
    }

    public function deposits()
    {
        return $this->hasMany(ClientDeposit::class, 'client_id')->orderBy('id', 'desc');
    }

    public function depositTransactions()
    {
        return $this->hasMany(ClientDepositTransaction::class, 'client_id')->orderBy('payment_date', 'desc')->orderBy('id', 'desc');
    }

    public function recurringDeposits()
    {
        return $this->hasMany(RecurringDeposit::class, 'client_id')->orderBy('id', 'desc');
    }

    public function recurringDepositTransactions()
    {
        return $this->hasMany(RecurringDepositTransaction::class, 'client_id')->orderBy('payment_date', 'desc')->orderBy('id', 'desc');
    }

    public function dailyDeposits()
    {
        return $this->hasMany(DailyDeposit::class, 'client_id')->orderBy('id', 'desc');
    }

    public function dailyDepositTransactions()
    {
        return $this->hasMany(DailyDepositTransaction::class, 'client_id')->orderBy('payment_date', 'desc')->orderBy('id', 'desc');
    }

    public function photos()
    {
        return $this->hasMany(EntityPhoto::class, 'entity_id')
            ->where('entity_type', 'client')
            ->orderByDesc('is_profile')
            ->orderByDesc('id');
    }

    public function getProfilePhotoUrlAttribute(): ?string
    {
        if ($this->profile_photo) {
            return url('/storage/' . ltrim($this->profile_photo, '/'));
        }
        $first = $this->photos()->first();
        return $first ? $first->url : null;
    }

    public function getTotalReceivedAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            return (float) $this->deposits->sum('deposit_amount');
        }
        if ($this->client_type === 'recurring_deposit') {
            return (float) $this->recurringDeposits->sum('total_deposited_amount');
        }
        if ($this->client_type === 'daily_deposit') {
            return (float) $this->dailyDeposits->sum('total_accumulated');
        }
        return (float) $this->loansTaken->sum(function ($loan) {
            return $loan->amount_received > 0 ? $loan->amount_received : $loan->principal_amount;
        });
    }

    public function getTotalInterestAmountAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            return (float) $this->deposits->sum('total_interest_amount');
        }
        if ($this->client_type === 'recurring_deposit') {
            return (float) $this->recurringDeposits->sum('total_interest_earned');
        }
        if ($this->client_type === 'daily_deposit') {
            return (float) $this->dailyDeposits->sum('interest_amount');
        }
        return (float) $this->loansTaken->sum(function ($loan) {
            return $loan->total_interest > 0 ? $loan->total_interest : $loan->total_interest_payable;
        });
    }

    public function getTotalReturnAmountAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            return (float) $this->deposits->sum('total_maturity_amount');
        }
        if ($this->client_type === 'recurring_deposit') {
            return (float) $this->recurringDeposits->sum(function ($rd) {
                return (float) $rd->total_deposited_amount + (float) $rd->total_interest_earned;
            });
        }
        if ($this->client_type === 'daily_deposit') {
            return (float) $this->dailyDeposits->sum(function ($dd) {
                return $dd->final_amount > 0 ? (float) $dd->final_amount : (float) $dd->total_accumulated;
            });
        }
        return (float) $this->loansTaken->sum(function ($loan) {
            return $loan->total_return_amount > 0 ? $loan->total_return_amount : $loan->total_amount_payable;
        });
    }

    public function getAmountAlreadyReturnedAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            return (float) $this->deposits->sum(function ($dep) {
                return (float) $dep->interest_paid + (float) $dep->principal_withdrawn;
            });
        }
        if (in_array($this->client_type, ['recurring_deposit', 'daily_deposit'], true)) {
            return 0.0;
        }
        return (float) $this->loansTaken->sum('amount_repaid');
    }

    public function getRemainingAmountAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            return max(0, (float) $this->deposits->where('status', '!=', 'closed')->sum(function ($dep) {
                $remainingInterest = max(0, (float) $dep->total_interest_amount - (float) $dep->interest_paid);
                return (float) $dep->remaining_principal + $remainingInterest;
            }));
        }
        if ($this->client_type === 'recurring_deposit') {
            return (float) $this->recurringDeposits->where('status', '!=', 'closed')->sum(function ($rd) {
                return (float) $rd->total_deposited_amount + (float) $rd->total_interest_earned;
            });
        }
        if ($this->client_type === 'daily_deposit') {
            return (float) $this->dailyDeposits->where('status', '!=', 'closed')->sum(function ($dd) {
                return $dd->final_amount > 0 ? (float) $dd->final_amount : (float) $dd->total_accumulated;
            });
        }
        return max(0, $this->total_return_amount - $this->amount_already_returned);
    }

    public function getNextDueDateAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            $activeDep = $this->deposits
                ->whereIn('status', ['active', 'matured'])
                ->sortBy('maturity_date')
                ->first();
            return $activeDep ? $activeDep->maturity_date?->format('Y-m-d') : null;
        }
        if ($this->client_type === 'recurring_deposit') {
            $activeRd = $this->recurringDeposits
                ->whereIn('status', ['active', 'matured'])
                ->sortBy('maturity_date')
                ->first();
            return $activeRd ? $activeRd->maturity_date?->format('Y-m-d') : null;
        }
        if ($this->client_type === 'daily_deposit') {
            $activeDd = $this->dailyDeposits
                ->whereIn('status', ['active', 'target_reached'])
                ->sortBy('start_date')
                ->first();
            return $activeDd ? $activeDd->target_reached_at?->format('Y-m-d') : null;
        }
        $activeLoan = $this->loansTaken
            ->whereIn('status', ['active', 'overdue'])
            ->sortBy('next_due_date')
            ->first();
        return $activeLoan ? $activeLoan->next_due_date?->format('Y-m-d') : null;
    }

    public function getInterestRateDisplayAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            $dep = $this->deposits->first();
            return $dep ? $dep->interest_rate . '% (' . $dep->interest_calculation_type . ')' : '—';
        }
        if ($this->client_type === 'recurring_deposit') {
            $rd = $this->recurringDeposits->first();
            return $rd ? $rd->interest_rate . '% (' . $rd->deposit_frequency . ')' : '—';
        }
        if ($this->client_type === 'daily_deposit') {
            $dd = $this->dailyDeposits->first();
            return $dd ? $dd->interest_rate . '% (on target)' : '—';
        }
        $loan = $this->loansTaken->first();
        return $loan ? $loan->interest_rate . '% (' . ($loan->interest_type ?: 'monthly') . ')' : '—';
    }

    public function getCalculatedStatusAttribute()
    {
        if ($this->client_type === 'fixed_deposit') {
            if ($this->deposits->count() === 0) {
                return $this->status === 'inactive' ? 'closed' : 'active';
            }
            if ($this->deposits->where('status', 'active')->count() > 0) {
                return 'active';
            }
            if ($this->deposits->where('status', 'matured')->count() > 0) {
                return 'matured';
            }
            return 'closed';
        }
        if ($this->client_type === 'recurring_deposit') {
            if ($this->recurringDeposits->count() === 0) {
                return $this->status === 'inactive' ? 'closed' : 'active';
            }
            if ($this->recurringDeposits->where('status', 'active')->count() > 0) {
                return 'active';
            }
            if ($this->recurringDeposits->where('status', 'matured')->count() > 0) {
                return 'matured';
            }
            return 'closed';
        }
        if ($this->client_type === 'daily_deposit') {
            if ($this->dailyDeposits->count() === 0) {
                return $this->status === 'inactive' ? 'closed' : 'active';
            }
            if ($this->dailyDeposits->where('status', 'target_reached')->count() > 0) {
                return 'matured';
            }
            if ($this->dailyDeposits->where('status', 'active')->count() > 0) {
                return 'active';
            }
            return 'closed';
        }

        $activeLoans = $this->loansTaken->whereIn('status', ['active', 'overdue']);
        if ($activeLoans->where('status', 'overdue')->count() > 0) {
            return 'overdue';
        }
        if ($activeLoans->count() > 0) {
            return 'active';
        }
        return $this->loansTaken->count() > 0 ? 'completed' : ($this->status === 'inactive' ? 'closed' : 'active');
    }
}
