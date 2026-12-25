-- Historical record only: already applied. Do not run during deployment.
begin;
create table public.closures (
  id uuid primary key default gen_random_uuid(),
  start_date date not null check (start_date between date '1900-01-01' and date '9999-12-31'),
  end_date date not null check (end_date between date '1900-01-01' and date '9999-12-31'),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index closures_enabled_dates on public.closures(start_date, end_date) where enabled;
create trigger closures_updated_at before update on public.closures for each row execute function public.board_updated_at();
alter table public.closures enable row level security;
revoke all on public.closures from anon, authenticated;
grant select on public.closures to anon;
grant select, insert, update, delete on public.closures to authenticated;
create policy closures_public_read on public.closures for select to anon, authenticated using (enabled);
create policy closures_admin_read on public.closures for select to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy closures_admin_insert on public.closures for insert to authenticated with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy closures_admin_update on public.closures for update to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin') with check ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
create policy closures_admin_delete on public.closures for delete to authenticated using ((select auth.jwt())->'app_metadata'->>'role' = 'admin');
insert into public.closures(start_date,end_date,message) values ('2027-01-02','2027-01-02','2027년 1월 2일(토)은 휴무입니다. 방문 및 정비 예약에 참고 부탁드립니다.');
commit;
