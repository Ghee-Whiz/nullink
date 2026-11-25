import { build } from 'esbuild';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const targets = [
  path.join(root, 'web-app'),
  path.join(root, 'extensions', 'chrome-edge'),
  path.join(root, 'extensions', 'firefox'),
];

const workerSrc = path.join(root, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.mjs');
const htmlSrc = path.join(root, 'leak-checker', 'index.html');
const cssSrc = path.join(root, 'leak-checker', 'leak-checker.css');

const FOOTER_LINK_SNIPPET = `    <div id="nullink-checker-bar" style="position:fixed;right:16px;bottom:16px;z-index:50;background:#161614;color:#ffffff;padding:8px 14px;border-radius:999px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Inter,sans-serif;font-size:12.5px;font-weight:600;box-shadow:0 4px 14px rgba(0,0,0,0.18);">
      <a href="./leak-checker.html" style="color:#ffffff;text-decoration:none;">Test Any PDF for Hidden Text Leaks →</a>
    </div>`;

for (const targetDir of targets) {
  const assetsDir = path.join(targetDir, 'assets');
  mkdirSync(assetsDir, { recursive: true });

  await build({
    entryPoints: [path.join(root, 'leak-checker', 'ui.js')],
    bundle: true,
    format: 'esm',
    minify: true,
    target: ['es2022'],
    outfile: path.join(assetsDir, 'leak-checker.js'),
  });

  copyFileSync(workerSrc, path.join(assetsDir, 'pdf.worker.min.mjs'));
  copyFileSync(cssSrc, path.join(assetsDir, 'leak-checker.css'));
  copyFileSync(htmlSrc, path.join(targetDir, 'leak-checker.html'));

  // Inject subtle link to leak-checker.html into index.html if not already present
  const indexPath = path.join(targetDir, 'index.html');
  let indexHtml = readFileSync(indexPath, 'utf8');
  if (!indexHtml.includes('nullink-checker-bar')) {
    indexHtml = indexHtml.replace('  </body>', `${FOOTER_LINK_SNIPPET}\n  </body>`);
    writeFileSync(indexPath, indexHtml, 'utf8');
  }

  console.log(`Built leak-checker into ${path.relative(root, targetDir)}`);
}
