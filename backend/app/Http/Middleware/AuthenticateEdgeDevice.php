<?php

namespace App\Http\Middleware;

use App\Models\EdgeDevice;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\Response;

/**
 * Authenticates an edge gateway via its device identifier + secret key.
 *
 * Headers:
 *   X-Device-Id   stable hardware identifier (e.g. gs-edge-0001)
 *   X-Device-Key  the secret shown once at provisioning (compared to api_key_hash)
 *
 * The resolved EdgeDevice is attached to the request as `edge_device`.
 *
 * Production hardening (see docs/EDGE_SYNC.md §2): additionally verify an
 * X-Signature: sha256=<HMAC-SHA256(device_key, raw_body)> header.
 */
class AuthenticateEdgeDevice
{
    public function handle(Request $request, Closure $next): Response
    {
        $identifier = $request->header('X-Device-Id');
        $key = $request->header('X-Device-Key');

        if (! $identifier || ! $key) {
            return response()->json(['message' => 'Missing device credentials'], 401);
        }

        $device = EdgeDevice::where('identifier', $identifier)->first();

        if (! $device || ! Hash::check($key, $device->api_key_hash)) {
            return response()->json(['message' => 'Invalid device credentials'], 401);
        }

        if ($device->status === 'provisioning') {
            // First authenticated contact promotes the device to online.
            $device->status = 'online';
        }

        $device->forceFill(['last_seen_at' => now()])->save();

        $request->attributes->set('edge_device', $device);

        return $next($request);
    }
}
