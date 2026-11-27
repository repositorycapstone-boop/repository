<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class HubEvent extends Model
{
    protected $fillable = ['actor_id', 'project_id', 'type', 'subject'];

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'hub_event_user')->withPivot('read_at');
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
