#!/usr/bin/env node
/**
 * Tách board thiết kế (một file HTML đóng gói nhiều màn) thành từng màn riêng để dễ đối chiếu.
 *
 *   npm run design:extract                  # đọc docs/design/aspectra-ui-board.html
 *   npm run design:extract -- <đường-dẫn>   # đọc file board khác (khi designer gửi bản mới)
 *
 * Kết quả ở docs/design/screens/ (không commit, sinh lại được):
 *   MH-xx-....html          mở thẳng bằng trình duyệt, tương tác được như board gốc
 *   source/MH-xx-....html   mã nguồn đọc được: CSS, markup, dữ liệu mẫu và các trạng thái màn hình
 *   index.html              mục lục
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const boardPath = resolve(process.argv[2] ?? join(root, 'docs/design/aspectra-ui-board.html'))
const outDir = join(root, 'docs/design/screens')

function readBlock(html, type) {
  const re = new RegExp(`<script type="${type.replace('/', '\\/')}">([\\s\\S]*?)</script>`)
  return html.match(re)?.[1] ?? null
}

/** Giải một file bundle: trả về { template, assets: Map<uuid, {mime, text}> }. */
function unbundle(html) {
  const manifest = readBlock(html, '__bundler/manifest')
  const template = readBlock(html, '__bundler/template')
  if (!manifest || !template) return null
  const assets = new Map()
  for (const [uuid, entry] of Object.entries(JSON.parse(manifest))) {
    let buf = Buffer.from(entry.data, 'base64')
    if (entry.compressed) buf = gunzipSync(buf)
    assets.set(uuid, { mime: entry.mime, text: buf.toString('utf8') })
  }
  return { template: JSON.parse(template), assets }
}

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const board = unbundle(readFileSync(boardPath, 'utf8'))
if (!board) {
  console.error(`Không đọc được bundle trong ${boardPath}`)
  process.exit(1)
}

// Mỗi màn là một <iframe src="about:blank#<uuid>"> kèm <h2>Tiêu đề</h2> trong template của board.
const screens = [
  ...board.template.matchAll(/<h2>(.*?)<\/h2><iframe src="about:blank#([0-9a-f-]+)"/g),
].map(([, title, uuid]) => ({ title, uuid }))

rmSync(outDir, { recursive: true, force: true })
mkdirSync(join(outDir, 'source'), { recursive: true })

const rows = []
for (const { title, uuid } of screens) {
  const asset = board.assets.get(uuid)
  if (!asset) continue
  const code = title.match(/MH-\d+/)?.[0] ?? 'MH'
  const rest = title.replace(/^MH-\d+\s*·\s*/, '')
  const file = `${code}-${slugify(rest)}.html`
  writeFileSync(join(outDir, file), asset.text)

  // Bundle con của từng màn chứa mã nguồn thật (CSS + markup + script dữ liệu mẫu).
  const inner = unbundle(asset.text)
  if (inner) writeFileSync(join(outDir, 'source', file), inner.template)
  rows.push({ code, title, file })
}

writeFileSync(
  join(outDir, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>Aspectra — màn hình thiết kế</title>
<style>body{font:15px/1.6 system-ui,sans-serif;max-width:860px;margin:40px auto;padding:0 16px;color:#0B2A6F}
a{color:#1D4ED8}td{padding:4px 12px 4px 0}small{color:#5B6785}</style>
<h1>Màn hình thiết kế</h1><p><small>Sinh từ ${boardPath.replace(root, '.')} lúc ${new Date().toLocaleString('vi-VN')}</small></p>
<table>${rows
    .map(
      (r) =>
        `<tr><td>${r.code}</td><td><a href="${r.file}">${r.title}</a></td><td><a href="source/${r.file}">mã nguồn</a></td></tr>`,
    )
    .join('')}</table>`,
)

console.log(`Đã tách ${rows.length} màn vào ${outDir.replace(root, '.')}`)
for (const r of rows) console.log(`  ${r.file}`)
