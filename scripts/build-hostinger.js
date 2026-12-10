import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const clientDir = path.join(root, 'client');
const distDir = path.join(clientDir, 'dist');
const publicHtmlDir = path.join(root, 'public_html');

console.log('1. Building React frontend...');
execSync('npm --prefix client run build', { cwd: root, stdio: 'inherit' });

console.log('2. Syncing client/dist into public_html/...');
// Remove old compiled index.html and assets in public_html while preserving api/ and .htaccess
const oldIndex = path.join(publicHtmlDir, 'index.html');
if (fs.existsSync(oldIndex)) fs.unlinkSync(oldIndex);

const oldAssets = path.join(publicHtmlDir, 'assets');
if (fs.existsSync(oldAssets)) fs.rmSync(oldAssets, { recursive: true, force: true });

fs.cpSync(distDir, publicHtmlDir, { recursive: true });
console.log('3. public_html/ is ready for Hostinger Shared Hosting!');
