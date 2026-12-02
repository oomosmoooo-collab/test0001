// สร้างไฟล์ preview.html ไฟล์เดียว (รวม React + หน้าจอทั้งหมด + Mock API)
// ใช้: node preview/build.mjs  (ต้องติดตั้ง esbuild ก่อน: npm i -D esbuild)
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fe = resolve(here, '../frontend');

const alias = {
  name: 'alias',
  setup(b) {
    b.onResolve({ filter: /^@\/lib\/api$/ }, () => ({ path: resolve(here, 'mock-api.ts') }));
    b.onResolve({ filter: /^@\/components\// }, (a) => ({ path: resolve(fe, a.path.slice(2) + '.tsx') }));
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: resolve(here, 'next-link.tsx') }));
  },
};

const out = await build({
  entryPoints: [resolve(here, 'entry.tsx')],
  bundle: true,
  minify: true,
  write: false,
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  nodePaths: [resolve(fe, 'node_modules')],
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_API_URL': '"mock"',
  },
  plugins: [alias],
});

const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync(resolve(fe, 'app/globals.css'), 'utf8');
const html = `<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CRM กระตุ้นการซื้อซ้ำ (ทดลอง)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@400;600;700&display=swap">
<style>
:root{color-scheme:light}
${css}
.preview-bar{background:var(--yellow-soft);border-bottom:1px solid #f2df9a;padding:8px 24px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:14px}
.card table{display:table}
@media (max-width:760px){.card{overflow-x:auto}.topbar{padding:10px 16px}}
</style>
</head>
<body>
<div id="root"><p style="padding:24px;font-family:sans-serif">กำลังโหลด…</p></div>
<script>${js}</script>
</body>
</html>`;
writeFileSync(resolve(here, 'preview.html'), html);
console.log('preview.html', (html.length / 1024).toFixed(0), 'KB');
