<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class SubmissionFactory extends Factory
{
    public function definition(): array
    {
        return [
            'project_id' => Project::factory(),
            'student_id' => User::factory()->approvedStudent(),
            'summary' => fake()->paragraph(),
            'file_path' => 'submissions/'.fake()->uuid().'.txt',
            'file_name' => 'project-submission.txt',
            'status' => 'submitted',
        ];
    }
}
