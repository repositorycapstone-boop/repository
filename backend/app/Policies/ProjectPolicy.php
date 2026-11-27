<?php

namespace App\Policies;

use App\Models\Project;
use App\Models\User;

class ProjectPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isStaff() || $user->isApprovedStudent();
    }

    public function view(User $user, Project $project): bool
    {
        return $this->update($user, $project) || $user->isApprovedStudent();
    }

    public function create(User $user): bool
    {
        return $user->isStaff();
    }

    public function update(User $user, Project $project): bool
    {
        return $user->role === 'admin' || ($user->role === 'teacher' && $user->id === $project->owner_id);
    }

    public function delete(User $user, Project $project): bool
    {
        return $this->update($user, $project);
    }

    public function submit(User $user, Project $project): bool
    {
        return $user->isApprovedStudent() && $project->status !== 'completed';
    }
}
