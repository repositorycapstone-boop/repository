<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;

Artisan::command('hub:create-staff {role} {email} {name}', function (): int {
    $input = [
        'role' => $this->argument('role'), 'email' => strtolower(trim($this->argument('email'))),
        'name' => $this->argument('name'), 'password' => $this->secret('New account password'),
    ];
    $check = Validator::make($input, [
        'role' => 'required|in:admin,teacher', 'email' => 'required|email|max:255|unique:users,email',
        'name' => 'required|string|max:120', 'password' => 'required|string|min:12|max:255',
    ]);

    if ($check->fails()) {
        foreach ($check->errors()->all() as $error) {
            $this->error($error);
        }

        return 1;
    }

    User::create($check->validated() + ['verification_status' => 'approved']);
    $this->info('Staff account created.');

    return 0;
})->purpose('Create a ProjectHub administrator or teacher');
