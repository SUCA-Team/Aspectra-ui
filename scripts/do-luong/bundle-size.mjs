// Kích thước gói sau `npm run build`: các tệp tải lần đầu (theo dist/index.html) và chunk của từng
// trang, trước và sau nén gzip mức 9 (gần với số Vite in ra).
//   node scripts/do-luong/bundle-size.mjs [dist]
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const dist = process.argv[2] ?? 'dist'
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const initial = new Set(
  [...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]),
)
const kb = (n) => (n / 1024).toFixed(2).replace('.', ',')
const rows = fs
  .readdirSync(path.join(dist, 'assets'))
  .filter((f) => /\.(js|css)$/.test(f))
  .map((f) => {
    const buf = fs.readFileSync(path.join(dist, 'assets', f))
    return {
      f,
      raw: buf.length,
      gz: zlib.gzipSync(buf, { level: 9 }).length,
      first: initial.has(`assets/${f}`),
    }
  })
  .sort((a, b) => Number(b.first) - Number(a.first) || b.gz - a.gz)
console.log('| Tệp | Tải lần đầu | KB | KB gzip |')
console.log('|---|---|---|---|')
for (const r of rows)
  console.log(`| ${r.f} | ${r.first ? 'có' : ''} | ${kb(r.raw)} | ${kb(r.gz)} |`)
const first = rows.filter((r) => r.first && r.f.endsWith('.js'))
console.log(
  `\nJavaScript tải lần đầu (chưa tính chunk của trang): ${kb(first.reduce((s, r) => s + r.gz, 0))} KB gzip`,
)
