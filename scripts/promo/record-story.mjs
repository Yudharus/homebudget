// Video promo Kas Serumah format Instagram Story (1080×1920, 9:16) dari tampilan mobile aplikasi.
//   PROMO_AUTH=<file sesi dari login.mjs> node scripts/promo/record-story.mjs
// Hanya membuka halaman & sheet lalu menutupnya: TIDAK menyimpan data apa pun.
// Fitur berlabel "Segera" disembunyikan. Teks berada di zona aman Instagram
// (±14% atas dan ±20% bawah layar tertutup UI Instagram).
import { chromium } from 'playwright'
import ffmpegPath from 'ffmpeg-static'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const base = process.env.PROMO_BASE ?? 'http://localhost:3000'
const auth = process.env.PROMO_AUTH
if (!auth) throw new Error('Set PROMO_AUTH ke file sesi dari login.mjs')
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const outDir = join(root, 'docs', 'video')
const tmpDir = join(outDir, '.rec-story')
const outFile = join(outDir, process.env.PROMO_OUT ?? 'kas-serumah-story.mp4')

const VIEW = { width: 405, height: 720 }          // lebar HP; 9:16
const VIDEO = { width: 1080, height: 1920 }       // Instagram Story

const injected = () => {
  const css = `
    [title="Fitur ini dibangun di fase berikutnya"]{display:none!important}
    nav .space-y-0\\.5:not(:has(a)){display:none!important}
    li:has(> div[aria-disabled]){display:none!important}
    section.space-y-2:has(> ul):not(:has(a)){display:none!important}
    nextjs-portal{display:none!important}
    #promo-cursor{position:fixed;z-index:2147483646;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;
      background:rgba(255,255,255,.55);box-shadow:0 0 0 5px rgba(141,191,158,.35);pointer-events:none;opacity:0;
      transition:transform .12s ease,opacity .2s;left:-40px;top:-40px}
    #promo-cursor.on{opacity:1} #promo-cursor.down{transform:scale(.7);background:rgba(255,255,255,.85)}
    #promo-cap{pointer-events:none;position:fixed;z-index:2147483645;left:14px;right:14px;bottom:150px;transform:translateY(12px);opacity:0;
      display:flex;gap:12px;align-items:center;padding:12px 16px 12px 12px;border-radius:16px;
      background:rgba(8,12,10,.86);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
      border:1px solid rgba(255,255,255,.12);box-shadow:0 14px 36px rgba(0,0,0,.45);color:#fff;
      font-family:var(--font-sans),system-ui,sans-serif;transition:opacity .35s cubic-bezier(.2,.8,.2,1),transform .35s cubic-bezier(.2,.8,.2,1)}
    #promo-cap.on{opacity:1;transform:none}
    #promo-cap .bar{width:5px;align-self:stretch;border-radius:4px;background:#8DBF9E;flex:none}
    #promo-cap .t{font-size:17px;line-height:1.25;font-weight:700;letter-spacing:-.01em}
    #promo-cap .s{font-size:12.5px;line-height:1.4;color:#C9D2CC;margin-top:3px}
    #promo-full{pointer-events:none;position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:0 28px;
      background:radial-gradient(30rem 22rem at 10% 12%,rgba(143,180,216,.18),transparent 70%),radial-gradient(26rem 20rem at 95% 30%,rgba(185,162,224,.16),transparent 70%),
      radial-gradient(30rem 24rem at 60% 105%,rgba(141,191,158,.22),transparent 70%),#070908;
      color:#E7ECE9;font-family:var(--font-sans),system-ui,sans-serif;transition:opacity .6s ease;text-align:center}
    #promo-full.out{opacity:0}
    #promo-full .logo{display:grid;grid-template-columns:1fr 1fr;gap:3px;width:68px;height:68px;border-radius:18px;overflow:hidden}
    #promo-full h1{margin:0;font-size:48px;line-height:1;font-weight:800;letter-spacing:-.035em}
    #promo-full p{margin:0;font-size:16px;color:#A9B4AE;line-height:1.45}
    #promo-full .pts{display:flex;flex-direction:column;gap:8px;margin-top:6px;width:100%}
    #promo-full .pts span{font-size:14px;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}
    #promo-full .stripe{display:flex;width:220px;height:5px;border-radius:5px;overflow:hidden;margin-top:4px}
    #promo-full .stripe i{flex:1}
    #promo-full > *{animation:promoIn .7s cubic-bezier(.2,.8,.2,1) both}
    #promo-full > *:nth-child(2){animation-delay:.12s} #promo-full > *:nth-child(3){animation-delay:.24s}
    #promo-full > *:nth-child(4){animation-delay:.36s} #promo-full > *:nth-child(5){animation-delay:.48s}
    @keyframes promoIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}`
  const ensure = () => {
    if (!document.body) return
    if (!document.getElementById('promo-style')) {
      const s = document.createElement('style'); s.id = 'promo-style'; s.textContent = css; document.head.appendChild(s)
    }
    if (!document.getElementById('promo-cursor')) {
      const c = document.createElement('div'); c.id = 'promo-cursor'; document.body.appendChild(c)
      addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; c.classList.add('on') }, true)
      addEventListener('mousedown', () => c.classList.add('down'), true)
      addEventListener('mouseup', () => { c.classList.remove('down'); setTimeout(() => c.classList.remove('on'), 500) }, true)
    }
  }
  document.addEventListener('DOMContentLoaded', ensure)
  setInterval(ensure, 300)
}

