// Checklist trên điện thoại thật (NF-06, Bảng D.1): chạy trong tab Chrome của điện thoại qua gỡ lỗi
// không dây (adb forward tcp:9240 localabstract:chrome_devtools_remote rồi Runtime.evaluate), hoặc dán
// vào Console. Cuộn qua cả trang rồi đếm: phần tử tràn ngang, chữ bị cắt ngoài ý muốn (bỏ qua dấu "…"
// và line-clamp), nút nhỏ hơn 44 × 44 mà chạm cách tâm 21 px không trúng, liên kết nhỏ hơn 24 × 24,
// chữ dưới 12 px, và trang có sập vào màn "Đã có lỗi xảy ra" không. Xem docs/DO-LUONG.md mục 3.
;(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
  // Cuộn qua cả trang để khối hiện dần và ảnh lười tải xong, rồi về đầu trang.
  for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
    scrollTo(0, y)
    await sleep(120)
  }
  scrollTo(0, 0)
  await sleep(600)

  const de = document.documentElement
  const cw = de.clientWidth
  const sw = Math.max(de.scrollWidth, document.body.scrollWidth)
  const inScroller = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX !== 'visible') return true
    }
    return false
  }
  const visible = (el, r) => {
    if (r.width < 2 || r.height < 2) return false
    if (el.closest('[aria-hidden="true"], [hidden], [inert]')) return false
    const cs = getComputedStyle(el)
    return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0
  }
  const label = (el) =>
    (el.getAttribute('aria-label') || el.innerText || el.value || el.placeholder || el.tagName)
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 40)

  // 1. Tràn ngang
  const overflow = []
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect()
    if (!visible(el, r)) continue
    if (r.right <= cw + 1 && r.left >= -1) continue
    if (inScroller(el)) continue
    overflow.push({
      tag: el.tagName.toLowerCase(),
      text: label(el),
      left: Math.round(r.left),
      right: Math.round(r.right),
    })
  }

  // 2. Chữ bị cắt: phần tử có chữ trực tiếp, nội dung dài hơn khung mà khung ẩn phần thừa
  const clipped = []
  let truncatedOnPurpose = 0
  for (const el of document.body.querySelectorAll('*')) {
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    if (!hasText) continue
    const r = el.getBoundingClientRect()
    if (!visible(el, r) || el.closest('.sr-only')) continue
    const cs = getComputedStyle(el)
    const hidX = ['hidden', 'clip'].includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1
    const hidY = ['hidden', 'clip'].includes(cs.overflowY) && el.scrollHeight > el.clientHeight + 1
    if (!hidX && !hidY) continue
    const onPurpose =
      cs.textOverflow === 'ellipsis' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none')
    if (onPurpose) {
      truncatedOnPurpose++
      continue
    }
    clipped.push({
      tag: el.tagName.toLowerCase(),
      text: label(el),
      sw: el.scrollWidth,
      cw: el.clientWidth,
      sh: el.scrollHeight,
      ch: el.clientHeight,
    })
  }

  // 3. Vùng chạm: báo cáo Bảng D.1 ghi tối thiểu 44 × 44 trên màn hình dưới 768; WCAG 2.5.8 tối thiểu 24 × 24.
  //    Liên kết nằm giữa câu chữ được miễn (ngoại lệ "inline" của WCAG).
  const targets = document.querySelectorAll(
    'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=checkbox], [role=radio], summary',
  )
  const small44 = []
  const small24 = []
  let total = 0
  let hitOk = 0
  for (const el of targets) {
    if (el.closest('.sr-only')) continue
    const r = el.getBoundingClientRect()
    if (!visible(el, r)) continue
    const cs = getComputedStyle(el)
    if (el.tagName === 'A' && cs.display === 'inline') {
      const parentText = (el.parentElement?.innerText || '').trim().length
      if (parentText > (el.innerText || '').trim().length + 10) continue
    }
    // input checkbox/radio ẩn sau label: đo label bao quanh
    let box = r
    if (el.matches('input[type=checkbox], input[type=radio]') && el.closest('label'))
      box = el.closest('label').getBoundingClientRect()
    total++
    const w = Math.round(box.width)
    const h = Math.round(box.height)
    // Phạm vi D.1: nút, ô nhập, chip lọc, phân trang (kể cả liên kết trình bày như nút).
    const cls = String(el.className || '')
    const ctl = el.tagName !== 'A' || /\b(btn|chip|pg)\b/.test(cls) || el.closest('.pg')
    const item = { kind: ctl ? 'ctl' : 'link', text: label(el), w, h, cls: cls.slice(0, 60) }
    if (ctl && (w < 44 || h < 44)) {
      // Khung nhìn thấy nhỏ: thử chạm ở bốn điểm cách tâm 21px. Lớp vùng chạm vô hình (::after) hoặc
      // khung cha nhận chạm hộ thì vẫn tính là đạt.
      if (el.className && String(el.className).includes('tsqd')) continue // nút công cụ dev, không có ở bản build
      el.scrollIntoView({ block: 'center', inline: 'center' })
      const b = el.getBoundingClientRect()
      const cx = b.left + b.width / 2
      const cy = b.top + b.height / 2
      const pts = [
        [cx - 21, cy],
        [cx + 21, cy],
        [cx, cy - 21],
        [cx, cy + 21],
      ]
      const ok = pts.every(([x, y]) => {
        const hit = document.elementFromPoint(x, y)
        return (
          hit &&
          (hit === el ||
            el.contains(hit) ||
            (el.tagName === 'INPUT' && hit === el.closest('label, form')?.querySelector('input')))
        )
      })
      item.hit = ok ? 'đạt nhờ vùng chạm' : 'thiếu'
      if (!ok) small44.push(item)
      else hitOk++
    } else if (!ctl && (w < 24 || h < 24)) small24.push(item)
  }

  // Cỡ chữ nhỏ hơn 12 px
  const tinyFonts = new Map()
  for (const el of document.body.querySelectorAll('*')) {
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    if (!hasText) continue
    const r = el.getBoundingClientRect()
    if (!visible(el, r) || el.closest('.sr-only')) continue
    const fs = parseFloat(getComputedStyle(el).fontSize)
    if (fs < 12) tinyFonts.set(label(el), fs)
  }

  scrollTo(0, 0)
  await sleep(400)
  return {
    path: location.pathname + location.search,
    errorPage: document.body.innerText.includes('Đã có lỗi xảy ra'),
    cw,
    sw,
    height: de.scrollHeight,
    overflow: overflow.slice(0, 5),
    nOverflow: overflow.length,
    clipped: clipped.slice(0, 6),
    nClipped: clipped.length,
    truncatedOnPurpose,
    targets: total,
    hitOk,
    small24: small24.slice(0, 8),
    nSmall24: small24.length,
    small44: small44.slice(0, 25),
    nSmall44: small44.length,
    tinyFonts: [...tinyFonts].slice(0, 6),
    nTinyFonts: tinyFonts.size,
  }
})()
