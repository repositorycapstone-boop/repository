<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\User;
use App\Support\ApiPage;
use App\Support\HubActivity;
use App\Support\PrivateFiles;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class ProjectController extends Controller
{
    public function index(Request $request)
    {
        Gate::authorize('viewAny', Project::class);
        $data = $request->validate([
            'q' => 'sometimes|nullable|string|max:100',
            'status' => ['sometimes', Rule::in(Project::STATUSES)],
            'category' => ['sometimes', Rule::in(Project::CATEGORIES)],
        ]);

        return Project::query()->visibleTo($request->user())->with('owner:id,name,role')->withCount('submissions')
            ->when($data['q'] ?? null, fn ($query, $q) => $query->where(fn ($match) => $match
                ->where('title', 'like', '%'.$q.'%')->orWhere('description', 'like', '%'.$q.'%')))
            ->when($data['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($data['category'] ?? null, fn ($query, $category) => $query->where('category', $category))
            ->latest('updated_at')->latest('id')->paginate(ApiPage::size($request));
    }

    public function show(Request $request, Project $project)
    {
        Gate::authorize('view', $project);

        return response()->json([
            'project' => $project->load('owner:id,name,role')->loadCount('submissions'),
            'permissions' => ['manage' => $request->user()->can('update', $project), 'submit' => $request->user()->can('submit', $project)],
        ]);
    }

    public function store(Request $request)
    {
        Gate::authorize('create', Project::class);
        $data = $this->attributes($request);
        $actor = $request->user();

        $project = PrivateFiles::write($request->file('attachment'), 'projects', fn (?string $path) => DB::transaction(function () use ($request, $actor, $data, $path) {
            $project = $actor->projects()->create($data + ['file_path' => $path, 'file_name' => $path ? PrivateFiles::name($request->file('attachment')) : null]);
            HubActivity::record($actor, 'project_created', $project->title, $project);

            return $project;
        }));

        return response()->json(['project' => $project], 201);
    }

    public function update(Request $request, Project $project)
    {
        Gate::authorize('update', $project);
        $data = $this->attributes($request);
        $actor = $request->user();

        [$current, $previousPath] = PrivateFiles::write($request->file('attachment'), 'projects', fn (?string $path) => DB::transaction(function () use ($request, $project, $data, $actor, $path) {
            $current = Project::query()->lockForUpdate()->findOrFail($project->id);
            $previousPath = $path ? $current->file_path : null;
            $statusChanged = $current->status !== $data['status'];
            $current->update($data + ($path ? ['file_path' => $path, 'file_name' => PrivateFiles::name($request->file('attachment'))] : []));
            $participants = User::query()->where('verification_status', 'approved')
                ->whereHas('submissions', fn ($query) => $query->where('project_id', $current->id))->get()
                ->push($current->owner);

            HubActivity::record($actor, $statusChanged ? 'project_status_changed' : 'project_updated', $current->title, $current, $participants,
                $statusChanged ? 'The project status is now '.str_replace('_', ' ', $current->status).'. Sign in for details.' : 'The project details have changed. Sign in to see the update.');

            return [$current, $previousPath];
        }));
        PrivateFiles::delete($previousPath);

        return response()->json(['project' => $current]);
    }

    public function destroy(Project $project)
    {
        Gate::authorize('delete', $project);
        $paths = DB::transaction(function () use ($project) {
            $current = Project::query()->lockForUpdate()->findOrFail($project->id);
            $paths = $current->submissions()->pluck('file_path')->push($current->file_path);
            $current->delete();

            return $paths;
        });

        $paths->each(fn (?string $path) => PrivateFiles::delete($path));

        return response()->json(null, 204);
    }

    public function download(Project $project)
    {
        Gate::authorize('view', $project);

        return PrivateFiles::download($project->file_path, $project->file_name ?? 'attachment');
    }

    private function attributes(Request $request): array
    {
        $data = $request->validate([
            'title' => 'required|string|max:180',
            'description' => 'required|string|max:5000',
            'category' => ['required', Rule::in(Project::CATEGORIES)],
            'status' => ['required', Rule::in(Project::STATUSES)],
            'due_date' => 'nullable|date_format:Y-m-d',
            'attachment' => 'nullable|'.PrivateFiles::RULE,
        ]);
        unset($data['attachment']);

        return $data;
    }
}
