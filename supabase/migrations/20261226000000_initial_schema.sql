-- TPS Stars League: database schema, security rules and storage.
-- Run once on a new Supabase project (SQL Editor, or `supabase db push`).
begin;

-- ---------------------------------------------------------------- tables
create table public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  role        text not null default 'viewer' check (role in ('admin', 'editor', 'viewer')),
  created_at  timestamptz not null default now()
);

create table public.league_settings (
  id             int primary key default 1 check (id = 1),
  league_name    text not null default 'TPS Stars League',
  short_name     text not null default 'TSL',
  current_season text not null default '2026/27',
  season_label   text not null default 'Season 4',
  points_win     int not null default 3 check (points_win >= 0),
  points_draw    int not null default 1 check (points_draw >= 0),
  points_loss    int not null default 0 check (points_loss >= 0),
  contact_email  text not null default ''
);
insert into public.league_settings (id) values (1);

create table public.teams (
  id             uuid primary key default gen_random_uuid(),
  name           text not null unique check (length(trim(name)) > 0),
  short_name     text not null check (length(short_name) between 2 and 4),
  stadium        text,
  manager_name   text,
  founded        int check (founded between 1800 and 2200),
  about          text,
  primary_color  text not null default '#52607f' check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  logo_url       text check (logo_url ~ '^https?://'),
  featured       boolean not null default false,
  active         boolean not null default true,
  created_at     timestamptz not null default now()
);

create table public.players (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid references public.teams (id) on delete set null,
  name          text not null check (length(trim(name)) > 0),
  position      text not null check (position in ('GK', 'DF', 'MF', 'FW')),
  shirt_number  int check (shirt_number between 1 and 99),
  nationality   text,
  photo_url     text check (photo_url ~ '^https?://'),
  created_at    timestamptz not null default now(),
  unique (team_id, shirt_number)
);

create table public.fixtures (
  id            uuid primary key default gen_random_uuid(),
  season        text not null,
  matchday      int not null check (matchday > 0),
  home_team_id  uuid not null references public.teams (id) on delete restrict,
  away_team_id  uuid not null references public.teams (id) on delete restrict,
  kickoff       timestamptz not null,
  venue         text,
  status        text not null default 'scheduled'
                check (status in ('scheduled', 'live', 'completed', 'postponed', 'cancelled')),
  created_at    timestamptz not null default now(),
  check (home_team_id <> away_team_id)
);

create table public.results (
  fixture_id  uuid primary key references public.fixtures (id) on delete cascade,
  home_score  int not null check (home_score between 0 and 99),
  away_score  int not null check (away_score between 0 and 99),
  report      text,
  updated_at  timestamptz not null default now()
);

-- One row per player who appeared in a match.
create table public.player_match_stats (
  fixture_id  uuid not null references public.results (fixture_id) on delete cascade,
  player_id   uuid not null references public.players (id) on delete cascade,
  team_id     uuid not null references public.teams (id) on delete restrict,
  goals       int not null default 0 check (goals >= 0),
  assists     int not null default 0 check (assists >= 0),
  primary key (fixture_id, player_id)
);

create table public.transfers (
  id             uuid primary key default gen_random_uuid(),
  player_id      uuid not null references public.players (id) on delete cascade,
  from_team_id   uuid references public.teams (id) on delete set null,
  to_team_id     uuid references public.teams (id) on delete set null,
  type           text not null check (type in ('permanent', 'loan', 'free', 'release')),
  transfer_date  date not null,
  note           text,
  created_at     timestamptz not null default now()
);

create table public.news (
  id            uuid primary key default gen_random_uuid(),
  category      text not null default 'announcement' check (category in ('announcement', 'match_report', 'update')),
  title         text not null check (length(trim(title)) > 0),
  excerpt       text not null default '',
  body          text not null default '',
  fixture_id    uuid references public.fixtures (id) on delete set null,
  published     boolean not null default false,
  published_at  timestamptz not null default now()
);

create index on public.players (team_id);
create index on public.fixtures (season, kickoff);
create index on public.player_match_stats (player_id);
create index on public.transfers (player_id, transfer_date);

-- ---------------------------------------------------------------- role helpers
create function public.my_role() returns text
language sql stable security definer set search_path = '' as
$$ select role from public.users where id = auth.uid() $$;

create function public.is_admin() returns boolean
language sql stable set search_path = '' as
$$ select coalesce(public.my_role() = 'admin', false) $$;

create function public.is_staff() returns boolean
language sql stable set search_path = '' as
$$ select coalesce(public.my_role() in ('admin', 'editor'), false) $$;

