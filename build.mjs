// Copies the web app from ../wird into www and adds the native bridge.
import { cpSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
rmSync('www', { recursive: true, force: true });
cpSync('../wird', 'www', { recursive: true, filter: f => !/(README\.md|sw\.js|manifest\.webmanifest)$/.test(f) });
await build({ entryPoints: ['native.js'], bundle: true, format: 'iife', outfile: 'www/vendor/native.js' });
const a = '<script type="module" src="js/app.js">', h = readFileSync('www/index.html', 'utf8');
if (!h.includes(a)) throw Error('index.html changed');
writeFileSync('www/index.html', h.replace(/<link rel="manifest"[^>]*>\n/, '').replace(a, '<script src="vendor/native.js"></script>\n' + a));
cpSync('update.html', 'www/update.html'); // shown when an Android phone's web view is too old
