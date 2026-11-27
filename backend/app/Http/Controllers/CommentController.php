<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Support\ApiPage;
use App\Support\HubActivity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CommentController extends Controller
{
    public function index(Request $request, Project $project)
    {
        Gate::authorize('view', $project);

        return $project->comments()->with('author:id,name,role')->latest('id')->paginate(ApiPage::size($request));
    }

    public function store(Request $request, Project $project)
    {
        Gate::authorize('view', $project);
        $data = $request->validate(['body' => 'required|string|max:2000']);

        $comment = DB::transaction(function () use ($project, $request, $data) {
            $comment = $project->comments()->create($data + ['author_id' => $request->user()->id]);
            HubActivity::record($request->user(), 'comment_created', $project->title, $project, [$project->owner]);

            return $comment->load('author:id,name,role');
        });

        return response()->json(['comment' => $comment], 201);
    }
}
