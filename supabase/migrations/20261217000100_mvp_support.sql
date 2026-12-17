-- =====================================================================
-- HomeBudget — tambahan untuk MVP web (di atas 20261217000000_init.sql)
-- 1. ensure_current_period: membuat periode anggaran berjalan untuk satu household
--    saat dibutuhkan UI, sehingga aplikasi tetap jalan walau pg_cron belum aktif.
-- 2. v_household_totals: total saldo per household dihitung di Postgres (bukan di JS).
-- 3. Grant eksplisit untuk Data API (project Supabase baru tidak selalu mengekspos
--    tabel otomatis). RLS tetap menjadi pagar utama: tabel "hanya baca" tetap
--    hanya punya policy select sehingga insert/update langsung ditolak.
-- =====================================================================

create or replace function public.ensure_current_period(p_household_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_h public.households;
  v_today date;
  b record;
  v_id uuid;
begin
  perform public._assert_member(p_household_id);
  select * into v_h from public.households where id = p_household_id;
  v_today := (now() at time zone v_h.timezone)::date;

  select p.id into v_id from public.budget_periods p
  where p.household_id = p_household_id and v_today between p.start_date and p.end_date;
  if found then
    return v_id;
  end if;

  select * into b from public.period_bounds(v_h.period_start_day, v_today);
  -- Jika tanggal mulai periode diubah, periode baru dipotong agar tidak tumpang tindih dengan periode lama.
  select greatest(b.period_start, coalesce(max(p.end_date) + 1, b.period_start)) into b.period_start
  from public.budget_periods p
  where p.household_id = p_household_id and p.end_date >= b.period_start and p.start_date <= v_today;

  insert into public.budget_periods (household_id, name, start_date, end_date, status)
  values (p_household_id, to_char(b.period_start, 'YYYY-MM'), b.period_start, b.period_end, 'active')
  returning id into v_id;
  return v_id;
end $$;

create view public.v_household_totals with (security_invoker = true) as
select h.id as household_id,
       coalesce(sum(b.current_balance) filter (where b.is_active), 0) as total_balance,
       count(b.account_id) filter (where b.is_active)                 as active_accounts
from public.households h
left join public.v_account_balances b on b.household_id = h.id
group by h.id;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke all on all tables in schema public from anon;

grant execute on function public.ensure_current_period(uuid) to authenticated;
