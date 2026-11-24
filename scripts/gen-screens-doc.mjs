#!/usr/bin/env node
/**
 * Sinh docs/SCREENS.md từ src/app/screens.ts để tài liệu luôn khớp với code.
 *   npm run docs:screens
 * Cần Node chạy được file .ts trực tiếp (Node ≥ 23.6; Node 22 thêm --experimental-strip-types).
 */
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { SCREENS } = await import(pathToFileURL(join(root, 'src/app/screens.ts')).href)

const AREAS = {
  shop: 'Mua sắm (công khai)',
  account: 'Tài khoản người mua — `buyer`',
  sales: 'Bán hàng — `sales_staff`',
  category: 'Quản lý ngành hàng — `category_manager`',
  cs: 'Chăm sóc khách hàng — `cs_agent`',
  admin: 'Quản trị hệ thống — `admin`',
}

const cell = (s) => String(s).replaceAll('|', '\\|').replaceAll('\n', ' ')
const rows = Object.values(SCREENS).sort((a, b) => a.code.localeCompare(b.code))

let md = `# Bản đồ màn hình

> Sinh tự động từ [\`src/app/screens.ts\`](../src/app/screens.ts) bằng \`npm run docs:screens\` — sửa file đó rồi chạy lại, đừng sửa tay.

Nguồn: báo cáo Bảng 5.52 "Danh sách màn hình" (mục 5.3.8), endpoint Bảng 5.51 và Phụ lục C, sitemap sáu khu (mục 5.3.2).
Giai đoạn 1 gồm ${rows.filter((s) => s.phase === 1).length} màn; Giai đoạn 2 gồm ${rows
  .filter((s) => s.phase === 2)
  .map((s) => s.code)
  .join(', ')}.
Chỗ board thiết kế còn lệch báo cáo: xem [DESIGN-SYNC.md](DESIGN-SYNC.md).

Xem từng màn thiết kế: \`npm run design:extract\` rồi mở \`docs/design/screens/index.html\`.

`

for (const [area, label] of Object.entries(AREAS)) {
  const list = rows.filter((s) => s.area === area)
  if (!list.length) continue
  md += `## ${label}\n\n| Mã | Màn hình | Route | GĐ | Use case (yêu cầu) | Endpoint | Trạng thái cần làm |\n|---|---|---|---|---|---|---|\n`
  for (const s of list) {
    const paths = [s.path, ...(s.altPaths ?? [])].map((p) => `\`${p}\``).join('<br>')
    md += `| ${s.code} | ${cell(s.title)} | ${paths} | ${s.phase} | ${cell(s.useCases.join(', '))} (${cell(s.requirements.join(', '))}) | ${s.endpoints.map((e) => `\`${cell(e)}\``).join('<br>')} | ${cell(s.states.join(' · '))} |\n`
  }
  md += '\n'
}

writeFileSync(join(root, 'docs/SCREENS.md'), md)
console.log(`Đã sinh docs/SCREENS.md (${rows.length} màn)`)
