<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CommentController;
use App\Http\Controllers\HubController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\StudentController;
use App\Http\Controllers\SubmissionController;
use Illuminate\Support\Facades\Route;

// Use a same-origin session and CSRF protection for browser clients.
Route::middleware('web')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:5,1');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('dashboard', [HubController::class, 'dashboard']);

        Route::get('students', [StudentController::class, 'index']);
        Route::patch('students/{student}/verification', [StudentController::class, 'verify'])->can('verify', 'student');
        Route::get('students/{student}/identification', [StudentController::class, 'identification']);

        Route::apiResource('projects', ProjectController::class);
        Route::get('projects/{project}/attachment', [ProjectController::class, 'download']);
        Route::get('projects/{project}/comments', [CommentController::class, 'index']);
        Route::post('projects/{project}/comments', [CommentController::class, 'store']);
        Route::get('submissions', [SubmissionController::class, 'index']);
        Route::get('projects/{project}/submissions', [SubmissionController::class, 'index']);
        Route::post('projects/{project}/submissions', [SubmissionController::class, 'store']);
        Route::patch('submissions/{submission}/review', [SubmissionController::class, 'review'])->can('review', 'submission');
        Route::get('submissions/{submission}/attachment', [SubmissionController::class, 'download']);

        Route::get('notifications', [HubController::class, 'notifications']);
        Route::patch('notifications/read-all', [HubController::class, 'readAll']);
        Route::patch('notifications/{event}/read', [HubController::class, 'read']);
    });
});
