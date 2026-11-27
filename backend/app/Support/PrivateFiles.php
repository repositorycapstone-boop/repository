<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class PrivateFiles
{
    public const RULE = 'file|mimes:pdf,jpg,jpeg,png,webp,txt,zip|max:10240';

    public static function write(?UploadedFile $file, string $directory, callable $callback): mixed
    {
        $path = $file ? $file->store($directory, 'local') : null;
        if ($path === false) {
            throw new RuntimeException('Could not store the file.');
        }

        try {
            return $callback($path);
        } catch (Throwable $error) {
            self::delete($path);
            throw $error;
        }
    }

    public static function name(UploadedFile $file): string
    {
        $original = $file->getClientOriginalName();
        $stem = Str::limit(pathinfo($original, PATHINFO_FILENAME), 160, '');
        $extension = $file->guessExtension();

        return ($stem ?: 'attachment').($extension ? '.'.$extension : '');
    }

    public static function delete(?string $path): void
    {
        if ($path) {
            Storage::disk('local')->delete($path);
        }
    }

    public static function download(?string $path, string $name): StreamedResponse
    {
        abort_unless($path && Storage::disk('local')->exists($path), 404, 'File not found.');

        return Storage::disk('local')->download($path, $name, [
            'Content-Type' => 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
