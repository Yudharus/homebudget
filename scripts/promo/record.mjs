// Merekam video promo Kas Serumah dari aplikasi yang berjalan (data akun demo).
//   PROMO_AUTH=<file sesi dari login.mjs> node scripts/promo/record.mjs
// Hanya membuka halaman & sheet lalu menutupnya: TIDAK menyimpan data apa pun.
// Fitur berlabel "Segera" disembunyikan dari rekaman.
import { chromium } from 'playwright'
import ffmpegPath from 'ffmpeg-static'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, renameSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const base = process.env.PROMO_BASE ?? 'http://localhost:3000'
const auth = process.env.PROMO_AUTH
if (!auth) throw new Error('Set PROMO_AUTH ke file sesi dari login.mjs')
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const outDir = join(root, 'docs', 'video')
const tmpDir = join(outDir, '.rec')
const outFile = join(outDir, process.env.PROMO_OUT ?? 'kas-serumah-promo.mp4')

const VIEW = { width: 1440, height: 810 }
const VIDEO = { width: 1920, height: 1080 }

// ---------- disuntikkan ke setiap halaman ----------
const injected = () => {
  const css = `
    [title="Fitur ini dibangun di fase berikutnya"]{display:none!important}
    nav .space-y-0\\.5:not(:has(a)){display:none!important}
    li:has(> div[aria-disabled]){display:none!important}
    section.space-y-2:has(> ul):not(:has(a)){display:none!important}
    nextjs-portal{display:none!important}
    html{scroll-behavior:auto}
    #promo-cursor{position:fixed;z-index:2147483646;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;
      background:rgba(255,255,255,.9);box-shadow:0 0 0 6px rgba(141,191,158,.35),0 4px 14px rgba(0,0,0,.35);
      pointer-events:none;transition:transform .12s ease,opacity .2s;left:-40px;top:-40px}
    #promo-cursor.down{transform:scale(.7)}
    #promo-cap{pointer-events:none;position:fixed;z-index:2147483645;left:50%;bottom:34px;transform:translate(-50%,16px);opacity:0;
      display:flex;gap:16px;align-items:center;max-width:920px;padding:16px 26px 16px 20px;border-radius:20px;
      background:rgba(8,12,10,.82);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);
      border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 50px rgba(0,0,0,.45);color:#fff;
      font-family:var(--font-sans),system-ui,sans-serif;transition:opacity .35s cubic-bezier(.2,.8,.2,1),transform .35s cubic-bezier(.2,.8,.2,1)}
    #promo-cap.on{opacity:1;transform:translate(-50%,0)}
    #promo-cap .bar{width:6px;align-self:stretch;border-radius:4px;background:#8DBF9E;flex:none}
    #promo-cap .t{font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-.01em}
    #promo-cap .s{font-size:15px;line-height:1.4;color:#C9D2CC;margin-top:3px}
    #promo-full{pointer-events:none;position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;
      background:radial-gradient(60rem 40rem at 15% 10%,rgba(143,180,216,.16),transparent 70%),radial-gradient(50rem 36rem at 90% 20%,rgba(185,162,224,.14),transparent 70%),
      radial-gradient(60rem 40rem at 60% 110%,rgba(141,191,158,.2),transparent 70%),#070908;
      color:#E7ECE9;font-family:var(--font-sans),system-ui,sans-serif;opacity:1;transition:opacity .6s ease;text-align:center}
    #promo-full.out{opacity:0}
    #promo-full .logo{display:grid;grid-template-columns:1fr 1fr;gap:4px;width:84px;height:84px;border-radius:22px;overflow:hidden}
    #promo-full .logo i{display:block}
    #promo-full h1{margin:0;font-size:92px;line-height:1;font-weight:800;letter-spacing:-.035em}
    #promo-full p{margin:0;font-size:26px;color:#A9B4AE;max-width:900px;line-height:1.4}
    #promo-full .pts{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin-top:12px}
    #promo-full .pts span{font-size:18px;padding:10px 18px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)}
    #promo-full .stripe{display:flex;width:420px;height:6px;border-radius:6px;overflow:hidden;margin-top:6px}
    #promo-full .stripe i{flex:1}
    #promo-full > *{animation:promoIn .7s cubic-bezier(.2,.8,.2,1) both}
    #promo-full > *:nth-child(2){animation-delay:.12s} #promo-full > *:nth-child(3){animation-delay:.24s}
    #promo-full > *:nth-child(4){animation-delay:.36s} #promo-full > *:nth-child(5){animation-delay:.48s}
    @keyframes promoIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}`
  const ensure = () => {
    if (!document.body) return
    if (!document.getElementById('promo-style')) {
      const s = document.createElement('style'); s.id = 'promo-style'; s.textContent = css; document.head.appendChild(s)
    }
    if (!document.getElementById('promo-cursor')) {
      const c = document.createElement('div'); c.id = 'promo-cursor'; document.body.appendChild(c)
      addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px' }, true)
      addEventListener('mousedown', () => c.classList.add('down'), true)
      addEventListener('mouseup', () => c.classList.remove('down'), true)
    }
  }
  document.addEventListener('DOMContentLoaded', ensure)
  setInterval(ensure, 300)
}

