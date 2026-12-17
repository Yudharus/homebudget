-- =====================================================================
-- Kas Serumah — pengerasan keamanan (temuan Supabase security advisor)
-- Fungsi baru otomatis mendapat EXECUTE untuk PUBLIC (termasuk anon).
-- ensure_current_period hanya untuk pengguna login; tutup akses anon.
-- =====================================================================
revoke execute on function public.ensure_current_period(uuid) from public, anon;
grant execute on function public.ensure_current_period(uuid) to authenticated;

-- Pastikan fungsi yang dibuat setelah migrasi ini juga tidak otomatis bisa dipanggil anon.
alter default privileges in schema public revoke execute on functions from public, anon;
