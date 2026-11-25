import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const firefoxDir = path.join(root, 'extensions', 'firefox');
const distDir = path.join(root, 'dist');
mkdirSync(distDir, { recursive: true });

const manifest = JSON.parse(readFileSync(path.join(firefoxDir, 'manifest.json'), 'utf8'));
const version = manifest.version;
const zipOut = path.join(distDir, `nullink-firefox-v${version}.zip`);

rmSync(zipOut, { force: true });
execSync(`zip -r -9 "${zipOut}" . -x "*.DS_Store" "__MACOSX/*"`, {
  cwd: firefoxDir,
  stdio: 'inherit',
});

console.log(`Packaged Firefox Add-on: ${zipOut}`);
