import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve('..');
const web = resolve('www');
const files = [
  'index.html',
  'app.js',
  'styles.css',
  'manifest.webmanifest',
  'sw.js',
  'icon.svg',
  'icon-192.png',
  'brand-logo.svg',
  'assets'
];

rmSync(web, { recursive: true, force: true });
mkdirSync(web, { recursive: true });
for (const item of files) {
  cpSync(resolve(root, item), resolve(web, item), { recursive: true });
}
console.log('Copied the existing platform UI and media into mobile/www.');
