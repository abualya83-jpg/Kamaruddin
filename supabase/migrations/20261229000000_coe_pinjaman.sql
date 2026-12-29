-- Sistem Peminjaman Peralatan CoE (borang KEW.PA-9)

-- Inventori peralatan CoE
create table public.coe_peralatan (
  id uuid primary key default gen_random_uuid(),
  no_siri text not null unique,
  keterangan text not null,
  pengeluar text,
  keadaan text not null default 'Baik' check (keadaan in ('Baik', 'Rosak', 'Dilupuskan')),
  catatan text,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);

-- Borang permohonan pergerakan / pinjaman aset alih.
-- Setiap elemen `items` ialah satu baris jadual aset dalam KEW.PA-9.
create table public.coe_pinjaman (
  id uuid primary key default gen_random_uuid(),
  no_permohonan text not null unique,
  nama_pemohon text not null,
  jawatan text,
  bahagian text,
  tujuan text not null,
  tempat text,
  pengeluar text,
  tarikh_permohonan date not null default current_date,
  pelulus_nama text,
  pelulus_jawatan text,
  pelulus_tarikh date,
  pemulang_nama text,
  pemulang_jawatan text,
  pemulang_tarikh date,
  penerima_nama text,
  penerima_jawatan text,
  penerima_tarikh date,
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array'),
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);

-- No. Permohonan dijana automatik (COE/2026/0001) jika dibiarkan kosong
create sequence public.coe_pinjaman_seq;
grant usage on sequence public.coe_pinjaman_seq to authenticated;

create function public.coe_jana_no_permohonan() returns trigger
language plpgsql set search_path = '' as $$
declare n text;
begin
  if coalesce(trim(new.no_permohonan), '') = '' then
    n := nextval('public.coe_pinjaman_seq')::text;
    new.no_permohonan := 'COE/' || extract(year from new.tarikh_permohonan)::int
      || '/' || lpad(n, greatest(4, length(n)), '0');
  end if;
  return new;
end $$;

create trigger coe_jana_no_permohonan before insert or update on public.coe_pinjaman
  for each row execute function public.coe_jana_no_permohonan();

-- RLS: sama seperti modul lain, pengguna log masuk sahaja
do $$
declare t text;
begin
  foreach t in array array['coe_peralatan', 'coe_pinjaman'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "Pengguna log masuk boleh baca" on public.%I for select to authenticated using (true)', t);
    execute format(
      'create policy "Pengguna log masuk boleh tambah" on public.%I for insert to authenticated with check (true)', t);
    execute format(
      'create policy "Pengguna log masuk boleh kemas kini" on public.%I for update to authenticated using (true) with check (true)', t);
    execute format(
      'create policy "Pengguna log masuk boleh padam" on public.%I for delete to authenticated using (true)', t);
  end loop;
end $$;

-- Peralatan awal, daripada contoh borang KEW.PA-9
insert into public.coe_peralatan (no_siri, keterangan, pengeluar)
select 'KPM/JPNSAB/X072/H/23/' || n, 'Komputer Riba / Laptop Acer TMP216', 'ACER'
from unnest(array[9, 10, 11, 13, 16, 17]) as n;