const stripe = ['#8DBF9E', '#8FB4D8', '#B9A2E0', '#E89AB8', '#F2B48C', '#E6B566', '#BFD27A', '#6CC4B8']
const logo = '<div class="logo"><i style="background:#8DBF9E"></i><i style="background:#8FB4D8"></i><i style="background:#F2B48C"></i><i style="background:#B9A2E0"></i></div>'

// ---------- helper ----------
const wait = (p, ms) => p.waitForTimeout(ms)
const step = (name) => console.log(`[promo] ${name}`)
/** page.evaluate yang tahan navigasi: ulangi saat konteks halaman sedang berganti. */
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
async function full(page, html) {
  await ev(page, (html) => {
    document.getElementById('promo-full')?.remove()
    const el = document.createElement('div'); el.id = 'promo-full'; el.innerHTML = html; document.body.appendChild(el)
  }, html)
}
const fullOff = async (page) => {
  await ev(page, () => { const el = document.getElementById('promo-full'); el?.classList.add('out'); setTimeout(() => el?.remove(), 700) })
  await wait(page, 700)
}
async function moveTo(page, locator) {
  await locator.scrollIntoViewIfNeeded()
  const b = await locator.boundingBox()
  if (!b) return
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 28 })
  await wait(page, 180)
}
async function click(page, locator) {
  await moveTo(page, locator)
  await page.mouse.down(); await wait(page, 90); await page.mouse.up()
}
async function smoothScrollTo(page, y, ms = 1200) {
  await ev(page, async ({ y, ms }) => {
    const start = scrollY, d = y - start, t0 = performance.now()
    await new Promise((res) => {
      const step = (t) => {
        const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3)
        scrollTo(0, start + d * e); k < 1 ? requestAnimationFrame(step) : res()
      }
      requestAnimationFrame(step)
    })
  }, { y, ms })
}
async function scrollToEl(page, selector, offset = 90, ms = 1200) {
  const y = await ev(page, ({ selector, offset }) => {
    const el = document.querySelector(selector); if (!el) return null
    return el.getBoundingClientRect().top + scrollY - offset
  }, { selector, offset })
  if (y !== null) await smoothScrollTo(page, y, ms)
}
/** Tunggu sampai skeleton loading hilang dan data tampil. */
async function ready(page) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]') && document.querySelector('main h1, main section'), null, { timeout: 30000 })
  await wait(page, 450)
}
async function nav(page, hid, path) {
  await capOff(page)
  await click(page, page.locator(`aside nav a[href="/h/${hid}${path}"]`).first())
  await page.waitForURL(new RegExp(`/h/${hid}${path.replace(/\//g, '\\/')}$`))
  await ready(page)
}

// ---------- rekam ----------
// Chrome headless merekam dalam piksel CSS; paksa skala render agar frame berukuran penuh (bukan pojok kecil).
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [`--force-device-scale-factor=${(VIDEO.width / VIEW.width).toFixed(7)}`] })

// 1) Pemanasan: kompilasi semua halaman (dev server) tanpa merekam.
const warm = await browser.newContext({ storageState: auth, viewport: VIEW })
const wp = await warm.newPage()
await wp.goto(`${base}/`)
await wp.waitForURL(/\/h\/[0-9a-f-]{36}/)
const hid = wp.url().match(/\/h\/([0-9a-f-]{36})/)[1]
for (const p of ['', '/accounts', '/history', '/budgets', '/categories', '/settings', '/add', '/more']) {
  await wp.goto(`${base}/h/${hid}${p}`); await wp.waitForLoadState('networkidle')
}
const acc = wp.locator('a[aria-label^="BCA Suami"]').first()
await wp.goto(`${base}/h/${hid}/accounts`)
const accHref = await acc.getAttribute('href')
await wp.goto(`${base}${accHref}`); await wp.waitForLoadState('networkidle')
await warm.close()

