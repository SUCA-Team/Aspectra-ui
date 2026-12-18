// Sinh src/api/schema.gen.ts từ OpenAPI của backend đang chạy.
//
// Địa chỉ backend lấy giống proxy /api của Vite: VITE_API_PROXY_TARGET trong .env.local,
// mặc định http://localhost:8000. Chỉ định thẳng khi cần:
//   npm run gen:api -- http://localhost:8010
import { spawnSync } from 'node:child_process'
import { loadEnv } from 'vite'

const fromEnv = loadEnv('development', process.cwd(), '').VITE_API_PROXY_TARGET
const target = (process.argv[2] || fromEnv || 'http://localhost:8000').replace(/\/+$/, '')
const url = target.endsWith('.json') ? target : `${target}/api/v1/openapi.json`

console.log(`Sinh kiểu từ ${url}`)
const result = spawnSync(
  'npx',
  ['--yes', 'openapi-typescript@7.13.0', url, '-o', 'src/api/schema.gen.ts'],
  { stdio: 'inherit', shell: process.platform === 'win32' },
)
process.exit(result.status ?? 1)
