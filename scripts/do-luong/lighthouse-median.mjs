// Gom kết quả của lighthouse.sh: mỗi trang và cấu hình lấy lần chạy có điểm Performance trung vị
// (cách Lighthouse khuyên dùng), in bảng markdown.
//   node scripts/do-luong/lighthouse-median.mjs <thư-mục-kết-quả>
import fs from 'node:fs'

const dir = process.argv[2] ?? 'lighthouse-ket-qua'
const groups = {}
for (const f of fs.readdirSync(dir)) {
  const m = f.match(/^(MH-\d+)-(mobile|desktop)-(\d)\.json$/)
  if (!m) continue
  const r = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'))
  const a = r.audits
  const scripts =
    a['network-requests']?.details?.items?.filter((i) => i.resourceType === 'Script') ?? []
  ;(groups[`${m[1]}|${m[2]}`] ??= []).push({
    perf: Math.round(r.categories.performance.score * 100),
    a11y: Math.round(r.categories.accessibility.score * 100),
    bp: Math.round(r.categories['best-practices'].score * 100),
    fcp: a['first-contentful-paint'].numericValue,
    lcp: a['largest-contentful-paint'].numericValue,
    tbt: a['total-blocking-time'].numericValue,
    cls: a['cumulative-layout-shift'].numericValue,
    js: scripts.reduce((s, i) => s + i.transferSize, 0),
    url: r.finalDisplayedUrl,
    error: r.runtimeError?.code,
    version: r.lighthouseVersion,
    ua: r.environment?.hostUserAgent,
    bench: r.environment?.benchmarkIndex,
  })
}
const vi = (x, d) => x.toFixed(d).replace('.', ',')
console.log(
  '| Trang | Cấu hình | Performance (3 lần) | Accessibility | Best Practices | LCP (s) | CLS | TBT (ms) | JS tải về (KB) |',
)
console.log('|---|---|---|---|---|---|---|---|---|')
for (const [key, runs] of Object.entries(groups).sort()) {
  const [page, cfg] = key.split('|')
  const mid = [...runs].sort((a, b) => a.perf - b.perf)[Math.floor(runs.length / 2)]
  const all = runs.map((r) => r.perf).join('/')
  console.log(
    `| ${page} | ${cfg === 'mobile' ? 'Di động' : 'Máy tính'} | **${mid.perf}** (${all}) | ${mid.a11y} | ${mid.bp} | ${vi(mid.lcp / 1000, 2)} | ${vi(mid.cls, 3)} | ${Math.round(mid.tbt)} | ${vi(mid.js / 1024, 1)} |` +
      (mid.error ? ` lỗi ${mid.error}` : ''),
  )
}
const all = Object.values(groups).flat()
const bench = all.map((r) => r.bench).sort((a, b) => a - b)
console.log(
  `\nLighthouse ${all[0].version}; ${all[0].ua}; benchmarkIndex ${Math.round(bench[0])}–${Math.round(bench.at(-1))}; ${all.length} lần chạy`,
)
