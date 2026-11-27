<?php

namespace App\Support;

use App\Mail\HubUpdate;
use App\Models\HubEvent;
use App\Models\Project;
use App\Models\User;
use Illuminate\Support\Facades\Mail;

class HubActivity
{
    public static function record(User $actor, string $type, string $subject, ?Project $project, iterable $recipients = [], ?string $emailText = null): HubEvent
    {
        $event = HubEvent::create(['actor_id' => $actor->id, 'type' => $type, 'subject' => $subject, 'project_id' => $project?->id]);
        $people = collect($recipients)->unique('id')->reject(fn (User $user) => $user->id === $actor->id);
        $event->users()->attach($people->pluck('id'));

        // The default database queue shares the transaction with this event.
        if ($emailText !== null) {
            foreach ($people as $person) {
                Mail::to($person->email)->queue(new HubUpdate($subject, $emailText));
            }
        }

        return $event;
    }
}
