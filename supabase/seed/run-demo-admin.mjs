// Membuat/menyegarkan akun demo "admin" beserta data contoh.
//
//   Uji lokal (PGlite, tanpa menyentuh Supabase):
//     HB_ADMIN_PASSWORD=... node supabase/seed/run-demo-admin.mjs --test
//   Jalankan ke project Supabase yang sudah di-link:
//     HB_ADMIN_PASSWORD=... node supabase/seed/run-demo-admin.mjs --remote
//
// Password hanya dibaca dari env dan disisipkan ke file sementara yang langsung dihapus,
// jadi tidak pernah masuk ke repo.
import { readFileSync, writeFileSync, rmSync, readdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const mode = process.argv.includes('--remote') ? 'remote' : process.argv.includes('--test') ? 'test' : null
const password = process.env.HB_ADMIN_PASSWORD ?? ''
if (!mode) {
  console.error('Pakai --test (PGlite) atau --remote (project Supabase yang di-link).')
  process.exit(1)
}
if (password.length < 8) {
  console.error('Isi env HB_ADMIN_PASSWORD (minimal 8 karakter).')
  process.exit(1)
}
const sql = readFileSync(join(here, 'demo-admin.sql'), 'utf8').replace('__ADMIN_PASSWORD__', password.replaceAll("'", "''"))

if (mode === 'remote') {
  const dir = mkdtempSync(join(tmpdir(), 'hb-seed-'))
  const file = join(dir, 'seed.sql')
  try {
    writeFileSync(file, sql)
    const res = spawnSync('pnpm', ['exec', 'supabase', 'db', 'query', '--remote', '--yes', '-f', file], { stdio: 'inherit', shell: true, cwd: join(here, '..', '..') })
    process.exitCode = res.status ?? 1
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
} else {
  const { PGlite } = await import('@electric-sql/pglite')
  const { btree_gist } = await import('@electric-sql/pglite/contrib/btree_gist')
  const { pgcrypto } = await import('@electric-sql/pglite/contrib/pgcrypto')
  const db = new PGlite({ extensions: { btree_gist, pgcrypto } })
  await db.exec(readFileSync(join(here, '..', 'tests', 'supabase_stub.sql'), 'utf8'))
  // Kolom & tabel auth tambahan seperti di Supabase asli.
  await db.exec(`
    create schema if not exists extensions; create extension if not exists pgcrypto schema extensions;
    alter table auth.users add column instance_id uuid, add column aud text, add column role text, add column encrypted_password text,
      add column email_confirmed_at timestamptz, add column raw_app_meta_data jsonb, add column created_at timestamptz, add column updated_at timestamptz,
      add column confirmation_token text, add column recovery_token text, add column email_change_token_new text, add column email_change text;
    create table auth.identities (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade,
      provider_id text not null, provider text not null, identity_data jsonb not null, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);`)
  const migDir = join(here, '..', 'migrations')
  for (const f of readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()) await db.exec(readFileSync(join(migDir, f), 'utf8'))
  await db.exec(sql)
  await db.exec(sql) // harus aman dijalankan ulang
  const q = async (s) => (await db.query(s)).rows
  const [u] = await q(`select id, encrypted_password = extensions.crypt('${password.replaceAll("'", "''")}', encrypted_password) as pw_ok from auth.users where email = 'admin@homebudget.local'`)
  const [h] = await q(`select h.id, h.name from public.households h join public.household_members m on m.household_id = h.id where m.user_id = '${u.id}'`)
  const stats = await q(`select
      (select count(*)::int from public.households) households,
      (select count(*)::int from public.accounts where household_id = '${h.id}') accounts,
      (select count(*)::int from public.transactions where household_id = '${h.id}') transactions,
      (select count(*)::int from public.transactions where household_id = '${h.id}' and is_void) voided,
      (select string_agg(type::text || ':' || n, ', ') from (select type, count(*) n from public.transactions where household_id = '${h.id}' group by type order by type) t) by_type,
      (select string_agg(name || '=' || status, ', ' order by start_date) from public.budget_periods where household_id = '${h.id}') periods,
      (select count(*)::int from public.budget_allocations where household_id = '${h.id}') allocations,
      (select count(*)::int from public.financial_health_snapshots where household_id = '${h.id}') health_snapshots,
      (select count(*)::int from public.audit_logs where household_id = '${h.id}') audit_rows,
      (select total_balance::text from public.v_household_totals where household_id = '${h.id}') total_balance`)
  const summary = await q(`select name, total_income::text, total_planned::text, total_spent::text, unallocated::text from public.v_period_summary where household_id = '${h.id}' order by start_date`)
  const neg = await q(`select name, current_balance::text from public.v_account_balances where household_id = '${h.id}' and current_balance < 0`)
  console.log({ passwordOk: u.pw_ok, household: h.name, ...stats[0] })
  console.table(summary)
  console.log('Rekening bersaldo negatif:', neg)
  if (!u.pw_ok || stats[0].households !== 1) process.exit(1)
}
