<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    use HasFactory;

    public const CATEGORIES = ['Web Development', 'Mobile Development', 'UI/UX Design', 'Data & Analytics', 'Networking', 'Other'];

    public const STATUSES = ['planned', 'in_progress', 'completed'];

    protected $fillable = ['title', 'description', 'category', 'status', 'due_date', 'file_path', 'file_name', 'owner_id'];

    protected $hidden = ['file_path'];

    protected function casts(): array
    {
        return ['due_date' => 'date:Y-m-d'];
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return match ($user->role) {
            'admin' => $query,
            'teacher' => $query->where('owner_id', $user->id),
            default => $user->isApprovedStudent() ? $query : $query->whereRaw('1 = 0'),
        };
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function submissions(): HasMany
    {
        return $this->hasMany(Submission::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }
}
