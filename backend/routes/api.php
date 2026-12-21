<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AssociateController;
use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\ClientDepositController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\DailyDepositController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\ExpenseController;
use App\Http\Controllers\Api\FundController;
use App\Http\Controllers\Api\LoanGivenController;
use App\Http\Controllers\Api\LoanRepaymentController;
use App\Http\Controllers\Api\LoanTakenController;
use App\Http\Controllers\Api\PhotoController;
use App\Http\Controllers\Api\ProfitLossController;
use App\Http\Controllers\Api\RecurringDepositController;
use App\Http\Controllers\Api\ReportBackupController;
use App\Http\Controllers\Api\SystemSettingController;
use App\Http\Controllers\Api\TransactionController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Public Authentication & Tool Routes
Route::post('/login', [AuthController::class, 'login']);
Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
Route::post('/reset-password', [AuthController::class, 'resetPassword']);
Route::post('/calculate-preview', [LoanGivenController::class, 'previewCalculation']);

// Protected API Routes
Route::middleware('auth:sanctum')->group(function () {
    // Current User Profile & Auth
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);

    // Central Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Customers
    Route::apiResource('customers', CustomerController::class);

    // Repayments (Add, Edit, Delete Customer Repayments)
    Route::apiResource('repayments', LoanRepaymentController::class);
    Route::post('/repayments/{loanRepayment}/reverse', [LoanRepaymentController::class, 'reverse']);

    // Clients
    Route::apiResource('clients', ClientController::class);
    Route::post('/clients/{client}/close', [ClientController::class, 'closeAccount']);
    Route::post('/client-deposits/{deposit}/transaction', [ClientDepositController::class, 'recordTransaction']);
    Route::put('/client-deposits/{deposit}', [ClientDepositController::class, 'update']);

    // Recurring Deposits (RD)
    Route::get('/recurring-deposits', [RecurringDepositController::class, 'index']);
    Route::post('/recurring-deposits', [RecurringDepositController::class, 'store']);
    Route::put('/recurring-deposits/{recurringDeposit}', [RecurringDepositController::class, 'update']);
    Route::post('/recurring-deposits/{recurringDeposit}/transaction', [RecurringDepositController::class, 'recordTransaction']);

    // Daily Deposits (Target-based Fixed Deposit option)
    Route::get('/daily-deposits', [DailyDepositController::class, 'index']);
    Route::post('/daily-deposits', [DailyDepositController::class, 'store']);
    Route::put('/daily-deposits/{dailyDeposit}', [DailyDepositController::class, 'update']);
    Route::post('/daily-deposits/{dailyDeposit}/transaction', [DailyDepositController::class, 'recordTransaction']);
    Route::post('/daily-deposits/{dailyDeposit}/calculate-interest', [DailyDepositController::class, 'calculateInterest']);

    // Entity Photos (Customers & Clients)
    Route::get('/photos/{entityType}/{entityId}', [PhotoController::class, 'index']);
    Route::post('/photos/{entityType}/{entityId}', [PhotoController::class, 'store']);
    Route::put('/photos/{photo}', [PhotoController::class, 'update']);
    Route::delete('/photos/{photo}', [PhotoController::class, 'destroy']);

    // Loans Taken (Client Borrowings & Returns)
    Route::apiResource('loans-taken', LoanTakenController::class);
    Route::post('/loans-taken/{loanTaken}/repay', [LoanTakenController::class, 'recordRepayment']);
    Route::put('/loans-taken/repayments/{id}', [LoanTakenController::class, 'updateRepayment']);
    Route::delete('/loans-taken/repayments/{id}', [LoanTakenController::class, 'deleteRepayment']);

    // Reports, Export, Import & Full Backup/Restore
    Route::get('/reports/export', [ReportBackupController::class, 'export']);
    Route::get('/reports/import-template', [ReportBackupController::class, 'downloadImportTemplate']);
    Route::post('/reports/import-preview', [ReportBackupController::class, 'importPreview']);
    Route::post('/reports/import-confirm', [ReportBackupController::class, 'importConfirm']);
    Route::get('/reports/full-backup', [ReportBackupController::class, 'downloadFullBackup']);
    Route::post('/reports/restore', [ReportBackupController::class, 'restoreFullBackup']);
    Route::get('/reports/backup-history', [ReportBackupController::class, 'history']);

    // Loans Given (Lending)
    Route::apiResource('loans-given', LoanGivenController::class);
    Route::post('/loans-given/{loanGiven}/approve', [LoanGivenController::class, 'approve']);
    Route::post('/loans-given/{loanGiven}/reject', [LoanGivenController::class, 'reject']);
    Route::post('/loans-given/{loanGiven}/disburse', [LoanGivenController::class, 'disburse']);

    // Expenses
    Route::apiResource('expenses', ExpenseController::class);
    Route::post('/expenses/{expense}/approve', [ExpenseController::class, 'approve']);
    Route::post('/expenses/{expense}/reverse', [ExpenseController::class, 'reverse']);

    // Transactions Ledger
    Route::apiResource('transactions', TransactionController::class)->only(['index', 'store', 'show']);
    Route::post('/transactions/{transaction}/reverse', [TransactionController::class, 'reverse']);

    // Accounts & Settings
    Route::apiResource('accounts', AccountController::class);
    Route::get('/settings/fine', [SystemSettingController::class, 'getFineSettings']);
    Route::post('/settings/fine', [SystemSettingController::class, 'updateFineSettings']);
    Route::get('/settings', [SystemSettingController::class, 'index']);
    Route::post('/settings', [SystemSettingController::class, 'update']);
});
