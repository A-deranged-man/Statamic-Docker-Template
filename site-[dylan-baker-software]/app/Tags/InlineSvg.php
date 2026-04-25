<?php
namespace App\Tags;
use Statamic\Tags\Tags;
class InlineSvg extends Tags
{
    /**
     * {{ inline_svg :src="url" }}
     *
     * Safely inlines an SVG file from its public URL.
     * - Restricts reads to public/assets/ to prevent path traversal.
     * - Rejects any path that is not a .svg file.
     * - Strips <script> tags and event-handler attributes before output.
     */
    public function index(): string
    {
        $url  = $this->params->get('src', '');
        if (!$url) return '';

        // Resolve to an absolute path and normalise (resolves ../ etc.)
        $path = realpath(public_path(ltrim($url, '/')));

        // Allowlist: must live inside public/assets/ and be a .svg file
        $allowedBase = realpath(public_path('assets'));
        if (
            $path === false ||
            $allowedBase === false ||
            !str_starts_with($path, $allowedBase . DIRECTORY_SEPARATOR) ||
            strtolower(pathinfo($path, PATHINFO_EXTENSION)) !== 'svg'
        ) {
            return '';
        }

        $svg = file_get_contents($path);
        if ($svg === false) return '';

        // Strip <script> blocks and on* event-handler attributes
        $svg = preg_replace('/<script\b[^>]*>.*?<\/script>/is', '', $svg);
        $svg = preg_replace('/\s+on\w+\s*=\s*("[^"]*"|\'[^\']*\')/i', '', $svg);

        return $svg;
    }
}