// 2) Rekaman.
rmSync(tmpDir, { recursive: true, force: true }); mkdirSync(tmpDir, { recursive: true })
const ctx = await browser.newContext({
  storageState: auth, viewport: VIEW, 
  recordVideo: { dir: tmpDir, size: VIDEO }, colorScheme: 'dark', reducedMotion: 'no-preference',
})
await ctx.addCookies([{ name: 'hb-theme', value: 'dark', url: base }])
await ctx.addInitScript(injected)
const page = await ctx.newPage()
const t0 = Date.now()
await page.goto(`${base}/h/${hid}`); await ready(page)

// Intro
step('Intro')
await full(page, `${logo}<h1>Kas Serumah</h1><p>Kas bersama satu rumah: catat, alokasikan, dan pantau keuangan keluarga di satu tempat.</p><div class="stripe">${stripe.map((c) => `<i style="background:${c}"></i>`).join('')}</div>`)
const introAt = (Date.now() - t0) / 1000
await wait(page, 3600)
await page.mouse.move(980, 420)
await fullOff(page)

// Home
step('Home')
await cap(page, 'Semua keuangan keluarga dalam satu layar', 'Total saldo, pemasukan, pengeluaran, dan alokasi anggaran periode ini.')
await wait(page, 3400)
await scrollToEl(page, 'section:has(.recharts-wrapper)', 80)
await cap(page, 'Arus kas per periode', 'Pemasukan vs pengeluaran 4 bulan terakhir, garis menunjukkan selisihnya.', '#8FB4D8')
await wait(page, 3200)
await scrollToEl(page, 'ul.snap-x', 120)
await cap(page, 'Rekening, anggaran, dan transaksi terbaru', 'Langsung terlihat begitu aplikasi dibuka.', '#B9A2E0')
await wait(page, 3000)
await capOff(page)
await smoothScrollTo(page, 0, 700)

// Accounts
step('Accounts')
await nav(page, hid, '/accounts')
await cap(page, 'Rekening tampil sebagai kartu', 'Warna khas tiap bank & e-wallet, saldo dihitung otomatis dari setiap mutasi.', '#B9A2E0')
await moveTo(page, page.locator('a[aria-label^="BCA Suami"]').first())
await wait(page, 1600)
await moveTo(page, page.locator('a[aria-label^="Mandiri"]').first())
await wait(page, 1400)
await click(page, page.getByRole('button', { name: 'Rekening' }).first())
await wait(page, 900)
await click(page, page.locator('#acc-inst'))
await wait(page, 500)
await page.keyboard.type('may', { delay: 140 })
await cap(page, '37 bank & e-wallet siap dipilih', 'Tidak ada di daftar? Tambah institusi sendiri lengkap dengan warna kartunya.', '#E6B566')
await wait(page, 3200)
await page.keyboard.press('Escape'); await wait(page, 300)
await page.keyboard.press('Escape'); await wait(page, 700)

// Account detail
step('Account detail')
await click(page, page.locator('a[aria-label^="BCA Suami"]').first())
await page.waitForURL(/\/accounts\/[0-9a-f-]{36}/); await ready(page)
await cap(page, 'Mutasi & rekonsiliasi per rekening', 'Cocokkan saldo dengan m-banking; selisih dicatat sebagai penyesuaian.', '#8FB4D8')
await wait(page, 2400)
await smoothScrollTo(page, 420, 1400)
await wait(page, 1400)

// Add transaction
// (sheet; tidak disimpan)
step('Add transaction')
await click(page, page.locator(`aside a[href="/h/${hid}/add"]`).first())
await page.locator('#amount').waitFor(); await wait(page, 500)
await cap(page, 'Catat transaksi dalam hitungan detik', 'Spent, Income, atau Transfer: nominal, rekening, kategori, selesai.', '#F0937F')
await page.keyboard.type('85000', { delay: 120 })
await wait(page, 500)
await click(page, page.locator('#categoryId'))
await wait(page, 400)
await page.keyboard.type('makan', { delay: 130 })
await wait(page, 1800)
await page.keyboard.press('Escape'); await wait(page, 400)
await click(page, page.getByRole('tab', { name: 'Income' })); await wait(page, 1100)
await click(page, page.getByRole('tab', { name: 'Transfer' })); await wait(page, 1300)
await capOff(page); await page.keyboard.press('Escape'); await wait(page, 900)