-- Every new login gets a profile with NO admin access. The role is never read
-- from sign-up metadata, which the person signing up controls.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as
$$
begin
  insert into public.users (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.keep_one_admin() returns trigger
language plpgsql security definer set search_path = '' as
$$
begin
  if old.role = 'admin' and (tg_op = 'DELETE' or new.role <> 'admin') then
    perform pg_advisory_xact_lock(hashtext('tsl_admins'));
    if not exists (select 1 from public.users where role = 'admin' and id <> old.id) then
      raise exception 'The league needs at least one administrator.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end
$$;
create trigger keep_one_admin before update or delete on public.users
  for each row execute function public.keep_one_admin();

-- A fixture's status and teams must stay consistent with its result.
create function public.check_fixture() returns trigger
language plpgsql set search_path = '' as
$$
declare
  has_result boolean := exists (select 1 from public.results where fixture_id = new.id);
begin
  if has_result and new.status not in ('live', 'completed') then
    raise exception 'Clear the result before changing this match to %.', new.status;
  end if;
  if not has_result and new.status in ('live', 'completed') then
    raise exception 'Enter a score to mark a match as live or completed.';
  end if;
  if tg_op = 'UPDATE' and has_result
     and (new.home_team_id <> old.home_team_id or new.away_team_id <> old.away_team_id) then
    raise exception 'Clear the result before changing the teams.';
  end if;
  return new;
end
$$;
create trigger check_fixture before insert or update on public.fixtures
  for each row execute function public.check_fixture();

-- ---------------------------------------------------------------- operations
-- Saves score, line-ups and status in one transaction.
create function public.save_result(
  p_fixture uuid, p_home int, p_away int, p_status text, p_report text, p_stats jsonb
) returns void
language plpgsql security definer set search_path = '' as
$$
declare
  f public.fixtures;
begin
  if not public.is_staff() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if p_status not in ('live', 'completed') then
    raise exception 'Status must be live or completed.';
  end if;
  select * into f from public.fixtures where id = p_fixture for update;
  if not found then raise exception 'Fixture not found.'; end if;

  insert into public.results (fixture_id, home_score, away_score, report)
  values (p_fixture, p_home, p_away, nullif(trim(p_report), ''))
  on conflict (fixture_id) do update
    set home_score = excluded.home_score, away_score = excluded.away_score,
        report = excluded.report, updated_at = now();

  delete from public.player_match_stats where fixture_id = p_fixture;
  insert into public.player_match_stats (fixture_id, player_id, team_id, goals, assists)
  select p_fixture, s.player_id, s.team_id, coalesce(s.goals, 0), coalesce(s.assists, 0)
  from jsonb_to_recordset(coalesce(p_stats, '[]'::jsonb))
       as s(player_id uuid, team_id uuid, goals int, assists int);

  if exists (select 1 from public.player_match_stats
             where fixture_id = p_fixture and team_id not in (f.home_team_id, f.away_team_id)) then
    raise exception 'A listed player is not in either team.';
  end if;
  -- Fewer credited goals than the score is fine (own goals, unknown scorers).
  if exists (
    select 1 from public.player_match_stats where fixture_id = p_fixture group by team_id
    having sum(goals) > case when team_id = f.home_team_id then p_home else p_away end
        or sum(assists) > case when team_id = f.home_team_id then p_home else p_away end
  ) then
    raise exception 'Player goals or assists add up to more than the team score.';
  end if;

  update public.fixtures set status = p_status where id = p_fixture;
end
$$;

create function public.clear_result(p_fixture uuid) returns void
language plpgsql security definer set search_path = '' as
$$
begin
  if not public.is_staff() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  delete from public.results where fixture_id = p_fixture;
  update public.fixtures set status = 'scheduled' where id = p_fixture;
end
$$;

-- Records a transfer and moves the player in one transaction.
create function public.record_transfer(
  p_player uuid, p_to uuid, p_date date, p_type text, p_note text
) returns void
language plpgsql security definer set search_path = '' as
$$
declare
  v_from uuid;
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select team_id into v_from from public.players where id = p_player for update;
  if not found then raise exception 'Player not found.'; end if;
  if v_from is not distinct from p_to then
    raise exception 'The player is already at that club.';
  end if;
  if (p_type = 'release') <> (p_to is null) then
    raise exception 'A release has no new club; every other transfer needs one.';
  end if;
  if p_date > current_date + 1 then
    raise exception 'Record the transfer on or after the day it happens.';
  end if;
  if p_date < (select max(transfer_date) from public.transfers where player_id = p_player) then
    raise exception 'This player has a later transfer already. Check the date.';
  end if;

  -- The old shirt number may be taken at the new club.
  update public.players p set
    team_id = p_to,
    shirt_number = case when exists (
        select 1 from public.players o where o.team_id = p_to and o.shirt_number = p.shirt_number
      ) then null else p.shirt_number end
  where p.id = p_player;

  insert into public.transfers (player_id, from_team_id, to_team_id, type, transfer_date, note)
  values (p_player, v_from, p_to, p_type, p_date, nullif(trim(p_note), ''));
end
$$;

-- Undoes a player's most recent transfer.
create function public.delete_transfer(p_id uuid) returns void
language plpgsql security definer set search_path = '' as
$$
declare
  t public.transfers;
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select * into t from public.transfers where id = p_id;
  if not found then raise exception 'Transfer not found.'; end if;
  if exists (select 1 from public.transfers where player_id = t.player_id and id <> t.id
             and (transfer_date, created_at) > (t.transfer_date, t.created_at)) then
    raise exception 'Delete this player''s newer transfers first.';
  end if;
  update public.players p set
    team_id = t.from_team_id,
    shirt_number = case when exists (
        select 1 from public.players o
        where o.team_id = t.from_team_id and o.shirt_number = p.shirt_number and o.id <> p.id
      ) then null else p.shirt_number end
  where p.id = t.player_id and p.team_id is not distinct from t.to_team_id;
  delete from public.transfers where id = p_id;
end
$$;

-- ---------------------------------------------------------------- privileges
-- Grants decide which operations exist at all; RLS then decides which rows.
revoke all on public.users, public.league_settings, public.teams, public.players, public.fixtures,
  public.results, public.player_match_stats, public.transfers, public.news from anon, authenticated;

grant select on public.league_settings, public.teams, public.players, public.fixtures,
  public.results, public.player_match_stats, public.transfers, public.news to anon, authenticated;
grant select on public.users to authenticated;
grant update (full_name, role) on public.users to authenticated;
grant update on public.league_settings to authenticated;
grant insert, update, delete on public.teams, public.players, public.fixtures, public.news to authenticated;
-- results, stats and transfers are only written through the functions above.
grant update (type, transfer_date, note) on public.transfers to authenticated;
grant all on public.users, public.league_settings, public.teams, public.players, public.fixtures,
  public.results, public.player_match_stats, public.transfers, public.news to service_role;

revoke execute on function
  public.save_result(uuid, int, int, text, text, jsonb), public.clear_result(uuid),
  public.record_transfer(uuid, uuid, date, text, text), public.delete_transfer(uuid)
  from public, anon;
grant execute on function
  public.save_result(uuid, int, int, text, text, jsonb), public.clear_result(uuid),
  public.record_transfer(uuid, uuid, date, text, text), public.delete_transfer(uuid)
  to authenticated;
grant execute on function public.my_role(), public.is_admin(), public.is_staff() to anon, authenticated;

-- ---------------------------------------------------------------- row level security
alter table public.users              enable row level security;
alter table public.league_settings    enable row level security;
alter table public.teams              enable row level security;
alter table public.players            enable row level security;
alter table public.fixtures           enable row level security;
alter table public.results            enable row level security;
alter table public.player_match_stats enable row level security;
alter table public.transfers          enable row level security;
alter table public.news               enable row level security;

create policy "read own profile or admin" on public.users for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "admin updates profiles" on public.users for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "public read" on public.league_settings    for select using (true);
create policy "public read" on public.teams              for select using (true);
create policy "public read" on public.players            for select using (true);
create policy "public read" on public.fixtures           for select using (true);
create policy "public read" on public.results            for select using (true);
create policy "public read" on public.player_match_stats for select using (true);
create policy "public read" on public.transfers          for select using (true);
create policy "published or staff" on public.news        for select using (published or public.is_staff());

create policy "admin update" on public.league_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.teams for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.players for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin update" on public.transfers for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "staff write" on public.fixtures for all to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "staff write" on public.news for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------- team logo storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-logos', 'team-logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "admin reads logos" on storage.objects for select to authenticated
  using (bucket_id = 'team-logos' and public.is_admin());
create policy "admin uploads logos" on storage.objects for insert to authenticated
  with check (bucket_id = 'team-logos' and public.is_admin());
create policy "admin deletes logos" on storage.objects for delete to authenticated
  using (bucket_id = 'team-logos' and public.is_admin());

commit;
