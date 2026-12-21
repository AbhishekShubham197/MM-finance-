<?php

namespace Database\Seeders;

use App\Models\Account;
use App\Models\Associate;
use App\Models\AuditLog;
use App\Models\Client;
use App\Models\Customer;
use App\Models\Employee;
use App\Models\Expense;
use App\Models\Fund;
use App\Models\LoanGiven;
use App\Models\LoanInstallment;
use App\Models\LoanRepayment;
use App\Models\LoanTaken;
use App\Models\LoanTakenRepayment;
use App\Models\SystemSetting;
use App\Models\Transaction;
use App\Models\User;
use App\Services\LoanCalculationService;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. SYSTEM SETTINGS
        $settings = [
            ['key' => 'company_name', 'value' => 'Apex Loan & Capital Management', 'type' => 'string', 'group' => 'general'],
            ['key' => 'currency_symbol', 'value' => '₹', 'type' => 'string', 'group' => 'financial'],
            ['key' => 'currency_code', 'value' => 'INR', 'type' => 'string', 'group' => 'financial'],
            ['key' => 'default_interest_method', 'value' => 'reducing_balance', 'type' => 'string', 'group' => 'loan'],
            ['key' => 'default_interest_rate', 'value' => '1.5', 'type' => 'number', 'group' => 'loan'],
            ['key' => 'default_interest_frequency', 'value' => 'monthly', 'type' => 'string', 'group' => 'loan'],
            ['key' => 'require_loan_approval', 'value' => '1', 'type' => 'boolean', 'group' => 'loan'],
            ['key' => 'allow_negative_account_balance', 'value' => '0', 'type' => 'boolean', 'group' => 'financial'],
            ['key' => 'commission_default_rule', 'value' => 'percentage_principal', 'type' => 'string', 'group' => 'commission'],
        ];
        foreach ($settings as $st) {
            SystemSetting::updateOrCreate(['key' => $st['key']], $st);
        }

        // 2. ACCOUNTS (Cash & Bank)
        $acc1 = Account::create([
            'account_code' => 'ACC-001',
            'account_name' => 'Main Cashbox',
            'account_type' => 'cash',
            'opening_balance' => 250000.00,
            'current_balance' => 250000.00,
            'is_active' => true,
            'notes' => 'Cash in hand at Head Office vault',
        ]);

        $acc2 = Account::create([
            'account_code' => 'ACC-002',
            'account_name' => 'HDFC Current A/C',
            'account_type' => 'bank',
            'bank_name' => 'HDFC Bank',
            'account_number' => '50200012345678',
            'ifsc_code' => 'HDFC0001234',
            'branch' => 'Connaught Place, New Delhi',
            'opening_balance' => 2500000.00,
            'current_balance' => 2500000.00,
            'is_active' => true,
            'notes' => 'Primary business operational bank account',
        ]);

        $acc3 = Account::create([
            'account_code' => 'ACC-003',
            'account_name' => 'ICICI Business A/C',
            'account_type' => 'bank',
            'bank_name' => 'ICICI Bank',
            'account_number' => '001105009876',
            'ifsc_code' => 'ICIC0000011',
            'branch' => 'Bandra Kurla Complex, Mumbai',
            'opening_balance' => 1500000.00,
            'current_balance' => 1500000.00,
            'is_active' => true,
            'notes' => 'Disbursements and Investor fund holding account',
        ]);

        $acc4 = Account::create([
            'account_code' => 'ACC-004',
            'account_name' => 'Reserve & Liquidity Fund',
            'account_type' => 'reserve',
            'bank_name' => 'State Bank of India',
            'account_number' => '33445566778',
            'ifsc_code' => 'SBIN0000456',
            'branch' => 'Main Branch',
            'opening_balance' => 1000000.00,
            'current_balance' => 1000000.00,
            'is_active' => true,
            'notes' => 'Emergency and regulatory contingency reserve',
        ]);

        // 3. ASSOCIATES
        $assoc1 = Associate::create([
            'associate_code' => 'ASC-0001',
            'full_name' => 'Vikram Sharma',
            'phone' => '+91 9876543210',
            'email' => 'vikram.sharma@loanfund.com',
            'address' => '42, Cyber Hub, Gurugram, Haryana',
            'joining_date' => Carbon::now()->subMonths(10)->toDateString(),
            'commission_type' => 'percentage_principal',
            'commission_rate' => 1.50, // 1.5% of principal
            'commission_payable' => 45000.00,
            'commission_paid' => 30000.00,
            'commission_outstanding' => 15000.00,
            'status' => 'active',
            'notes' => 'High-performing commercial loan associate',
        ]);

        $assoc2 = Associate::create([
            'associate_code' => 'ASC-0002',
            'full_name' => 'Meera Patel',
            'phone' => '+91 9822012345',
            'email' => 'meera.patel@loanfund.com',
            'address' => '15, SG Highway, Ahmedabad, Gujarat',
            'joining_date' => Carbon::now()->subMonths(6)->toDateString(),
            'commission_type' => 'percentage_interest',
            'commission_rate' => 5.00, // 5% of interest collected
            'commission_payable' => 28000.00,
            'commission_paid' => 20000.00,
            'commission_outstanding' => 8000.00,
            'status' => 'active',
            'notes' => 'Specializes in small business & trade finance',
        ]);

        // 4. EMPLOYEES
        $emp1 = Employee::create([
            'employee_code' => 'EMP-0001',
            'full_name' => 'Rajesh Verma',
            'phone' => '+91 9811122334',
            'email' => 'rajesh.verma@loanfund.com',
            'address' => 'B-12, Sector 62, Noida, UP',
            'designation' => 'Senior Credit & Risk Manager',
            'department' => 'Credit Underwriting',
            'joining_date' => Carbon::now()->subMonths(18)->toDateString(),
            'salary' => 85000.00,
            'payment_frequency' => 'monthly',
            'assigned_branch' => 'Noida HQ',
            'status' => 'active',
            'notes' => 'Head of loan approvals and risk assessments',
        ]);

        $emp2 = Employee::create([
            'employee_code' => 'EMP-0002',
            'full_name' => 'Sunita Rao',
            'phone' => '+91 9845098765',
            'email' => 'sunita.rao@loanfund.com',
            'address' => '78, Indiranagar, Bengaluru, Karnataka',
            'designation' => 'Senior Accountant & Auditor',
            'department' => 'Finance & Accounts',
            'joining_date' => Carbon::now()->subMonths(14)->toDateString(),
            'salary' => 70000.00,
            'payment_frequency' => 'monthly',
            'assigned_branch' => 'Bengaluru Branch',
            'status' => 'active',
            'notes' => 'Manages cashbooks, daily ledgers, and profit reporting',
        ]);

        $emp3 = Employee::create([
            'employee_code' => 'EMP-0003',
            'full_name' => 'Amit Kumar',
            'phone' => '+91 9711099887',
            'email' => 'amit.kumar@loanfund.com',
            'address' => 'Plot 55, Salt Lake, Kolkata, WB',
            'designation' => 'Loan Operations Officer',
            'department' => 'Operations',
            'joining_date' => Carbon::now()->subMonths(8)->toDateString(),
            'salary' => 45000.00,
            'payment_frequency' => 'monthly',
            'assigned_branch' => 'East Region',
            'status' => 'active',
            'notes' => 'Customer KYC verification and installment recovery officer',
        ]);

        // 5. CLIENTS
        $client1 = Client::create([
            'client_code' => 'CLI-0001',
            'full_name' => 'Arun Singhania',
            'phone' => '+91 9820011223',
            'email' => 'arun.singhania@apexcorp.in',
            'address' => 'Floor 14, Nariman Point',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pin_code' => '400021',
            'occupation' => 'Business Owner',
            'company_name' => 'Singhania Logistics Ltd',
            'kyc_status' => 'verified',
            'kyc_document_type' => 'PAN + GSTIN',
            'kyc_document_ref' => 'ABCPS1234M / 27ABCPS1234M1Z5',
            'assigned_associate_id' => $assoc1->id,
            'assigned_employee_id' => $emp1->id,
            'registration_date' => Carbon::now()->subMonths(9)->toDateString(),
            'status' => 'active',
            'remarks' => 'Corporate client seeking working capital expansion facility',
        ]);

        $client2 = Client::create([
            'client_code' => 'CLI-0002',
            'full_name' => 'Kavita Menon',
            'phone' => '+91 9447012345',
            'email' => 'kavita.menon@gmail.com',
            'address' => 'Villa 9, Marine Drive',
            'city' => 'Kochi',
            'state' => 'Kerala',
            'pin_code' => '682011',
            'occupation' => 'Architect & Contractor',
            'company_name' => 'Menon Designs',
            'kyc_status' => 'verified',
            'kyc_document_type' => 'Aadhaar + PAN',
            'kyc_document_ref' => '9988-7766-5544 / BKM123490',
            'assigned_associate_id' => $assoc2->id,
            'assigned_employee_id' => $emp3->id,
            'registration_date' => Carbon::now()->subMonths(5)->toDateString(),
            'status' => 'active',
            'remarks' => 'Individual commercial borrowing client',
        ]);

        // 6. CUSTOMERS
        $cust1 = Customer::create([
            'customer_code' => 'CUST-0001',
            'full_name' => 'Ramesh Gupta',
            'phone' => '+91 9819988776',
            'email' => 'ramesh.gupta@tradex.com',
            'address' => 'Shop 24, Chandni Chowk',
            'city' => 'Delhi',
            'state' => 'Delhi',
            'pin_code' => '110006',
            'kyc_status' => 'verified',
            'kyc_document_type' => 'Aadhaar + GST',
            'kyc_document_ref' => '3322-4455-6677',
            'customer_category' => 'small_business',
            'assigned_associate_id' => $assoc1->id,
            'assigned_employee_id' => $emp1->id,
            'status' => 'active',
            'registration_date' => Carbon::now()->subMonths(6)->toDateString(),
            'notes' => 'Wholesale textile merchant with excellent track record',
        ]);

        $cust2 = Customer::create([
            'customer_code' => 'CUST-0002',
            'full_name' => 'Pooja Bhattacharya',
            'phone' => '+91 9831122334',
            'email' => 'pooja.b@technosys.co',
            'address' => 'Flat 4A, Park Street',
            'city' => 'Kolkata',
            'state' => 'West Bengal',
            'pin_code' => '700016',
            'kyc_status' => 'verified',
            'kyc_document_type' => 'PAN Card',
            'kyc_document_ref' => 'BHPK998822',
            'customer_category' => 'enterprise',
            'assigned_associate_id' => $assoc2->id,
            'assigned_employee_id' => $emp3->id,
            'status' => 'active',
            'registration_date' => Carbon::now()->subMonths(4)->toDateString(),
            'notes' => 'IT consultancy firm needing inventory & server lease financing',
        ]);

        $cust3 = Customer::create([
            'customer_code' => 'CUST-0003',
            'full_name' => 'Deepak Malhotra',
            'phone' => '+91 9872233445',
            'email' => 'deepak.malhotra@yahoo.com',
            'address' => '23, Model Town',
            'city' => 'Ludhiana',
            'state' => 'Punjab',
            'pin_code' => '141002',
            'kyc_status' => 'verified',
            'kyc_document_type' => 'Aadhaar',
            'kyc_document_ref' => '1122-3344-5566',
            'customer_category' => 'individual',
            'assigned_associate_id' => $assoc1->id,
            'assigned_employee_id' => $emp1->id,
            'status' => 'active',
            'registration_date' => Carbon::now()->subMonths(3)->toDateString(),
            'notes' => 'Automobile component supplier',
        ]);

        // 7. USER ACCOUNTS (Role-based Logins)
        $superAdmin = User::create([
            'name' => 'Alexander Vance (Super Admin)',
            'email' => 'admin@gmail.com',
            'password' => Hash::make('password123'),
            'phone' => '+91 9999900001',
            'role' => 'super_admin',
            'status' => 'active',
        ]);

        $managerUser = User::create([
            'name' => 'Rajesh Verma (Manager)',
            'email' => 'manager@loanfund.com',
            'password' => Hash::make('password123'),
            'phone' => '+91 9811122334',
            'role' => 'manager',
            'status' => 'active',
            'employee_id' => $emp1->id,
        ]);

        $accountantUser = User::create([
            'name' => 'Sunita Rao (Accountant)',
            'email' => 'accountant@loanfund.com',
            'password' => Hash::make('password123'),
            'phone' => '+91 9845098765',
            'role' => 'accountant',
            'status' => 'active',
            'employee_id' => $emp2->id,
        ]);

        $associateUser = User::create([
            'name' => 'Vikram Sharma (Associate)',
            'email' => 'associate@loanfund.com',
            'password' => Hash::make('password123'),
            'phone' => '+91 9876543210',
            'role' => 'associate',
            'status' => 'active',
            'associate_id' => $assoc1->id,
        ]);

        $employeeUser = User::create([
            'name' => 'Amit Kumar (Employee)',
            'email' => 'employee@loanfund.com',
            'password' => Hash::make('password123'),
            'phone' => '+91 9711099887',
            'role' => 'employee',
            'status' => 'active',
            'employee_id' => $emp3->id,
        ]);

        $customerUser = User::create([
            'name' => 'Ramesh Gupta (Customer)',
            'email' => 'customer@loanfund.com',
            'password' => Hash::make('password123'),
            'phone' => '+91 9819988776',
            'role' => 'customer',
            'status' => 'active',
            'customer_id' => $cust1->id,
        ]);

        // 8. FUNDS (8 DISTINCT CATEGORIES)
        $fundsData = [
            [
                'fund_code' => 'FND-0001',
                'fund_name' => 'Promoters Own Equity Capital',
                'category' => 'own_capital',
                'provider_name' => 'Business Founders & Partners',
                'principal_amount' => 5000000.00,
                'interest_rate' => 0.00,
                'interest_rate_type' => 'yearly',
                'interest_calculation_method' => 'flat',
                'start_date' => Carbon::now()->subYears(2)->toDateString(),
                'total_interest_payable' => 0.00,
                'total_amount_payable' => 5000000.00,
                'outstanding_amount' => 5000000.00,
                'account_id' => $acc2->id,
                'status' => 'active',
                'notes' => 'Permanent seed and equity capital introduced by owners',
            ],
            [
                'fund_code' => 'FND-0002',
                'fund_name' => 'NBFC Institutional Credit Line',
                'category' => 'borrowed_funds',
                'provider_name' => 'Tata Capital Financial Services',
                'principal_amount' => 3000000.00,
                'interest_rate' => 11.50,
                'interest_rate_type' => 'yearly',
                'interest_calculation_method' => 'reducing_balance',
                'start_date' => Carbon::now()->subMonths(12)->toDateString(),
                'maturity_date' => Carbon::now()->addMonths(24)->toDateString(),
                'total_interest_payable' => 580000.00,
                'total_amount_payable' => 3580000.00,
                'amount_repaid' => 1000000.00,
                'outstanding_amount' => 2580000.00,
                'account_id' => $acc3->id,
                'status' => 'active',
                'notes' => 'Institutional loan facility at 11.5% reducing balance p.a.',
            ],
            [
                'fund_code' => 'FND-0003',
                'fund_name' => 'Angel Investor Syndicate Tranche A',
                'category' => 'investor_borrowed',
                'provider_name' => 'Horizon Angel Network',
                'principal_amount' => 2000000.00,
                'interest_rate' => 1.25,
                'interest_rate_type' => 'monthly',
                'interest_calculation_method' => 'simple',
                'start_date' => Carbon::now()->subMonths(6)->toDateString(),
                'maturity_date' => Carbon::now()->addMonths(6)->toDateString(),
                'total_interest_payable' => 300000.00,
                'total_amount_payable' => 2300000.00,
                'amount_repaid' => 150000.00,
                'outstanding_amount' => 2150000.00,
                'account_id' => $acc2->id,
                'status' => 'active',
                'notes' => 'Private high net worth debt syndication at 1.25% monthly',
            ],
            [
                'fund_code' => 'FND-0004',
                'fund_name' => 'Active Customer Lending Book',
                'category' => 'lent_to_customers',
                'provider_name' => 'Portfolio Book Value',
                'principal_amount' => 3200000.00,
                'interest_rate' => 18.00,
                'interest_rate_type' => 'yearly',
                'interest_calculation_method' => 'reducing_balance',
                'start_date' => Carbon::now()->subMonths(8)->toDateString(),
                'total_interest_payable' => 450000.00,
                'total_amount_payable' => 3650000.00,
                'amount_repaid' => 950000.00,
                'outstanding_amount' => 2700000.00,
                'account_id' => $acc2->id,
                'status' => 'active',
                'notes' => 'Currently deployed customer loans receivables pool',
            ],
            [
                'fund_code' => 'FND-0005',
                'fund_name' => 'Immediate Lending Liquidity Pool',
                'category' => 'available_for_lending',
                'provider_name' => 'Internal Liquid Float',
                'principal_amount' => 2250000.00,
                'interest_rate' => 0.00,
                'interest_rate_type' => 'yearly',
                'interest_calculation_method' => 'flat',
                'start_date' => Carbon::now()->toDateString(),
                'total_interest_payable' => 0.00,
                'total_amount_payable' => 2250000.00,
                'outstanding_amount' => 2250000.00,
                'account_id' => $acc2->id,
                'status' => 'active',
                'notes' => 'Liquid funds earmarked for upcoming approved loans',
            ],
            [
                'fund_code' => 'FND-0006',
                'fund_name' => 'Q4 Statutory Tax & Interest Reserves',
                'category' => 'reserved_future',
                'provider_name' => 'Escrow Ring-Fenced Account',
                'principal_amount' => 750000.00,
                'interest_rate' => 0.00,
                'interest_rate_type' => 'yearly',
                'interest_calculation_method' => 'flat',
                'start_date' => Carbon::now()->subMonths(2)->toDateString(),
                'total_interest_payable' => 0.00,
                'total_amount_payable' => 750000.00,
                'outstanding_amount' => 750000.00,
                'account_id' => $acc4->id,
                'status' => 'active',
                'notes' => 'Reserved for upcoming debt coupon payments and salaries',
            ],
            [
                'fund_code' => 'FND-0007',
                'fund_name' => 'Commercial Bank Floats',
                'category' => 'bank_funds',
                'provider_name' => 'HDFC & ICICI Banks',
                'principal_amount' => 4000000.00,
                'interest_rate' => 3.50,
                'interest_rate_type' => 'yearly',
                'interest_calculation_method' => 'simple',
                'start_date' => Carbon::now()->subMonths(1)->toDateString(),
                'total_interest_payable' => 140000.00,
                'total_amount_payable' => 4140000.00,
                'outstanding_amount' => 4000000.00,
                'account_id' => $acc2->id,
                'status' => 'active',
                'notes' => 'Overnight sweep and operational current balances',
            ],
            [
                'fund_code' => 'FND-0008',
                'fund_name' => 'Petty Cash & Teller Drawers',
                'category' => 'cash_in_hand',
                'provider_name' => 'Cashiers Office',
                'principal_amount' => 250000.00,
                'interest_rate' => 0.00,
                'interest_rate_type' => 'yearly',
                'interest_calculation_method' => 'flat',
                'start_date' => Carbon::now()->subMonths(1)->toDateString(),
                'total_interest_payable' => 0.00,
                'total_amount_payable' => 250000.00,
                'outstanding_amount' => 250000.00,
                'account_id' => $acc1->id,
                'status' => 'active',
                'notes' => 'Physical currency on site for cash repayments & petty disbursements',
            ],
        ];

        foreach ($fundsData as $f) {
            Fund::create($f);
        }

        // 9. LOANS GIVEN (Lending to Customers)
        // Loan 1: Ramesh Gupta - Reducing Balance, 12 months, Active
        $p1 = 500000.00;
        $r1 = 1.5; // 1.5% per month (18% p.a.)
        $calc1 = LoanCalculationService::calculateSchedule($p1, $r1, 'monthly', 'reducing_balance', 12, 'monthly', Carbon::now()->subMonths(4)->toDateString());

        $loan1 = LoanGiven::create([
            'loan_code' => 'LNG-0001',
            'customer_id' => $cust1->id,
            'loan_agreement_number' => 'AGR-2026-0001',
            'principal_amount' => $p1,
            'interest_rate' => $r1,
            'interest_frequency' => 'monthly',
            'interest_calculation_method' => 'reducing_balance',
            'start_date' => Carbon::now()->subMonths(4)->toDateString(),
            'maturity_date' => $calc1['maturity_date'],
            'repayment_frequency' => 'monthly',
            'number_of_installments' => 12,
            'installment_amount' => $calc1['installment_amount'],
            'processing_fee' => 10000.00,
            'other_charges' => 2500.00,
            'total_expected_interest' => $calc1['total_expected_interest'],
            'total_expected_repayment' => $calc1['total_expected_repayment'],
            'amount_disbursed' => $p1,
            'amount_repaid' => 0.00,
            'principal_outstanding' => $p1,
            'interest_outstanding' => $calc1['total_expected_interest'],
            'next_due_date' => $calc1['schedule'][3]['due_date'] ?? null,
            'account_id' => $acc2->id,
            'status' => 'active',
            'created_by' => $managerUser->id,
            'approved_by' => $superAdmin->id,
            'approved_at' => Carbon::now()->subMonths(4)->toDateTimeString(),
            'remarks' => 'Textile working capital loan with post-dated cheques guarantee',
        ]);

        foreach ($calc1['schedule'] as $item) {
            LoanInstallment::create([
                'loan_given_id' => $loan1->id,
                'installment_number' => $item['installment_number'],
                'due_date' => $item['due_date'],
                'principal_due' => $item['principal_due'],
                'interest_due' => $item['interest_due'],
                'total_due' => $item['total_due'],
                'status' => 'pending',
            ]);
        }

        // Loan 2: Pooja Bhattacharya - Flat rate, 6 months, Active
        $p2 = 300000.00;
        $r2 = 2.0; // 2% per month flat
        $calc2 = LoanCalculationService::calculateSchedule($p2, $r2, 'monthly', 'flat', 6, 'monthly', Carbon::now()->subMonths(2)->toDateString());

        $loan2 = LoanGiven::create([
            'loan_code' => 'LNG-0002',
            'customer_id' => $cust2->id,
            'loan_agreement_number' => 'AGR-2026-0002',
            'principal_amount' => $p2,
            'interest_rate' => $r2,
            'interest_frequency' => 'monthly',
            'interest_calculation_method' => 'flat',
            'start_date' => Carbon::now()->subMonths(2)->toDateString(),
            'maturity_date' => $calc2['maturity_date'],
            'repayment_frequency' => 'monthly',
            'number_of_installments' => 6,
            'installment_amount' => $calc2['installment_amount'],
            'processing_fee' => 7500.00,
            'other_charges' => 1500.00,
            'total_expected_interest' => $calc2['total_expected_interest'],
            'total_expected_repayment' => $calc2['total_expected_repayment'],
            'amount_disbursed' => $p2,
            'amount_repaid' => 0.00,
            'principal_outstanding' => $p2,
            'interest_outstanding' => $calc2['total_expected_interest'],
            'next_due_date' => $calc2['schedule'][2]['due_date'] ?? null,
            'account_id' => $acc3->id,
            'status' => 'active',
            'created_by' => $managerUser->id,
            'approved_by' => $superAdmin->id,
            'approved_at' => Carbon::now()->subMonths(2)->toDateTimeString(),
            'remarks' => 'IT hardware equipment purchase advance',
        ]);

        foreach ($calc2['schedule'] as $item) {
            LoanInstallment::create([
                'loan_given_id' => $loan2->id,
                'installment_number' => $item['installment_number'],
                'due_date' => $item['due_date'],
                'principal_due' => $item['principal_due'],
                'interest_due' => $item['interest_due'],
                'total_due' => $item['total_due'],
                'status' => 'pending',
            ]);
        }

        // Loan 3: Deepak Malhotra - Overdue installment test case
        $p3 = 150000.00;
        $r3 = 1.75;
        $calc3 = LoanCalculationService::calculateSchedule($p3, $r3, 'monthly', 'flat', 3, 'monthly', Carbon::now()->subMonths(3)->toDateString());

        $loan3 = LoanGiven::create([
            'loan_code' => 'LNG-0003',
            'customer_id' => $cust3->id,
            'loan_agreement_number' => 'AGR-2026-0003',
            'principal_amount' => $p3,
            'interest_rate' => $r3,
            'interest_frequency' => 'monthly',
            'interest_calculation_method' => 'flat',
            'start_date' => Carbon::now()->subMonths(3)->toDateString(),
            'maturity_date' => $calc3['maturity_date'],
            'repayment_frequency' => 'monthly',
            'number_of_installments' => 3,
            'installment_amount' => $calc3['installment_amount'],
            'processing_fee' => 3000.00,
            'total_expected_interest' => $calc3['total_expected_interest'],
            'total_expected_repayment' => $calc3['total_expected_repayment'],
            'amount_disbursed' => $p3,
            'amount_repaid' => 0.00,
            'principal_outstanding' => $p3,
            'interest_outstanding' => $calc3['total_expected_interest'],
            'next_due_date' => Carbon::now()->subDays(10)->toDateString(),
            'account_id' => $acc1->id,
            'status' => 'overdue',
            'created_by' => $managerUser->id,
            'approved_by' => $superAdmin->id,
            'approved_at' => Carbon::now()->subMonths(3)->toDateTimeString(),
            'remarks' => 'Auto spare parts supply advance - 1 installment pending payment',
        ]);

        foreach ($calc3['schedule'] as $idx => $item) {
            LoanInstallment::create([
                'loan_given_id' => $loan3->id,
                'installment_number' => $item['installment_number'],
                'due_date' => $item['due_date'],
                'principal_due' => $item['principal_due'],
                'interest_due' => $item['interest_due'],
                'total_due' => $item['total_due'],
                'status' => $idx === 0 ? 'paid' : ($idx === 1 ? 'overdue' : 'pending'),
            ]);
        }

        // 10. RECORD REAL REPAYMENTS FOR LOAN 1 & 2
        // Repayment 1 for Loan 1 (Month 1)
        $inst1 = $loan1->installments()->where('installment_number', 1)->first();
        if ($inst1) {
            $pAmt = (float) $inst1->principal_due;
            $iAmt = (float) $inst1->interest_due;
            $tot = $pAmt + $iAmt;

            $rep1 = LoanRepayment::create([
                'repayment_code' => 'REP-0001',
                'loan_given_id' => $loan1->id,
                'customer_id' => $loan1->customer_id,
                'loan_installment_id' => $inst1->id,
                'payment_date' => Carbon::now()->subMonths(3)->toDateString(),
                'principal_amount' => $pAmt,
                'interest_amount' => $iAmt,
                'penalty_amount' => 0.00,
                'total_amount' => $tot,
                'payment_method' => 'bank_transfer',
                'account_id' => $acc2->id,
                'reference_number' => 'UTR998877665544',
                'receipt_number' => 'RCP-202607-0001',
                'notes' => 'Installment #1 paid on time via NEFT',
                'received_by' => $accountantUser->id,
                'status' => 'completed',
            ]);

            $inst1->update([
                'principal_paid' => $pAmt,
                'interest_paid' => $iAmt,
                'total_paid' => $tot,
                'status' => 'paid',
                'paid_date' => $rep1->payment_date,
            ]);

            $loan1->amount_repaid += $tot;
            $loan1->principal_outstanding -= $pAmt;
            $loan1->interest_outstanding -= $iAmt;
            $loan1->save();
        }

        // Repayment 2 for Loan 1 (Month 2)
        $inst2 = $loan1->installments()->where('installment_number', 2)->first();
        if ($inst2) {
            $pAmt2 = (float) $inst2->principal_due;
            $iAmt2 = (float) $inst2->interest_due;
            $tot2 = $pAmt2 + $iAmt2;

            $rep2 = LoanRepayment::create([
                'repayment_code' => 'REP-0002',
                'loan_given_id' => $loan1->id,
                'customer_id' => $loan1->customer_id,
                'loan_installment_id' => $inst2->id,
                'payment_date' => Carbon::now()->subMonths(2)->toDateString(),
                'principal_amount' => $pAmt2,
                'interest_amount' => $iAmt2,
                'penalty_amount' => 0.00,
                'total_amount' => $tot2,
                'payment_method' => 'upi',
                'account_id' => $acc2->id,
                'reference_number' => 'UPI/62991044321',
                'receipt_number' => 'RCP-202608-0002',
                'notes' => 'Installment #2 paid via Google Pay UPI',
                'received_by' => $accountantUser->id,
                'status' => 'completed',
            ]);

            $inst2->update([
                'principal_paid' => $pAmt2,
                'interest_paid' => $iAmt2,
                'total_paid' => $tot2,
                'status' => 'paid',
                'paid_date' => $rep2->payment_date,
            ]);

            $loan1->amount_repaid += $tot2;
            $loan1->principal_outstanding -= $pAmt2;
            $loan1->interest_outstanding -= $iAmt2;
            $loan1->save();
        }

        // Repayment for Loan 2 (Month 1)
        $inst2_1 = $loan2->installments()->where('installment_number', 1)->first();
        if ($inst2_1) {
            $p2Amt = (float) $inst2_1->principal_due;
            $i2Amt = (float) $inst2_1->interest_due;
            $tot2_1 = $p2Amt + $i2Amt;

            $rep3 = LoanRepayment::create([
                'repayment_code' => 'REP-0003',
                'loan_given_id' => $loan2->id,
                'customer_id' => $loan2->customer_id,
                'loan_installment_id' => $inst2_1->id,
                'payment_date' => Carbon::now()->subMonth()->toDateString(),
                'principal_amount' => $p2Amt,
                'interest_amount' => $i2Amt,
                'penalty_amount' => 500.00, // Small late fee
                'total_amount' => $tot2_1 + 500.00,
                'payment_method' => 'bank_transfer',
                'account_id' => $acc3->id,
                'reference_number' => 'IMPS7766554433',
                'receipt_number' => 'RCP-202609-0003',
                'notes' => 'Installment #1 paid with late penalty fee',
                'received_by' => $accountantUser->id,
                'status' => 'completed',
            ]);

            $inst2_1->update([
                'principal_paid' => $p2Amt,
                'interest_paid' => $i2Amt,
                'total_paid' => $tot2_1,
                'status' => 'paid',
                'paid_date' => $rep3->payment_date,
            ]);

            $loan2->amount_repaid += ($tot2_1 + 500.00);
            $loan2->principal_outstanding -= $p2Amt;
            $loan2->interest_outstanding -= $i2Amt;
            $loan2->save();
        }

        // 11. LOANS TAKEN (Business Borrowings)
        $loanTaken1 = LoanTaken::create([
            'borrowing_code' => 'BRW-0001',
            'lender_name' => 'Siddharth Oberoi',
            'lender_type' => 'investor',
            'associate_id' => $assoc1->id,
            'principal_amount' => 1000000.00,
            'interest_rate' => 1.00, // 1% per month
            'interest_frequency' => 'monthly',
            'interest_calculation_method' => 'flat',
            'borrowing_date' => Carbon::now()->subMonths(6)->toDateString(),
            'maturity_date' => Carbon::now()->addMonths(6)->toDateString(),
            'repayment_frequency' => 'monthly',
            'total_interest_payable' => 120000.00,
            'total_amount_payable' => 1120000.00,
            'amount_repaid' => 60000.00,
            'outstanding_principal' => 1000000.00,
            'outstanding_interest' => 60000.00,
            'next_due_date' => Carbon::now()->addDays(15)->toDateString(),
            'account_id' => $acc2->id,
            'status' => 'active',
            'notes' => 'HNI debt investor funding lending expansion',
        ]);

        // Monthly interest repayments made to Siddharth Oberoi
        LoanTakenRepayment::create([
            'loan_taken_id' => $loanTaken1->id,
            'payment_date' => Carbon::now()->subMonths(2)->toDateString(),
            'principal_paid' => 0.00,
            'interest_paid' => 10000.00,
            'total_paid' => 10000.00,
            'payment_method' => 'bank_transfer',
            'account_id' => $acc2->id,
            'reference_number' => 'RTGS00112233',
            'notes' => 'Monthly interest payment for month 4',
            'recorded_by' => $accountantUser->id,
        ]);

        LoanTakenRepayment::create([
            'loan_taken_id' => $loanTaken1->id,
            'payment_date' => Carbon::now()->subMonth()->toDateString(),
            'principal_paid' => 0.00,
            'interest_paid' => 10000.00,
            'total_paid' => 10000.00,
            'payment_method' => 'bank_transfer',
            'account_id' => $acc2->id,
            'reference_number' => 'RTGS00112244',
            'notes' => 'Monthly interest payment for month 5',
            'recorded_by' => $accountantUser->id,
        ]);

        // 12. EXPENSES
        $expenses = [
            [
                'expense_code' => 'EXP-0001',
                'category' => 'rent',
                'expense_date' => Carbon::now()->subMonth()->startOfMonth()->toDateString(),
                'amount' => 45000.00,
                'account_id' => $acc2->id,
                'payment_method' => 'bank_transfer',
                'description' => 'Office Premises Rent - Head Office Delhi',
                'status' => 'paid',
            ],
            [
                'expense_code' => 'EXP-0002',
                'category' => 'utilities',
                'expense_date' => Carbon::now()->subDays(20)->toDateString(),
                'amount' => 8500.00,
                'account_id' => $acc1->id,
                'payment_method' => 'cash',
                'description' => 'Electricity & High Speed Fiber Internet Bill',
                'status' => 'paid',
            ],
            [
                'expense_code' => 'EXP-0003',
                'category' => 'salaries',
                'expense_date' => Carbon::now()->subMonth()->endOfMonth()->toDateString(),
                'amount' => 85000.00,
                'account_id' => $acc2->id,
                'payment_method' => 'bank_transfer',
                'description' => 'Salary payment to Rajesh Verma (Risk Manager)',
                'employee_id' => $emp1->id,
                'status' => 'paid',
            ],
            [
                'expense_code' => 'EXP-0004',
                'category' => 'salaries',
                'expense_date' => Carbon::now()->subMonth()->endOfMonth()->toDateString(),
                'amount' => 70000.00,
                'account_id' => $acc2->id,
                'payment_method' => 'bank_transfer',
                'description' => 'Salary payment to Sunita Rao (Senior Accountant)',
                'employee_id' => $emp2->id,
                'status' => 'paid',
            ],
            [
                'expense_code' => 'EXP-0005',
                'category' => 'commissions',
                'expense_date' => Carbon::now()->subDays(15)->toDateString(),
                'amount' => 15000.00,
                'account_id' => $acc2->id,
                'payment_method' => 'bank_transfer',
                'description' => 'Commission payout to Vikram Sharma for customer loan disbursements',
                'associate_id' => $assoc1->id,
                'status' => 'paid',
            ],
            [
                'expense_code' => 'EXP-0006',
                'category' => 'legal_professional',
                'expense_date' => Carbon::now()->subDays(10)->toDateString(),
                'amount' => 12000.00,
                'account_id' => $acc3->id,
                'payment_method' => 'bank_transfer',
                'description' => 'Legal retainership and loan agreement documentation review',
                'status' => 'paid',
            ],
        ];

        foreach ($expenses as $exp) {
            $exp['created_by'] = $accountantUser->id;
            $exp['approved_by'] = $superAdmin->id;
            Expense::create($exp);
        }

        // 13. TRANSACTIONS LEDGER (Immutable historical entries)
        $txns = [
            [
                'transaction_number' => 'TXN-202605-0001',
                'transaction_date' => Carbon::now()->subMonths(5)->toDateString(),
                'transaction_type' => 'capital_introduced',
                'type_flow' => 'inflow',
                'amount' => 2500000.00,
                'account_id' => $acc2->id,
                'payment_method' => 'bank_transfer',
                'notes' => 'Initial capital injection by founder into HDFC account',
                'created_by' => $superAdmin->id,
                'status' => 'posted',
            ],
            [
                'transaction_number' => 'TXN-202606-0002',
                'transaction_date' => Carbon::now()->subMonths(4)->toDateString(),
                'transaction_type' => 'loan_disbursement',
                'type_flow' => 'outflow',
                'amount' => 500000.00,
                'fee_amount' => 10000.00,
                'account_id' => $acc2->id,
                'related_entity_type' => 'customer',
                'related_entity_id' => $cust1->id,
                'related_loan_id' => $loan1->id,
                'payment_method' => 'bank_transfer',
                'reference_number' => 'AGR-2026-0001',
                'notes' => 'Disbursement of loan LNG-0001 to Ramesh Gupta',
                'created_by' => $managerUser->id,
                'approved_by' => $superAdmin->id,
                'status' => 'posted',
            ],
            [
                'transaction_number' => 'TXN-202607-0003',
                'transaction_date' => Carbon::now()->subMonths(3)->toDateString(),
                'transaction_type' => 'loan_repayment',
                'type_flow' => 'inflow',
                'amount' => 45840.00,
                'account_id' => $acc2->id,
                'related_entity_type' => 'customer',
                'related_entity_id' => $cust1->id,
                'related_loan_id' => $loan1->id,
                'payment_method' => 'bank_transfer',
                'reference_number' => 'RCP-202607-0001',
                'notes' => 'Repayment installment #1 from Ramesh Gupta',
                'created_by' => $accountantUser->id,
                'status' => 'posted',
            ],
            [
                'transaction_number' => 'TXN-202608-0004',
                'transaction_date' => Carbon::now()->subMonths(2)->toDateString(),
                'transaction_type' => 'loan_disbursement',
                'type_flow' => 'outflow',
                'amount' => 300000.00,
                'fee_amount' => 7500.00,
                'account_id' => $acc3->id,
                'related_entity_type' => 'customer',
                'related_entity_id' => $cust2->id,
                'related_loan_id' => $loan2->id,
                'payment_method' => 'bank_transfer',
                'reference_number' => 'AGR-2026-0002',
                'notes' => 'Disbursement of loan LNG-0002 to Pooja Bhattacharya',
                'created_by' => $managerUser->id,
                'approved_by' => $superAdmin->id,
                'status' => 'posted',
            ],
            [
                'transaction_number' => 'TXN-202609-0005',
                'transaction_date' => Carbon::now()->subMonths(1)->toDateString(),
                'transaction_type' => 'salary_payment',
                'type_flow' => 'outflow',
                'amount' => 85000.00,
                'account_id' => $acc2->id,
                'related_entity_type' => 'employee',
                'related_entity_id' => $emp1->id,
                'payment_method' => 'bank_transfer',
                'notes' => 'Salary payout for Rajesh Verma',
                'created_by' => $accountantUser->id,
                'status' => 'posted',
            ],
        ];

        foreach ($txns as $t) {
            Transaction::create($t);
        }

        // 14. AUDIT LOGS
        AuditLog::create([
            'user_id' => $superAdmin->id,
            'user_name' => $superAdmin->name,
            'action' => 'system_init',
            'module' => 'system',
            'description' => 'System initialized with master chart of accounts, roles, and settings',
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Seeder Script',
        ]);

        AuditLog::create([
            'user_id' => $superAdmin->id,
            'user_name' => $superAdmin->name,
            'action' => 'approve',
            'module' => 'loans_given',
            'record_id' => (string) $loan1->id,
            'description' => 'Approved loan application LNG-0001 for customer Ramesh Gupta (₹5,00,000)',
            'ip_address' => '127.0.0.1',
            'user_agent' => 'Browser Chrome',
        ]);
    }
}
