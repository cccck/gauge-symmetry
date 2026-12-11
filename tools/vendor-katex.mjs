// Copies the KaTeX distribution from node_modules into site/assets/vendor/katex
// so the published site has no runtime CDN dependency.
import { cpSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', 'katex', 'dist');
const dst = join(root, 'site', 'assets', 'vendor', 'katex');

rmSync(dst, { recursive: true, force: true });
mkdirSync(join(dst, 'contrib'), { recursive: true });
mkdirSync(join(dst, 'fonts'), { recursive: true });
for (const f of ['katex.min.js', 'katex.min.css']) cpSync(join(src, f), join(dst, f));
cpSync(join(root, 'node_modules', 'katex', 'LICENSE'), join(dst, 'LICENSE'));
cpSync(join(src, 'contrib', 'auto-render.min.js'), join(dst, 'contrib', 'auto-render.min.js'));
for (const f of readdirSync(join(src, 'fonts'))) {
  if (f.endsWith('.woff2')) cpSync(join(src, 'fonts', f), join(dst, 'fonts', f));
}
console.log('KaTeX vendored to', dst);
