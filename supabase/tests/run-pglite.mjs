// Uji asap migrasi tanpa Docker/psql: Postgres WASM (PGlite) + stub objek Supabase.
// Skenario lengkap (78 pemeriksaan) ada di test_scenario.sql dan butuh psql (lihat docs/tests/run_tests.sh).
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const db = new PGlite({ extensions: { btree_gist } })
let passed = 0
const ok = (label, cond, detail = '') => {
  if (!cond) throw new Error(`FAIL ${label} ${detail}`)
  passed++
  console.log(`ok  ${label}`)
}
const one = async (sql, params) => (await db.query(sql, params)).rows[0]
const expectError = async (label, sql, params, pattern) => {
  try { await db.query(sql, params) } catch (e) {
    ok(label, String(e.message).toLowerCase().includes(pattern.toLowerCase()), e.message)
    return
  }
  throw new Error(`FAIL ${label}: tidak ada error`)
}

await db.exec(readFileSync(join(here, 'supabase_stub.sql'), 'utf8'))
const migDir = join(here, '..', 'migrations')
for (const f of readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()) {
  await db.exec(readFileSync(join(migDir, f), 'utf8'))
  console.log(`migrasi ${f} diterapkan`)
}

const BUDI = '11111111-1111-1111-1111-111111111111'
const LUAR = '33333333-3333-3333-3333-333333333333'
await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1,'budi@example.com','{"full_name":"Budi"}'), ($2,'luar@example.com','{}')`, [BUDI, LUAR])
ok('profil dibuat otomatis', (await one('select count(*)::int n from public.profiles')).n === 2)

const as = async (uid) => {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uid })])
  await db.exec('set role authenticated')
}

await as(BUDI)
const { hid } = await one(`select public.create_household('Keluarga Budi & Sari', 'Budi') as hid`)
ok('kategori bawaan', (await one('select count(*)::int n from public.categories where household_id=$1', [hid])).n === 42)

const p1 = (await one('select public.ensure_current_period($1) as id', [hid])).id
const p2 = (await one('select public.ensure_current_period($1) as id', [hid])).id
ok('ensure_current_period idempoten', p1 && p1 === p2)
const period = await one('select * from public.budget_periods where id=$1', [p1])
ok('periode berjalan aktif', period.status === 'active')

await db.query(`insert into public.accounts (household_id, name, account_type, opening_balance, opening_balance_date) values
  ($1,'BCA Suami','bank',5000000,'2020-01-01'), ($1,'Cash','cash',1000000,'2020-01-01')`, [hid])
const bca = (await one(`select id from public.accounts where name='BCA Suami'`)).id
const cash = (await one(`select id from public.accounts where name='Cash'`)).id
const gaji = (await one(`select id from public.categories where name='Gaji' and household_id=$1`, [hid])).id
const sabun = (await one(`select id from public.categories where name='Sabun mandi' and household_id=$1`, [hid])).id
const wc = (await one(`select id from public.categories where name='Kebutuhan WC' and household_id=$1`, [hid])).id
const today = (await one('select public.household_today($1)::text d', [hid])).d

const post = (type, amount, acc, cat, to = null) =>
  one(`select public.post_transaction($1,$2::public.txn_type,$3,$4::date,$5,$6,$7) id`, [hid, type, amount, today, acc, cat, to])
await post('income', 12500000, bca, gaji)
const sab = await post('expense', 50000, bca, sabun)
await post('transfer', 1000000, bca, null, cash)
const bal = await one('select current_balance::numeric::text b from public.v_account_balances where account_id=$1', [bca])
ok('saldo BCA = 5jt + 12,5jt − 50rb − 1jt', bal.b === '16450000.00', bal.b)
const tot = await one('select total_balance::text t from public.v_household_totals where household_id=$1', [hid])
ok('transfer tidak mengubah total saldo (16,45 jt + kas 2 jt)', tot.t === '18450000.00', tot.t)

await db.query(`insert into public.allocation_rules (household_id, category_id, method, value, effective_from) values ($1,$2,'percentage',10,$3)`, [hid, wc, period.start_date])
await one('select count(*) from public.allocate_budget_period($1)', [p1])
const bva = await one('select planned_amount::text p, actual_amount::text a from public.v_budget_vs_actual where category_id=$1', [wc])
ok('alokasi 10% dari Rp12,5 jt', bva.p === '1250000.00', bva.p)
ok('subkategori teragregasi ke induk', bva.a === '50000.00', bva.a)

await expectError('void wajib alasan', 'select public.void_transaction($1, $2)', [sab.id, ' '], 'Alasan')
await db.query('select public.void_transaction($1, $2)', [sab.id, 'salah input'])
const bal2 = await one('select current_balance::text b from public.v_account_balances where account_id=$1', [bca])
ok('void mengembalikan saldo', bal2.b === '16500000.00', bal2.b)
await expectError('tidak bisa menulis transaksi langsung', `insert into public.transactions (household_id, type, amount, transaction_date, created_by) values ($1,'income',1,current_date,$2)`, [hid, BUDI], 'row-level security')

ok('anon tidak bisa memanggil ensure_current_period', (await one(`select has_function_privilege('anon', 'public.ensure_current_period(uuid)', 'execute') as x`)).x === false)
ok('authenticated bisa memanggil ensure_current_period', (await one(`select has_function_privilege('authenticated', 'public.ensure_current_period(uuid)', 'execute') as x`)).x === true)

await as(LUAR)
ok('akun lain tidak melihat household', (await one('select count(*)::int n from public.households')).n === 0)
await expectError('akun lain tidak bisa membuat periode', 'select public.ensure_current_period($1)', [hid], 'Akses ditolak')

console.log(`\n${passed} pemeriksaan lulus`)
