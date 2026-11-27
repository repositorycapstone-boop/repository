<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\HubActivity;
use App\Support\PrivateFiles;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $request->merge(['email' => strtolower(trim($request->string('email')->toString()))]);
        $data = $request->validate(['email' => 'required|email|max:255', 'password' => 'required|string|max:255']);

        if (! Auth::guard('web')->attempt($data)) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }

        $request->session()->regenerate();

        return response()->json(['user' => Auth::guard('web')->user()]);
    }

    public function register(Request $request): JsonResponse
    {
        $request->merge(['email' => strtolower(trim($request->string('email')->toString()))]);
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => ['required', 'string', 'max:255', 'confirmed', Password::min(8)],
            'student_number' => 'required|string|max:40|unique:users,student_number',
            'student_id' => 'required|image|mimes:jpg,jpeg,png,webp|max:5120',
        ]);

        try {
            $user = PrivateFiles::write($request->file('student_id'), 'student-ids', function (string $path) use ($data): User {
                return DB::transaction(function () use ($path, $data): User {
                    unset($data['student_id']);
                    $user = User::create($data + ['role' => 'student', 'verification_status' => 'pending', 'student_id_path' => $path]);
                    HubActivity::record($user, 'student_registered', $user->name, null, User::where('role', 'admin')->get());

                    return $user;
                });
            });
        } catch (UniqueConstraintViolationException) {
            // The database also enforces uniqueness when two requests pass validation together.
            $field = User::where('email', $data['email'])->exists() ? 'email' : 'student_number';
            throw ValidationException::withMessages([$field => 'An account already exists with this value.']);
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return response()->json(['user' => $user], 201);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $request->user()]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(null, 204);
    }
}
