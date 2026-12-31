create extension if not exists pgcrypto with schema extensions;
create table players (id bigint generated always as identity primary key, name text not null, pin_hash text not null);
create unique index on players (lower(name));
create table scores (player_id bigint references players on delete cascade, day date, game text, raw numeric not null, primary key (player_id, day, game));
alter table players enable row level security;
alter table scores enable row level security;

create function board() returns table (name text, day date, game text, raw numeric)
language sql security definer set search_path = public as $$
  select p.name, s.day, s.game, s.raw from scores s join players p on p.id = s.player_id
  where s.day > (now() at time zone 'Africa/Tunis')::date - 32
$$;

create function submit(p_name text, p_pin text, p_game text, p_raw numeric) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare p players; hi numeric;
begin
  p_name := trim(p_name);
  if length(p_name) not between 1 and 20 or length(p_pin) < 4 then raise 'Enter a name and a PIN of at least 4 characters.'; end if;
  hi := case p_game when 'wordle' then 7 when 'word500' then 9 when 'connections' then 100 when 'maptap' then 1000
        when 'huedle' then 1000 when 'krillion' then 700 when 'farflung' then 1000000000 end;
  if hi is null or p_raw is null or p_raw < 0 or p_raw > hi then raise 'That score is out of range.'; end if;
  select * into p from players where lower(name) = lower(p_name);
  if not found then
    insert into players (name, pin_hash) values (p_name, crypt(p_pin, gen_salt('bf'))) returning * into p;
  elsif p.pin_hash <> crypt(p_pin, p.pin_hash) then raise 'Wrong PIN for that name.';
  end if;
  insert into scores values (p.id, (now() at time zone 'Africa/Tunis')::date, p_game, p_raw)
  on conflict (player_id, day, game) do update set raw = excluded.raw;
end $$;
