<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isStaff();
    }

    public function verify(User $user, User $student): bool
    {
        return $user->role === 'admin' && $student->role === 'student';
    }

    public function viewIdentification(User $user, User $student): bool
    {
        return $this->verify($user, $student) || ($user->id === $student->id && $student->role === 'student');
    }
}
