<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BackupRecord extends Model
{
    use HasFactory;

    protected $table = 'backup_records';

    protected $fillable = [
        'filename',
        'file_path',
        'type',
        'file_size',
        'status',
        'records_count',
        'notes',
    ];
}
