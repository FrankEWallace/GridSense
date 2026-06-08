<?php

use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BuildingController;
use App\Http\Controllers\Api\ControlController;
use Illuminate\Support\Facades\Route;

// Public auth routes
Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
});

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    // Buildings
    Route::get('/buildings', [BuildingController::class, 'index']);
    Route::get('/buildings/{building}', [BuildingController::class, 'show']);
    Route::get('/buildings/{building}/dashboard', [BuildingController::class, 'dashboard']);

    // Alerts
    Route::get('/alerts', [AlertController::class, 'index']);
    Route::patch('/alerts/{alert}/acknowledge', [AlertController::class, 'acknowledge']);

    // Controls
    Route::post('/controls', [ControlController::class, 'execute']);
});