const stripe = ['#8DBF9E', '#8FB4D8', '#B9A2E0', '#E89AB8', '#F2B48C', '#E6B566', '#BFD27A', '#6CC4B8']
const stripeHtml = `<div class="stripe">${stripe.map((c) => `<i style="background:${c}"></i>`).join('')}</div>`
const logo = '<div class="logo"><i style="background:#8DBF9E"></i><i style="background:#8FB4D8"></i><i style="background:#F2B48C"></i><i style="background:#B9A2E0"></i></div>'

// ---------- helper ----------
const wait = (p, ms) => p.waitForTimeout(ms)
const step = (name) => console.log(`[story] ${name}`)
async function ev(page, fn, arg) {
  for (let i = 0; ; i++) {
    try { return await page.evaluate(fn, arg) } catch (e) {
      if (i >= 10 || !/context was destroyed|navigat/i.test(String(e))) throw e
      await page.waitForLoadState('domcontentloaded').catch(() => {}); await wait(page, 300)
    }
  }
}
async function cap(page, title, sub = '', color = '#8DBF9E') {
  await ev(page, ({ title, sub, color }) => {
    let el = document.getElementById('promo-cap')
    if (!el) { el = document.createElement('div'); el.id = 'promo-cap'; document.body.appendChild(el) }
    el.classList.remove('on')
    el.innerHTML = '<span class="bar"></span><div><div class="t"></div><div class="s"></div></div>'
    el.querySelector('.bar').style.background = color
    el.querySelector('.t').textContent = title
    el.querySelector('.s').textContent = sub
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')))
  }, { title, sub, color })
}
const capOff = (page) => ev(page, () => document.getElementById('promo-cap')?.classList.remove('on'))
const full = (page, html) => ev(page, (html) => {
  document.getElementById('promo-full')?.remove()
  const el = document.createElement('div'); el.id = 'promo-full'; el.innerHTML = html; document.body.appendChild(el)
}, html)
async function fullOff(page) {
  await ev(page, () => { const el = document.getElementById('promo-full'); el?.classList.add('out'); setTimeout(() => el?.remove(), 700) })
  await wait(page, 700)
}
async function tap(page, locator) {
  const l = locator.first()
  await l.scrollIntoViewIfNeeded()
  const b = await l.boundingBox()
  if (!b) throw new Error('Elemen tidak terlihat: ' + l)
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 18 })
  await wait(page, 140)
  await page.mouse.down(); await wait(page, 90); await page.mouse.up()
}
async function smoothScrollTo(page, y, ms = 1200) {
  await ev(page, async ({ y, ms }) => {
    const start = scrollY, d = y - start, t0 = performance.now()
    await new Promise((res) => {
      const f = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); scrollTo(0, start + d * e); k < 1 ? requestAnimationFrame(f) : res() }
      requestAnimationFrame(f)
    })
  }, { y, ms })
}
async function scrollToEl(page, selector, offset = 80, ms = 1200) {
  const y = await ev(page, ({ selector, offset }) => {
    const el = document.querySelector(selector); return el ? el.getBoundingClientRect().top + scrollY - offset : null
  }, { selector, offset })
  if (y !== null) await smoothScrollTo(page, y, ms)
}
async function swipeCarousel(page, selector, ms = 1800) {
  await ev(page, async ({ selector, ms }) => {
    const el = document.querySelector(selector); if (!el) return
    el.style.scrollSnapType = 'none'
    const go = (to, dur) => new Promise((res) => {
      const s = el.scrollLeft, d = to - s, t0 = performance.now()
      const f = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.scrollLeft = s + d * e; k < 1 ? requestAnimationFrame(f) : res() }
      requestAnimationFrame(f)
    })
    await go(el.scrollWidth - el.clientWidth, ms); await new Promise((r) => setTimeout(r, 500)); await go(0, ms * 0.6)
    el.style.scrollSnapType = ''
  }, { selector, ms })
}
async function ready(page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]') && document.querySelector('main h1, main section'), null, { timeout: 30000 })
  await wait(page, 450)
}
/** Navigasi lewat bottom nav / tautan yang terlihat. */
async function go(page, hid, path, from = 'nav') {
  await capOff(page)
  const sel = from === 'more' ? `main a[href="/h/${hid}${path}"]` : `nav a[href="/h/${hid}${path}"]`
  await tap(page, page.locator(sel).filter({ visible: true }))
  await page.waitForURL(new RegExp(`/h/${hid}${path.replace(/\//g, '\\/')}$`))
  await ready(page)
}

