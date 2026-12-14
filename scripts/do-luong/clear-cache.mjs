// Xóa bộ đệm HTTP của trình duyệt đang mở cổng DevTools PORT (giữ localStorage, cookie).
const PORT = process.env.PORT ?? '9335'
const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
const page = targets.find((t) => t.type === 'page')
if (!page) throw new Error(`Không thấy tab nào ở cổng ${PORT}`)
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})
let id = 0
const send = (method) =>
  new Promise((resolve) => {
    const i = ++id
    ws.addEventListener('message', function on(m) {
      if (JSON.parse(m.data).id === i) {
        ws.removeEventListener('message', on)
        resolve()
      }
    })
    ws.send(JSON.stringify({ id: i, method }))
  })
await send('Network.enable')
await send('Network.clearBrowserCache')
ws.close()
