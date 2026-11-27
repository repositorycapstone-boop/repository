<?php

namespace App\Http\Controllers;

use App\Models\HubEvent;
use App\Models\Project;
use App\Models\Submission;
use App\Models\User;
use App\Support\ApiPage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HubController extends Controller
{
    public function dashboard(Request $request)
    {
        $user = $request->user();
        $projects = Project::query()->visibleTo($user);
        $submissions = Submission::query()->visibleTo($user);
        $pending = $user->role === 'admin' ? User::where('role', 'student')->where('verification_status', 'pending')->count() : null;
        $activity = HubEvent::query()
            ->where(function (Builder $query) use ($user) {
                $query->where('actor_id', $user->id)->orWhereHas('users', fn ($users) => $users->whereKey($user->id));
                if ($user->isStaff()) {
                    $query->orWhereHas('project', fn ($projects) => $projects->visibleTo($user));
                }
            })
            ->with('actor:id,name,role')->latest('id')->limit(5)->get();

        return response()->json([
            'stats' => [
                'projects' => (clone $projects)->count(),
                'in_progress' => (clone $projects)->where('status', 'in_progress')->count(),
                'completed' => (clone $projects)->where('status', 'completed')->count(),
                'submissions' => $submissions->count(),
                'pending_students' => $pending,
            ],
            'projects' => $projects->with('owner:id,name,role')->withCount('submissions')->latest('updated_at')->latest('id')->limit(4)->get(),
            'activity' => $activity,
            'unread' => $user->inbox()->wherePivotNull('read_at')->count(),
        ]);
    }

    public function notifications(Request $request)
    {
        return $request->user()->inbox()->with('actor:id,name,role')->latest('hub_events.id')->paginate(ApiPage::size($request));
    }

    public function read(Request $request, HubEvent $event)
    {
        $inbox = $request->user()->inbox();
        abort_unless($inbox->whereKey($event->id)->exists(), 404);
        $inbox->updateExistingPivot($event->id, ['read_at' => now()]);

        return response()->json(null, 204);
    }

    public function readAll(Request $request)
    {
        DB::table('hub_event_user')->where('user_id', $request->user()->id)->whereNull('read_at')
            ->update(['read_at' => now()]);

        return response()->json(null, 204);
    }
}
