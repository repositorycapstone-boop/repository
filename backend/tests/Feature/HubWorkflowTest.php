<?php

namespace Tests\Feature;

use App\Mail\HubUpdate;
use App\Models\Project;
use App\Models\User;
use App\Support\HubActivity;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class HubWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_students_register_with_private_identification_and_only_admin_can_decide(): void
    {
        Storage::fake('local');
        Mail::fake();
        $teacher = User::factory()->teacher()->create();
        $admin = User::factory()->admin()->create();
        $otherStudent = User::factory()->approvedStudent()->create();
        $this->getJson('/api/projects')->assertUnauthorized();

        $registration = $this->post('/api/register', [
            'name' => 'Taylor Student',
            'email' => 'TAYLOR@example.test',
            'student_number' => 'CIT-9801',
            'password' => 'another-very-long-password',
            'password_confirmation' => 'another-very-long-password',
            'student_id' => $this->identification(),
            'role' => 'admin',
            'verification_status' => 'approved',
        ], ['Accept' => 'application/json'])->assertCreated()
            ->assertJsonPath('user.role', 'student')
            ->assertJsonPath('user.verification_status', 'pending')
            ->assertJsonMissingPath('user.student_id_path');

        $student = User::findOrFail($registration->json('user.id'));
        Storage::disk('local')->assertExists($student->student_id_path);
        $this->getJson('/api/me')->assertJsonPath('user.email', 'taylor@example.test');
        $this->getJson('/api/projects')->assertForbidden();
        $this->get('/api/students/'.$student->id.'/identification')->assertDownload('student-identification.png');
        $this->postJson('/api/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/me')->assertUnauthorized();

        $this->actingAs($otherStudent)->get('/api/students/'.$student->id.'/identification')->assertForbidden();
        $this->actingAs($teacher)->get('/api/students/'.$student->id.'/identification')->assertForbidden();
        $this->patchJson('/api/students/'.$student->id.'/verification', ['status' => 'approved'])->assertForbidden();
        $this->getJson('/api/students')->assertJsonMissing(['email' => $student->email]);

        $this->actingAs($admin)->get('/api/students/'.$student->id.'/identification')->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->getJson('/api/students?status=pending&per_page=1')->assertJsonPath('total', 1)
            ->assertJsonPath('data.0.has_identification', 1)->assertJsonMissingPath('data.0.student_id_path');
        $this->patchJson('/api/students/'.$student->id.'/verification', ['status' => 'approved'])->assertOk();
        $this->patchJson('/api/students/'.$student->id.'/verification', ['status' => 'approved'])->assertUnprocessable();
        Mail::assertQueued(HubUpdate::class, fn ($mail) => $mail->hasTo($student->email) && $mail->heading === 'Student verification approved');

        $this->actingAs($student->fresh())->getJson('/api/projects')->assertOk();
        $this->getJson('/api/notifications')->assertJsonPath('data.0.type', 'verification_approved');
    }

    public function test_rejection_requires_a_reason_and_only_the_recipient_can_mark_its_notice_read(): void
    {
        Mail::fake();
        $admin = User::factory()->admin()->create();
        $student = User::factory()->create();
        $peer = User::factory()->approvedStudent()->create();
        $endpoint = '/api/students/'.$student->id.'/verification';

        $this->actingAs($admin)->patchJson($endpoint, ['status' => 'rejected'])->assertJsonValidationErrors('note');
        Mail::assertNothingQueued();
        $this->patchJson($endpoint, ['status' => 'rejected', 'note' => 'The student number could not be verified.'])
            ->assertJsonPath('user.verification_status', 'rejected');
        Mail::assertQueued(HubUpdate::class, fn ($mail) => $mail->hasTo($student->email) && str_contains($mail->messageText, 'student number'));

        $event = $student->inbox()->firstOrFail();
        HubActivity::record($admin, 'student_registered', 'Second notice', null, [$student, $peer]);
        $this->actingAs($peer)->patchJson('/api/notifications/'.$event->id.'/read')->assertNotFound();
        $this->actingAs($student->fresh())->patchJson('/api/notifications/'.$event->id.'/read')->assertNoContent();
        $this->getJson('/api/dashboard')->assertJsonPath('unread', 1);
        $this->patchJson('/api/notifications/read-all')->assertNoContent();
        $this->getJson('/api/dashboard')->assertJsonPath('unread', 0)->assertJsonPath('stats.projects', 0);
        $this->actingAs($peer)->getJson('/api/dashboard')->assertJsonPath('unread', 1);
    }

    public function test_project_role_scopes_file_safety_and_paginated_comments(): void
    {
        Storage::fake('local');
        Mail::fake();
        $owner = User::factory()->teacher()->create();
        $teacher = User::factory()->teacher()->create();
        $student = User::factory()->approvedStudent()->create();

        $fields = ['title' => 'Campus Lab', 'description' => 'Coursework resources.', 'category' => 'Web Development', 'status' => 'planned'];
        $this->actingAs($student)->postJson('/api/projects', $fields)->assertForbidden();
        $this->actingAs($owner)->postJson('/api/projects', $fields + [
            'attachment' => UploadedFile::fake()->createWithContent('unsafe.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>'),
        ])->assertJsonValidationErrors('attachment');
        $response = $this->post('/api/projects', $fields + ['attachment' => $this->textFile('lab-notes.txt')], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonMissingPath('project.file_path');
        $project = Project::findOrFail($response->json('project.id'));
        $endpoint = '/api/projects/'.$project->id;

        $this->actingAs($teacher)->getJson('/api/projects')->assertJsonPath('total', 0);
        $this->get($endpoint.'/attachment')->assertForbidden();
        $this->putJson($endpoint, $fields)->assertForbidden();
        $this->actingAs($student)->get($endpoint.'/attachment')->assertDownload('lab-notes.txt');
        $this->postJson($endpoint.'/comments', ['body' => 'Where are the samples?'])->assertCreated();
        $this->postJson($endpoint.'/comments', ['body' => 'I found them.'])->assertCreated();
        $this->getJson($endpoint.'/comments?per_page=1&page=2')->assertJsonPath('total', 2)->assertJsonPath('data.0.body', 'Where are the samples?');
        $this->getJson($endpoint.'/comments?per_page=51')->assertJsonValidationErrors('per_page');

        $this->actingAs($owner)->deleteJson($endpoint)->assertNoContent();
        Storage::disk('local')->assertMissing($project->file_path);
        $this->assertDatabaseMissing('comments', ['project_id' => $project->id]);
    }

    public function test_submission_review_resubmission_and_project_update_are_persisted(): void
    {
        Storage::fake('local');
        Mail::fake();
        $project = Project::factory()->create();
        $student = User::factory()->approvedStudent()->create();
        $peer = User::factory()->approvedStudent()->create();
        $teacher = User::factory()->teacher()->create();
        $endpoint = '/api/projects/'.$project->id.'/submissions';
        $data = ['summary' => 'First milestone', 'attachment' => $this->textFile('milestone.txt')];

        $this->actingAs($student)->post($endpoint, $data, ['Accept' => 'application/json'])->assertCreated();
        $submission = $student->submissions()->firstOrFail();
        $this->post($endpoint, ['summary' => 'Duplicate milestone', 'attachment' => $this->textFile('milestone.txt')], ['Accept' => 'application/json'])->assertUnprocessable();
        $this->assertCount(1, Storage::disk('local')->files('submissions'));
        Mail::assertQueued(HubUpdate::class, fn ($mail) => $mail->hasTo($project->owner->email));

        $review = '/api/submissions/'.$submission->id.'/review';
        $download = '/api/submissions/'.$submission->id.'/attachment';
        $this->actingAs($peer)->getJson($endpoint)->assertJsonPath('total', 0);
        $this->get($download)->assertForbidden();
        $this->actingAs($teacher)->patchJson($review, ['status' => 'accepted'])->assertForbidden();
        $this->actingAs($project->owner)->getJson('/api/submissions')->assertJsonPath('total', 1);
        $this->get($download)->assertDownload('milestone.txt');
        $this->patchJson($review, ['status' => 'revision_requested'])->assertJsonValidationErrors('feedback');
        $this->patchJson($review, ['status' => 'revision_requested', 'feedback' => 'Add citations.'])->assertOk();
        Mail::assertQueued(HubUpdate::class, fn ($mail) => $mail->hasTo($student->email));

        $this->actingAs($student)->getJson($endpoint)->assertJsonPath('data.0.feedback', 'Add citations.');
        $this->post($endpoint, ['summary' => 'Citations added', 'attachment' => $this->textFile('revision.txt')], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('submission.status', 'submitted');
        Storage::disk('local')->assertMissing($submission->file_path);
        $this->actingAs($project->owner)->patchJson($review, ['status' => 'accepted'])->assertOk();
        $this->putJson('/api/projects/'.$project->id, [
            'title' => $project->title, 'category' => $project->category, 'description' => $project->description, 'status' => 'completed',
        ])->assertOk();
        Mail::assertQueued(HubUpdate::class, fn ($mail) => $mail->hasTo($student->email) && str_contains($mail->messageText, 'completed'));
        $this->actingAs($student)->getJson('/api/dashboard')->assertJsonPath('stats.completed', 1)->assertJsonPath('stats.submissions', 1);
        $this->postJson($endpoint, ['summary' => 'Late attempt'])->assertForbidden();
    }

    private function identification(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('identification.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a3sAAAAASUVORK5CYII='
        ));
    }

    private function textFile(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, 'CIT Lab 1: assignment notes');
    }
}
