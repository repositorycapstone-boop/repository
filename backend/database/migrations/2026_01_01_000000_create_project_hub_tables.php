<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role', 16)->default('student');
            $table->string('verification_status', 16)->default('pending');
            $table->string('student_number', 40)->nullable()->unique();
            $table->string('student_id_path')->nullable();
            $table->text('verification_note')->nullable();
            $table->index(['role', 'verification_status']);
        });

        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->restrictOnDelete();
            $table->string('title');
            $table->text('description');
            $table->string('category', 50);
            $table->string('status', 20)->default('planned');
            $table->date('due_date')->nullable();
            $table->string('file_path')->nullable();
            $table->string('file_name')->nullable();
            $table->timestamps();
            $table->index(['owner_id', 'status']);
        });

        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->text('summary');
            $table->string('file_path');
            $table->string('file_name');
            $table->string('status', 24)->default('submitted');
            $table->text('feedback')->nullable();
            $table->timestamps();
            $table->unique(['project_id', 'student_id']);
        });

        Schema::create('comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('author_id')->constrained('users')->cascadeOnDelete();
            $table->text('body');
            $table->timestamps();
        });

        Schema::create('hub_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('project_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('type', 40);
            $table->string('subject');
            $table->timestamps();
        });

        Schema::create('hub_event_user', function (Blueprint $table) {
            $table->foreignId('hub_event_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('read_at')->nullable();
            $table->primary(['hub_event_id', 'user_id']);
            $table->index(['user_id', 'read_at']);
        });
    }

    public function down(): void
    {
        foreach (['hub_event_user', 'hub_events', 'comments', 'submissions', 'projects'] as $table) {
            Schema::dropIfExists($table);
        }

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role', 'verification_status']);
            $table->dropUnique(['student_number']);
            $table->dropColumn(['role', 'verification_status', 'student_number', 'student_id_path', 'verification_note']);
        });
    }
};
