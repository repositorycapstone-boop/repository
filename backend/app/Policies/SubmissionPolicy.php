<?php

namespace App\Policies;

use App\Models\Submission;
use App\Models\User;

class SubmissionPolicy
{
    public function view(User $user, Submission $submission): bool
    {
        return $this->review($user, $submission)
            || ($user->isApprovedStudent() && $user->id === $submission->student_id);
    }

    public function review(User $user, Submission $submission): bool
    {
        return $user->can('update', $submission->project);
    }
}
