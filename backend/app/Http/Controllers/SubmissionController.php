<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Submission;
use App\Support\ApiPage;
use App\Support\HubActivity;
use App\Support\PrivateFiles;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class SubmissionController extends Controller
{
    public function index(Request $request, ?Project $project = null)
    {
        Gate::authorize('viewAny', Project::class);

        if ($project?->exists) {
            Gate::authorize('view', $project);
        }

        $data = $request->validate(['status' => ['sometimes', Rule::in(Submission::STATUSES)]]);

        return Submission::query()->visibleTo($request->user())->with(['student:id,name', 'project:id,title,owner_id'])
            ->when($project?->exists, fn ($query) => $query->where('project_id', $project->id))
            ->when($data['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->latest('updated_at')->latest('id')->paginate(ApiPage::size($request));
    }

    public function store(Request $request, Project $project)
    {
        Gate::authorize('submit', $project);
        $data = $request->validate(['summary' => 'required|string|max:3000', 'attachment' => 'required|'.PrivateFiles::RULE]);
        $actor = $request->user();

        [$submission, $previousPath, $created] = PrivateFiles::write($request->file('attachment'), 'submissions', fn (string $path) => DB::transaction(function () use ($request, $project, $data, $actor, $path) {
            $current = Project::query()->lockForUpdate()->findOrFail($project->id);
            Gate::authorize('submit', $current);
            $submission = $current->submissions()->where('student_id', $actor->id)->lockForUpdate()->first();
            if ($submission && $submission->status !== 'revision_requested') {
                throw ValidationException::withMessages(['attachment' => 'You already submitted work for this project.']);
            }

            $previousPath = $submission?->file_path;
            $created = $submission === null;
            $submission ??= $current->submissions()->make(['student_id' => $actor->id]);
            $submission->fill([
                'summary' => $data['summary'],
                'file_path' => $path,
                'file_name' => PrivateFiles::name($request->file('attachment')),
                'status' => 'submitted',
                'feedback' => null,
            ])->save();
            HubActivity::record($actor, 'submission_created', $current->title, $current, [$current->owner],
                'A student submitted work for this project. Sign in to review it.');

            return [$submission, $previousPath, $created];
        }));
        PrivateFiles::delete($previousPath);

        return response()->json(['submission' => $submission], $created ? 201 : 200);
    }

    public function review(Request $request, Submission $submission)
    {
        Gate::authorize('review', $submission);
        $data = $request->validate(['status' => 'required|in:accepted,revision_requested', 'feedback' => 'required_if:status,revision_requested|nullable|string|max:3000']);

        $updated = DB::transaction(function () use ($request, $submission, $data) {
            Project::query()->lockForUpdate()->findOrFail($submission->project_id);
            $current = Submission::query()->lockForUpdate()->findOrFail($submission->id);
            if ($current->status !== 'submitted') {
                throw ValidationException::withMessages(['status' => 'This submission has already been reviewed.']);
            }

            $current->update($data);
            HubActivity::record($request->user(), 'submission_reviewed', $current->project->title, $current->project, [$current->student],
                'Your submission was reviewed. Sign in to see its status and any feedback.');

            return $current;
        });

        return response()->json(['submission' => $updated]);
    }

    public function download(Submission $submission)
    {
        Gate::authorize('view', $submission);

        return PrivateFiles::download($submission->file_path, $submission->file_name);
    }
}
