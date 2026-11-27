<?php

namespace App\Support;

use Illuminate\Http\Request;

class ApiPage
{
    public static function size(Request $request, int $default = 12): int
    {
        $data = $request->validate([
            'page' => 'sometimes|integer|min:1|max:100000',
            'per_page' => 'sometimes|integer|min:1|max:50',
        ]);

        return (int) ($data['per_page'] ?? $default);
    }
}
