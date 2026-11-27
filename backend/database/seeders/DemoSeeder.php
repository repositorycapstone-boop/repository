<?php

namespace Database\Seeders;

use App\Models\Project;
use App\Models\User;
use App\Support\HubActivity;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new \RuntimeException('The demo seeder is restricted to local environments.');
        }

        DB::transaction(function (): void {
            $admin = $this->person('Alex Morgan', 'admin', 'admin');
            $teachers = [
                $this->person('Maria Reyes', 'teacher', 'teacher'),
                $this->person('Gabriel Santos', 'gabriel', 'teacher'),
                $this->person('Elena Torres', 'elena', 'teacher'),
                $this->person('Daniel Cruz', 'daniel', 'teacher'),
            ];
            $names = ['Jamie Rivera', 'Isabella Chen', 'Noah Williams', 'Sophia Lee', 'Liam Scott', 'Amara Patel', 'Mia Thompson', 'Ethan Clark', 'Olivia Gomez', 'Avery Brooks', 'Riley Bennet', 'Jordan Kim'];
            $students = collect($names)->map(fn ($name, $i) => $this->person($name, $i ? 'student'.($i + 1) : 'student', 'student', $i));
            $records = [
                ['Campus Connect Portal', 'A centralized platform for students to discover campus events, organizations, and academic resources.', 'Web Development', 'in_progress'],
                ['Smart Attendance System', 'A mobile attendance system that uses QR codes to streamline classroom check-ins and reporting.', 'Mobile Development', 'in_progress'],
                ['CIT Student Handbook', 'A digital redesign of the student handbook with accessible navigation and an improved reading experience.', 'UI/UX Design', 'completed'],
                ['Research Data Dashboard', 'An interactive dashboard for exploring department research metrics and student survey results.', 'Data & Analytics', 'planned'],
                ['Library Discovery', 'A catalog experience for finding and reserving course materials.', 'Web Development', 'in_progress'],
                ['Network Monitoring Lab', 'A monitoring interface for classroom network exercises.', 'Networking', 'completed'],
                ['Student Wellness App', 'An appointment and resource guide for student wellness.', 'Mobile Development', 'planned'],
                ['Open Lab Scheduler', 'A booking tool for labs and group study rooms.', 'Web Development', 'in_progress'],
                ['Accessibility Audit Toolkit', 'A set of practical tools for evaluating academic websites.', 'UI/UX Design', 'completed'],
                ['Graduate Outcomes Explorer', 'An exploration of graduate outcomes by academic program.', 'Data & Analytics', 'in_progress'],
                ['Peer Tutoring Directory', 'A directory linking tutors with students who need help.', 'Web Development', 'in_progress'],
                ['Campus Wayfinding', 'A guide to accessible routes between academic buildings.', 'Mobile Development', 'in_progress'],
            ];

            $projects = collect($records)->map(function ($record, $i) use ($teachers) {
                [$title, $description, $category, $status] = $record;

                return Project::firstOrCreate(['title' => $title], [
                    'description' => $description, 'category' => $category, 'status' => $status,
                    'owner_id' => $teachers[$i % 4]->id, 'due_date' => now()->addDays(4 + $i * 2)->toDateString(),
                    'updated_at' => now()->subHours($i + 1), 'created_at' => now()->subWeeks(2),
                ]);
            });

            if ($projects[0]->submissions()->exists()) {
                return;
            }

            foreach ([4, 3, 4, 0, 2, 2, 0, 3] as $projectIndex => $count) {
                for ($i = 0; $i < $count; $i++) {
                    $path = "demo/submission-{$projectIndex}-{$i}.txt";
                    Storage::disk('local')->put($path, "Sample CIT ProjectHub submission for {$projects[$projectIndex]->title}.");
                    $projects[$projectIndex]->submissions()->create([
                        'student_id' => $students[$i]->id, 'summary' => 'Design and implementation summary for faculty review.',
                        'status' => $projects[$projectIndex]->status === 'completed' ? 'accepted' : 'submitted',
                        'file_path' => $path, 'file_name' => 'project-summary.txt',
                    ]);
                }
            }

            $projects[0]->comments()->create(['author_id' => $students[0]->id, 'body' => 'I have uploaded the first milestone. The event discovery flow is ready for feedback.']);
            $projects[0]->comments()->create(['author_id' => $teachers[0]->id, 'body' => 'Thanks, Jamie! Please include the accessibility checks in the next milestone.']);
            $events = [
                [$teachers[3], 'project_created', $projects[3]->title, $projects[3], []],
                [$students[1], 'comment_created', $projects[0]->title, $projects[0], [$teachers[0]]],
                [$teachers[2], 'project_status_changed', $projects[2]->title, $projects[2], [$students[0]]],
                [$students[0], 'submission_created', $projects[1]->title, $projects[1], [$teachers[1], $admin]],
                [$students[9], 'student_registered', $students[9]->name, null, [$admin]],
            ];
            foreach ($events as $i => [$actor, $type, $subject, $project, $recipients]) {
                $event = HubActivity::record($actor, $type, $subject, $project, $recipients);
                $event->forceFill(['created_at' => now()->subHours([24, 8, 4, 2, 0][$i])->subMinutes(15)])->save();
            }
        });
    }

    private function person(string $name, string $alias, string $role, ?int $index = null): User
    {
        return User::firstOrCreate(['email' => $alias.'@projecthub.test'], [
            'name' => $name, 'role' => $role, 'password' => 'ProjectHubDemo!',
            'verification_status' => $index !== null && $index >= 9 ? 'pending' : 'approved',
            'student_number' => $index === null ? null : 'CIT-'.(1201 + $index),
        ]);
    }
}
