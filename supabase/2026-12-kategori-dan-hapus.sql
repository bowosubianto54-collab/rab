-- Jalankan sekali di Supabase -> SQL Editor.
begin;

-- 1) Izinkan kategori 'ars' dan kategori tambahan 'k_...'
do $$
declare c record;
begin
  for c in select conname from pg_constraint
           where conrelid = 'public.rab_rows'::regclass and contype = 'c'
             and pg_get_constraintdef(oid) like '%tab%'
  loop
    execute format('alter table public.rab_rows drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.rab_rows add constraint rab_rows_tab_check
  check (tab in ('str','ars','mep','cust') or tab ~ '^k_[a-z0-9]{4,20}$');

-- 2) Semua anggota boleh menghapus proyek (bukan hanya pembuatnya)
drop policy if exists "anggota boleh hapus proyek" on public.projects;
create policy "anggota boleh hapus proyek" on public.projects
  for delete to authenticated
  using (exists (select 1 from public.members m where m.user_id = auth.uid()));

commit;
