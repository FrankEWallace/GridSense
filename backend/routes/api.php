<?php

use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BuildingController;
use App\Http\Controllers\Api\ControlController;
use App\Http\Controllers\Api\EdgeController;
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

    // Sensor reading history (for charts)
    Route::get('/buildings/{building}/sensors/{sensor}/readings', [BuildingController::class, 'sensorReadings']);
});

// Edge device telemetry sync (device-key auth, not a user token).
// See docs/EDGE_SYNC.md for the full contract.
Route::middleware('edge.auth')->group(function () {
    Route::post('/edge/sync', [EdgeController::class, 'sync']);
    Route::get('/edge/rules', [EdgeController::class, 'rules']);
});