// ---------- rekam ----------
// Chrome headless merekam dalam piksel CSS; paksa skala render agar frame berukuran penuh (bukan pojok kecil).
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [`--force-device-scale-factor=${(VIDEO.width / VIEW.width).toFixed(7)}`] })

const warm = await browser.newContext({ storageState: auth, viewport: VIEW, deviceScaleFactor: 1 })
const wp = await warm.newPage()
await wp.goto(`${base}/`); await wp.waitForURL(/\/h\/[0-9a-f-]{36}/)
const hid = wp.url().match(/\/h\/([0-9a-f-]{36})/)[1]
for (const p of ['', '/accounts', '/history', '/budgets', '/categories', '/settings', '/add', '/more']) {
  await wp.goto(`${base}/h/${hid}${p}`); await wp.waitForLoadState('networkidle')
}
await warm.close()

rmSync(tmpDir, { recursive: true, force: true }); mkdirSync(tmpDir, { recursive: true })
const ctx = await browser.newContext({
  storageState: auth, viewport: VIEW, isMobile: false, hasTouch: false,
  recordVideo: { dir: tmpDir, size: VIDEO }, colorScheme: 'dark',
})
await ctx.addCookies([{ name: 'hb-theme', value: 'dark', url: base }])
await ctx.addInitScript(injected)
const page = await ctx.newPage()
const t0 = Date.now()
await page.goto(`${base}/h/${hid}`); await ready(page)

step('Intro')
await full(page, `${logo}<h1>Kas Serumah</h1><p>Kas bersama satu rumah. Catat, alokasikan, dan pantau keuangan keluarga di satu tempat.</p>${stripeHtml}`)
const introAt = (Date.now() - t0) / 1000
await wait(page, 3400)
await fullOff(page)

step('Home')
await cap(page, 'Semua keuangan keluarga dalam satu layar', 'Total saldo, pemasukan, pengeluaran, dan alokasi periode ini.')
await wait(page, 3200)
await scrollToEl(page, 'section:has(.recharts-wrapper)', 70)
await cap(page, 'Arus kas per periode', 'Pemasukan vs pengeluaran tiap bulan, lengkap dengan selisihnya.', '#8FB4D8')
await wait(page, 3000)
await scrollToEl(page, 'ul.snap-x', 110)
await cap(page, 'Rekening tampil sebagai kartu', 'Warna khas tiap bank & e-wallet. Geser untuk melihat semuanya.', '#B9A2E0')
await swipeCarousel(page, 'ul.snap-x')
await wait(page, 600)
await capOff(page)
await smoothScrollTo(page, 0, 600)

step('Accounts')
await go(page, hid, '/accounts')
await cap(page, 'Saldo dihitung otomatis', 'Setiap mutasi tercatat di ledger, total saldo selalu akurat.', '#B9A2E0')
await wait(page, 2400)
await tap(page, page.getByRole('button', { name: 'Rekening' }))
await wait(page, 900)
await tap(page, page.locator('#acc-inst'))
await wait(page, 700)
await tap(page, page.locator('input[type="search"]').filter({ visible: true }))
await page.keyboard.type('may', { delay: 140 })
await cap(page, '37 bank & e-wallet siap dipilih', 'Tidak ada di daftar? Tambah institusi sendiri dengan warna kartunya.', '#E6B566')
await wait(page, 3000)
await page.keyboard.press('Escape'); await wait(page, 500)
await page.keyboard.press('Escape'); await wait(page, 800)

step('Account detail')
await tap(page, page.locator('a[aria-label^="BCA Suami"]'))
await page.waitForURL(/\/accounts\/[0-9a-f-]{36}/); await ready(page)
await cap(page, 'Mutasi & rekonsiliasi per rekening', 'Cocokkan dengan m-banking; selisih dicatat sebagai penyesuaian.', '#8FB4D8')
await wait(page, 2000)
await scrollToEl(page, 'main section:has(ul)', 70, 1400)
await wait(page, 1800)
await smoothScrollTo(page, 0, 500)

