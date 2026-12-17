// Membuka Chrome di halaman login. Pengguna login sendiri; sesi disimpan ke PROMO_AUTH
// (di luar repo) agar record.mjs bisa merekam halaman yang butuh login.
import { chromium } from 'playwright'

const base = process.env.PROMO_BASE ?? 'http://localhost:3000'
const out = process.env.PROMO_AUTH
if (!out) throw new Error('Set PROMO_AUTH ke path file sesi (di luar repo).')

const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--window-size=1280,860'] })
const ctx = await browser.newContext({ viewport: { width: 1260, height: 760 } })
const page = await ctx.newPage()
await page.goto(`${base}/login`)
console.log('Silakan login di jendela Chrome yang terbuka…')
await page.waitForURL(/\/h\/[0-9a-f-]{36}/, { timeout: 10 * 60 * 1000 })
await page.waitForLoadState('networkidle')
await ctx.storageState({ path: out })
console.log('Sesi tersimpan. Jendela ditutup.')
await browser.close()
