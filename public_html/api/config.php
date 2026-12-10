<?php
/**
 * Navami Satva - Hostinger Shared Hosting Configuration
 *
 * By default, the site runs out-of-the-box using SQLite (api/data/navami.db)
 * with zero database setup required.
 *
 * To use Hostinger MySQL instead:
 * 1. Create a MySQL database & user in Hostinger hPanel -> Databases -> Management.
 * 2. Change DB_DRIVER to 'mysql' and fill in DB_HOST, DB_NAME, DB_USER, DB_PASS below.
 */

define('DB_DRIVER', getenv('DB_DRIVER') ?: 'sqlite'); // 'sqlite' or 'mysql'
define('DB_HOST', getenv('DB_HOST') ?: 'localhost');
define('DB_NAME', getenv('DB_NAME') ?: '');
define('DB_USER', getenv('DB_USER') ?: '');
define('DB_PASS', getenv('DB_PASS') ?: '');

define('SQLITE_PATH', __DIR__ . '/data/navami.db');
define('UPLOADS_DIR', __DIR__ . '/uploads');

// Change this to a long random string in production
define('ADMIN_TOKEN_SECRET', getenv('ADMIN_TOKEN_SECRET') ?: 'navami-satva-hostinger-secret-2026-x9k2');