// History
step('History')
await nav(page, hid, '/history')
await cap(page, 'Riwayat lengkap dengan filter', 'Saring per periode, rekening, kategori, atau jenis transaksi.', '#8FB4D8')
await wait(page, 2200)
await click(page, page.getByText('Tampilkan yang dibatalkan').first()); await wait(page, 300)
await click(page, page.getByRole('button', { name: 'Terapkan' }).first())
await page.waitForURL(/voided=on/); await ready(page)
await cap(page, 'Dibatalkan, bukan dihapus', 'Setiap pembatalan wajib beralasan, jadi jejak keuangan tetap utuh.', '#E89AB8')
await scrollToEl(page, 'section ul', 140, 1300)
await wait(page, 2600)

// Budgets
step('Budgets')
await smoothScrollTo(page, 0, 500)
await nav(page, hid, '/budgets')
await cap(page, 'Alokasi anggaran otomatis', 'Persentase, nominal tetap, atau sisa dana, dibagi begitu gaji masuk.', '#E6B566')
await wait(page, 3000)
await scrollToEl(page, 'section:has(.recharts-wrapper)', 90)
await cap(page, 'Anggaran vs realisasi per kategori', 'Merah saat lewat batas, amber saat hampir habis.', '#F47F6C')
await wait(page, 3000)
await scrollToEl(page, 'aside section:has(.recharts-wrapper)', 90)
await cap(page, 'Porsi alokasi & aturan yang jelas', 'Setiap kategori punya warna sendiri di semua grafik.', '#B9A2E0')
await wait(page, 2800)
await smoothScrollTo(page, 0, 500)

// Categories
step('Categories')
await nav(page, hid, '/categories')
await cap(page, 'Kategori dengan ikon & warna', 'Atur induk dan subkategori sesuai kebiasaan keluarga Anda.', '#F2B48C')
await wait(page, 2200)
await click(page, page.locator('button[aria-label="Kelola Makanan"]').first())
await wait(page, 2600)
await page.keyboard.press('Escape'); await wait(page, 700)

// Settings + light mode
step('Settings + light mode')
await nav(page, hid, '/settings')
await cap(page, 'Mode gelap & terang', 'Tampilan kaca yang lembut di mode terang, pilihan tersimpan otomatis.', '#E6B566')
await wait(page, 1500)
await click(page, page.getByRole('radio', { name: 'Terang' }).first())
await wait(page, 1800)
await nav(page, hid, '')
await cap(page, 'Nyaman dipakai siang maupun malam', 'Semua warna tetap kontras dan mudah dibaca.', '#8DBF9E')
await wait(page, 3000)
await capOff(page)

// Outro
step('Outro')
await full(page, `${logo}<h1>Kas Serumah</h1><p>Kas bersama satu rumah. Tertata, transparan, aman.</p>
  <div class="pts"><span>Data tiap keluarga terisolasi</span><span>Saldo dari ledger, tidak bisa diakali</span><span>Mobile-first & bisa dipasang</span></div>
  <div class="stripe">${stripe.map((c) => `<i style="background:${c}"></i>`).join('')}</div>`)
await wait(page, 5000)
const seconds = (Date.now() - t0) / 1000

await page.close(); await ctx.close(); await browser.close()

// 3) Konversi ke MP4 (H.264), buang frame kosong di awal.
const webm = join(tmpDir, readdirSync(tmpDir).find((f) => f.endsWith('.webm')))
execFileSync(ffmpegPath, ['-y', '-ss', String(Math.max(0, introAt - 0.15).toFixed(2)), '-i', webm, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
  '-movflags', '+faststart', '-an', outFile], { stdio: 'inherit' })
renameSync(webm, outFile.replace(/\.mp4$/, '.webm'))
rmSync(tmpDir, { recursive: true, force: true })
console.log(`Selesai: ${outFile} (±${seconds.toFixed(0)} detik)`)
