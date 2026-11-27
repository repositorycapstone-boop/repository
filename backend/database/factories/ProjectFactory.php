<?php

namespace Database\Factories;

use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class ProjectFactory extends Factory
{
    public function definition(): array
    {
        return [
            'owner_id' => User::factory()->teacher(),
            'title' => fake()->unique()->sentence(3),
            'description' => fake()->paragraph(),
            'category' => fake()->randomElement(Project::CATEGORIES),
            'status' => 'in_progress',
            'due_date' => now()->addMonth()->toDateString(),
        ];
    }
}
