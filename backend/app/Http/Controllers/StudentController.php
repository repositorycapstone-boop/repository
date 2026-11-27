<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Support\ApiPage;
use App\Support\HubActivity;
use App\Support\PrivateFiles;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class StudentController extends Controller
{
    public function index(Request $request)
    {
        Gate::authorize('viewAny', User::class);
        $admin = $request->user()->role === 'admin';
        $filters = $request->validate(['q' => 'sometimes|nullable|string|max:100', 'status' => 'sometimes|in:pending,approved,rejected']);
        $query = User::query()->where('role', 'student')
            ->select('id', 'name', 'email', 'student_number', 'verification_status', 'created_at')
            ->when(! $admin, fn ($query) => $query->where('verification_status', 'approved'))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('verification_status', $status))
            ->when($filters['q'] ?? null, fn ($query, $q) => $query->where(fn ($match) => $match
                ->where('name', 'like', '%'.$q.'%')->orWhere('student_number', 'like', '%'.$q.'%')->orWhere('email', 'like', '%'.$q.'%')))
            ->latest('id');

        if ($admin) {
            $query->addSelect('verification_note')->selectRaw('student_id_path IS NOT NULL AS has_identification');
        }

        return $query->paginate(ApiPage::size($request));
    }

    public function verify(Request $request, User $student)
    {
        Gate::authorize('verify', $student);
        $data = $request->validate([
            'status' => 'required|in:approved,rejected',
            'note' => 'required_if:status,rejected|nullable|string|max:1000',
        ]);

        DB::transaction(function () use ($request, $student, $data): void {
            $current = User::query()->lockForUpdate()->findOrFail($student->id);
            if ($current->verification_status !== 'pending') {
                throw ValidationException::withMessages(['status' => 'This application has already been reviewed.']);
            }

            $approved = $data['status'] === 'approved';
            $note = $approved ? null : $data['note'];
            $current->update(['verification_status' => $data['status'], 'verification_note' => $note]);
            HubActivity::record(
                $request->user(), 'verification_'.$data['status'], 'Student verification '.$data['status'], null, [$current],
                $approved ? 'Your student account is approved. Sign in to browse and submit projects.' : 'Your student verification was rejected. Reason: '.$note,
            );
        });

        return response()->json(['user' => $student->fresh()]);
    }

    public function identification(User $student)
    {
        Gate::authorize('viewIdentification', $student);

        return PrivateFiles::download($student->student_id_path, 'student-identification.'.pathinfo($student->student_id_path ?? '', PATHINFO_EXTENSION));
    }
}
