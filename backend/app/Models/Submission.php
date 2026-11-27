<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Submission extends Model
{
    use HasFactory;

    public const STATUSES = ['submitted', 'revision_requested', 'accepted'];

    protected $fillable = ['project_id', 'student_id', 'summary', 'file_path', 'file_name', 'status', 'feedback'];

    protected $hidden = ['file_path'];

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return $query->whereHas('project', fn (Builder $projects) => $projects->visibleTo($user))
            ->when($user->role === 'student', fn (Builder $submissions) => $submissions->where('student_id', $user->id));
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }
}
