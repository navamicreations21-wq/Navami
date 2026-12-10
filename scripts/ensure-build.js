import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const clientModules = path.join(root, 'client', 'node_modules');
const publicHtmlIndex = path.join(root, 'public_html', 'index.html');

if (fs.existsSync(clientModules)) {
  console.log('Building React client...');
  execSync('npm --prefix client run build', { cwd: root, stdio: 'inherit' });
} else if (fs.existsSync(publicHtmlIndex)) {
  console.log('Using pre-built production bundle in public_html/.');
} else {
  console.log('Installing client dependencies and building...');
  execSync('npm --prefix client install && npm --prefix client run build', { cwd: root, stdio: 'inherit' });
}
