<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
    use HasFactory;

    protected $fillable = [
        'customer_code',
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
        'kyc_status',
        'kyc_document_type',
        'kyc_document_ref',
        'customer_category',
        'assigned_associate_id',
        'assigned_employee_id',
        'status',
        'registration_date',
        'notes',
        'nominee_name',
        'nominee_phone',
        'nominee_address',
        'nominee_relationship',
    ];

    protected $appends = [
        'total_loan_amount',
        'total_payable',
        'total_paid',
        'total_fine',
        'remaining_amount',
        'next_installment_date',
        'calculated_status',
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

    public function loansGiven()
    {
        return $this->hasMany(LoanGiven::class)->orderBy('id', 'desc');
    }

    public function repayments()
    {
        return $this->hasMany(LoanRepayment::class)->orderBy('payment_date', 'desc');
    }

    public function photos()
    {
        return $this->hasMany(EntityPhoto::class, 'entity_id')
            ->where('entity_type', 'customer')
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

    public function getTotalLoanAmountAttribute()
    {
        return (float) $this->loansGiven->sum('principal_amount');
    }

    public function getTotalPayableAttribute()
    {
        return (float) $this->loansGiven->sum(function ($loan) {
            return $loan->total_payable > 0 ? $loan->total_payable : $loan->total_expected_repayment;
        });
    }

    public function getTotalPaidAttribute()
    {
        return (float) $this->loansGiven->sum('amount_repaid');
    }

    public function getTotalFineAttribute()
    {
        return (float) $this->loansGiven->sum('total_fine');
    }

    public function getTotalFinePaidAttribute()
    {
        return (float) $this->loansGiven->sum('total_fine_paid');
    }

    public function getRemainingAmountAttribute()
    {
        $payable = $this->total_payable + $this->total_fine;
        $paid = $this->total_paid + $this->total_fine_paid;
        return max(0, round($payable - $paid, 2));
    }

    public function getNextInstallmentDateAttribute()
    {
        $activeLoan = $this->loansGiven
            ->whereIn('status', ['active', 'overdue'])
            ->sortBy('next_due_date')
            ->first();
        return $activeLoan ? $activeLoan->next_due_date?->format('Y-m-d') : null;
    }

    public function getCalculatedStatusAttribute()
    {
        $activeLoans = $this->loansGiven->whereIn('status', ['active', 'overdue']);
        if ($activeLoans->where('status', 'overdue')->count() > 0) {
            return 'overdue';
        }
        if ($activeLoans->count() > 0) {
            return 'active';
        }
        return $this->loansGiven->count() > 0 ? 'completed' : 'active';
    }
}
