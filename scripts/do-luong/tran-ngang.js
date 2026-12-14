// Kiểm tràn ngang (NF-06): dán vào Console của DevTools hoặc chạy qua Runtime.evaluate sau khi trang tải
// xong. Trả về chiều rộng màn hình (cw), chiều rộng cuộn (sw) và tối đa 5 phần tử vượt ra ngoài màn hình;
// phần tử nằm trong khung tự cuộn (overflow-x khác visible) không tính. Xem docs/DO-LUONG.md mục 3.
;(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  await sleep(400)
  const de = document.documentElement
  const cw = de.clientWidth
  const sw = Math.max(de.scrollWidth, document.body.scrollWidth)
  const clipped = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX !== 'visible') return true
    }
    return false
  }
  const off = []
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (r.width < 2 || r.height < 2) continue
    if (r.right <= cw + 1 && r.left >= -1) continue
    if (clipped(el)) continue
    const cs = getComputedStyle(el)
    if (cs.visibility === 'hidden' || cs.opacity === '0') continue
    off.push({
      tag: el.tagName.toLowerCase(),
      cls: String(el.className).slice(0, 80),
      left: Math.round(r.left),
      right: Math.round(r.right),
      text: (el.innerText || '').trim().slice(0, 40),
    })
  }
  return {
    path: location.pathname + location.search,
    cw,
    sw,
    overflow: sw > cw + 1,
    off: off.slice(0, 5),
    nOff: off.length,
  }
})()
