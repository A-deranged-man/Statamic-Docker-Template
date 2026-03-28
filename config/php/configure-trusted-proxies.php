<?php

/**
 * Configures Laravel to trust all proxies.
 *
 * The site runs behind a reverse proxy, so Laravel must honour forwarded
 * headers (X-Forwarded-For, X-Forwarded-Proto, X-Forwarded-Host).
 * Without this, Laravel generates http:// URLs and triggers mixed-content errors.
 *
 * This script is run once during setup and modifies bootstrap/app.php.
 */

$file = '/var/www/html/bootstrap/app.php';

if (!file_exists($file)) {
    fwrite(STDERR, "Error: $file not found.\n");
    exit(1);
}

$contents = file_get_contents($file);

if (str_contains($contents, '$middleware->trustProxies')) {
    echo "TrustProxies is already configured — skipping.\n";
    exit(0);
}

// Match the withMiddleware callback opening and inject the trustProxies call after it.
$pattern = '/(->withMiddleware\s*\(\s*function\s*\(\s*Middleware\s+\$middleware\s*\)\s*:\s*void\s*\{)/';
$replacement = "$1\n        \$middleware->trustProxies(at: '*');";

$updated = preg_replace($pattern, $replacement, $contents, 1);

if ($updated === null || $updated === $contents) {
    fwrite(STDERR, "Warning: Could not find the withMiddleware callback in $file.\n");
    fwrite(STDERR, "You may need to manually add: \$middleware->trustProxies(at: '*');\n");
    exit(1);
}

file_put_contents($file, $updated);
echo "Configured Laravel to trust all proxies.\n";