step('Add transaction')
await tap(page, page.locator(`a[href="/h/${hid}/add"][aria-label="Tambah transaksi"]`).filter({ visible: true }))
await page.locator('#amount').waitFor(); await wait(page, 600)
await cap(page, 'Catat transaksi dalam hitungan detik', 'Spent, Income, atau Transfer. Nominal, rekening, kategori, selesai.', '#F0937F')
await page.keyboard.type('85000', { delay: 120 })
await wait(page, 500)
await tap(page, page.locator('#categoryId'))
await wait(page, 700)
await tap(page, page.locator('input[type="search"]').filter({ visible: true }))
await page.keyboard.type('makan', { delay: 130 })
await wait(page, 1800)
await page.keyboard.press('Escape'); await wait(page, 600)
await tap(page, page.getByRole('tab', { name: 'Income' })); await wait(page, 1000)
await tap(page, page.getByRole('tab', { name: 'Transfer' })); await wait(page, 1200)
await capOff(page); await page.keyboard.press('Escape'); await wait(page, 900)

step('History')
await go(page, hid, '/history')
await cap(page, 'Riwayat lengkap dengan filter', 'Per periode, rekening, kategori, atau jenis transaksi.', '#8FB4D8')
await wait(page, 1800)
await tap(page, page.getByText('Tampilkan yang dibatalkan'))
await wait(page, 300)
await tap(page, page.getByRole('button', { name: 'Terapkan' }))
await page.waitForURL(/voided=on/); await ready(page)
await scrollToEl(page, 'main section[aria-label] ul', 110, 1300)
await cap(page, 'Dibatalkan, bukan dihapus', 'Setiap pembatalan wajib beralasan, jejak keuangan tetap utuh.', '#E89AB8')
await wait(page, 2800)
await smoothScrollTo(page, 0, 500)

step('More')
await go(page, hid, '/more')
await cap(page, 'Semua fitur dalam satu menu', 'Anggaran, kategori, dan pengaturan selalu dekat.', '#F2B48C')
await wait(page, 2000)

step('Budgets')
await go(page, hid, '/budgets', 'more')
await cap(page, 'Alokasi anggaran otomatis', 'Persentase, nominal tetap, atau sisa dana, dibagi begitu gaji masuk.', '#E6B566')
await wait(page, 2800)
await scrollToEl(page, 'section:has(.recharts-wrapper)', 70)
await cap(page, 'Anggaran vs realisasi', 'Merah saat lewat batas, amber saat hampir habis.', '#F47F6C')
await wait(page, 3000)
await scrollToEl(page, 'main section:has(ul.divide-y)', 70, 1400)
await cap(page, 'Pantau tiap kategori', 'Progress berwarna sesuai kategorinya.', '#B9A2E0')
await wait(page, 2400)
await smoothScrollTo(page, 0, 500)

step('Categories')
await go(page, hid, '/more')
await go(page, hid, '/categories', 'more')
await cap(page, 'Kategori dengan ikon & warna', 'Susun induk dan subkategori sesuai kebiasaan keluarga.', '#F2B48C')
await wait(page, 2000)
await tap(page, page.locator('button[aria-label="Kelola Makanan"]'))
await wait(page, 2400)
await page.keyboard.press('Escape'); await wait(page, 700)

step('Settings + light')
await go(page, hid, '/more')
await go(page, hid, '/settings', 'more')
await scrollToEl(page, '[role="radiogroup"]', 220, 900)
await cap(page, 'Mode gelap & terang', 'Tampilan kaca yang lembut, pilihan tersimpan otomatis.', '#E6B566')
await wait(page, 1200)
await tap(page, page.getByRole('radio', { name: 'Terang' }))
await wait(page, 1600)
await go(page, hid, '')
await cap(page, 'Nyaman siang maupun malam', 'Semua warna tetap kontras dan mudah dibaca.', '#8DBF9E')
await wait(page, 2800)
await capOff(page)

step('Outro')
await full(page, `${logo}<h1>Kas Serumah</h1><p>Kas bersama satu rumah.<br>Tertata, transparan, aman.</p>
  <div class="pts"><span>Data tiap keluarga terisolasi</span><span>Saldo dari ledger, tidak bisa diakali</span><span>Bisa dipasang di HP seperti aplikasi</span></div>${stripeHtml}`)
await wait(page, 5000)
const seconds = (Date.now() - t0) / 1000 - introAt

await page.close(); await ctx.close(); await browser.close()

const webm = join(tmpDir, readdirSync(tmpDir).find((f) => f.endsWith('.webm')))
execFileSync(ffmpegPath, ['-y', '-ss', Math.max(0, introAt - 0.15).toFixed(2), '-i', webm, '-vf', 'fps=30,format=yuv420p',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-movflags', '+faststart', '-an', outFile], { stdio: 'ignore' })
rmSync(tmpDir, { recursive: true, force: true })
console.log(`Selesai: ${outFile} (±${seconds.toFixed(0)} detik)`)
