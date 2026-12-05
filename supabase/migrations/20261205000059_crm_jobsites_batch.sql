-- CRM connector, batch + map pins: a CRM sends up to 500 jobs in one call, each optionally with its map point, so a
-- company with hundreds of open jobs can load them in seconds instead of hours (600 calls an hour per key), and
-- weather and the heat check work at each job without anyone setting a pin.
--   POST <project url>/rest/v1/rpc/crm_jobsites   headers: apikey: <publishable key>, Content-Type: application/json
--   body: {"key": "<company API key>", "source": "romanos",
--          "jobs": [{"job_id": "...", "address": "...", "name": "...", "active": true, "latitude": 26.58, "longitude": -81.94}]}
--   returns: {"results": [{"job_id", "jobsite_id", "result": "created"|"updated"|"skipped"|"error", "message"}],
--             "created": n, "updated": n, "skipped": n, "errors": n}
-- Additive: two functions; crm_jobsite (0054) is replaced with the same signature and the same behavior, now through the
-- one shared upsert below so single and batch calls can never disagree.
--
-- - Same key rules as 0054: the key decides the company; a revoked key stops at once; a batch counts as one call
--   toward the 600-an-hour limit; a paused company's saves are refused.
-- - The job ID is the upsert key, per company (the "source" is a label, not part of the key).
-- - Each job succeeds or fails on its own: one bad row comes back as an error with a plain-English message and the
--   rest still save.
-- - A closed job ("active": false) that isn't here yet is skipped in a batch, not created: a first load of finished
--   jobs shouldn't make thousands of closed jobsites. (The single call keeps 0054's behavior.)
-- - Map point: both or neither, in range. Sent = saved. Not sent: the pin stays, unless the address changed (then the
--   old pin is cleared, it was for the old place).

create or replace function private.crm_upsert_jobsite(co uuid, job_id text, address text, name text, active boolean,
                                                      source text, latitude double precision, longitude double precision,
                                                      skip_new_closed boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  j public.jobsites;
  jid text := btrim(coalesce(job_id, ''));
  addr text := nullif(btrim(coalesce(address, '')), '');
  nm text := nullif(btrim(coalesce(name, '')), '');
  src text := left(btrim(coalesce(source, 'crm')), 60);
  has_pin boolean := latitude is not null and longitude is not null;
  made boolean := false;
begin
  if char_length(jid) not between 1 and 100 then raise exception 'Send the job ID (1 to 100 characters).' using errcode = '22023'; end if;
  if addr is not null and char_length(addr) > 300 then raise exception 'Keep the address to 300 characters.' using errcode = '22023'; end if;
  if nm is not null and char_length(nm) > 120 then raise exception 'Keep the name to 120 characters.' using errcode = '22023'; end if;
  if (latitude is null) <> (longitude is null) then raise exception 'Send latitude and longitude together, or neither.' using errcode = '22023'; end if;
  if has_pin and (latitude not between -90 and 90 or longitude not between -180 and 180) then
    raise exception 'Latitude must be -90 to 90 and longitude -180 to 180.' using errcode = '22023';
  end if;

  select * into j from public.jobsites s where s.company_id = co and s.external_id = jid;
  if j.id is null then
    if skip_new_closed and active is false then
      return jsonb_build_object('job_id', jid, 'jobsite_id', null, 'result', 'skipped', 'message', 'Closed job that isn''t here yet: not created.');
    end if;
    if addr is null and nm is null then raise exception 'A new job needs an address or a name.' using errcode = '22023'; end if;
    insert into public.jobsites (company_id, name, address, active, external_id, external_source, external_updated_at, latitude, longitude)
    values (co, coalesce(nm, addr), coalesce(addr, ''), coalesce(active, true), jid, src, now(),
            case when has_pin then latitude end, case when has_pin then longitude end)
    returning * into j;
    made := true;
  else
    update public.jobsites s set
      name = coalesce(nm, case when s.name = s.address and addr is not null then addr else s.name end),
      address = coalesce(addr, s.address),
      latitude = case when has_pin then crm_upsert_jobsite.latitude
                      when addr is not null and addr is distinct from s.address then null else s.latitude end,
      longitude = case when has_pin then crm_upsert_jobsite.longitude
                       when addr is not null and addr is distinct from s.address then null else s.longitude end,
      active = coalesce(crm_upsert_jobsite.active, s.active),
      external_source = src,
      external_updated_at = now()
    where s.id = j.id
    returning * into j;
  end if;
  return jsonb_build_object('jobsite_id', j.id, 'job_id', j.external_id, 'name', j.name, 'address', j.address, 'active', j.active,
                            'result', case when made then 'created' else 'updated' end);
end;
$$;
revoke all on function private.crm_upsert_jobsite(uuid, text, text, text, boolean, text, double precision, double precision, boolean) from public, anon, authenticated;

-- The key check both calls share: returns the key's row, counts the call, refuses a bad or over-limit key.
create or replace function private.crm_use_key(key text)
returns public.company_api_keys language plpgsql security definer set search_path = '' as $$
declare k public.company_api_keys;
begin
  select * into k from public.company_api_keys a where a.key_hash = encode(sha256(convert_to(coalesce(crm_use_key.key, ''), 'UTF8')), 'hex');
  if k.id is null or k.revoked_at is not null then raise exception 'That API key isn''t valid.' using errcode = '28000'; end if;
  if k.window_start is not null and k.window_start > now() - interval '1 hour' and k.window_count >= 600 then
    raise exception 'Too many calls. Up to 600 an hour per key.' using errcode = '54000';
  end if;
  update public.company_api_keys set last_used_at = now(), uses = uses + 1,
    window_start = case when window_start is null or window_start <= now() - interval '1 hour' then now() else window_start end,
    window_count = case when window_start is null or window_start <= now() - interval '1 hour' then 1 else window_count + 1 end
  where id = k.id;
  return k;
end;
$$;
revoke all on function private.crm_use_key(text) from public, anon, authenticated;

-- 0054's single call, same signature and behavior, through the shared pieces.
create or replace function public.crm_jobsite(key text, job_id text, address text default null, name text default null,
                                               active boolean default true, source text default 'crm')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare k public.company_api_keys := private.crm_use_key(crm_jobsite.key);
begin
  return private.crm_upsert_jobsite(k.company_id, crm_jobsite.job_id, crm_jobsite.address, crm_jobsite.name,
                                    crm_jobsite.active, crm_jobsite.source, null, null, false);
end;
$$;

-- The batch call.
create or replace function public.crm_jobsites(key text, jobs jsonb, source text default 'crm')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k public.company_api_keys;
  item jsonb;
  r jsonb;
  results jsonb := '[]'::jsonb;
  n_created int := 0; n_updated int := 0; n_skipped int := 0; n_errors int := 0;
  lat double precision; lng double precision;
begin
  if jsonb_typeof(jobs) is distinct from 'array' then raise exception 'Send "jobs" as a list.' using errcode = '22023'; end if;
  if jsonb_array_length(jobs) = 0 then raise exception 'The jobs list is empty.' using errcode = '22023'; end if;
  if jsonb_array_length(jobs) > 500 then raise exception 'Up to 500 jobs per call. Split the list.' using errcode = '22023'; end if;
  k := private.crm_use_key(crm_jobsites.key);

  for item in select value from jsonb_array_elements(jobs) loop
    begin
      if jsonb_typeof(item) is distinct from 'object' then raise exception 'Each job must be an object.' using errcode = '22023'; end if;
      if (item ? 'latitude' and jsonb_typeof(item->'latitude') not in ('number', 'null'))
         or (item ? 'longitude' and jsonb_typeof(item->'longitude') not in ('number', 'null')) then
        raise exception 'Latitude and longitude must be numbers.' using errcode = '22023';
      end if;
      if (item ? 'active') and jsonb_typeof(item->'active') not in ('boolean', 'null') then
        raise exception '"active" must be true or false.' using errcode = '22023';
      end if;
      lat := (item->>'latitude')::double precision;
      lng := (item->>'longitude')::double precision;
      r := private.crm_upsert_jobsite(k.company_id, item->>'job_id', item->>'address', item->>'name',
                                      coalesce((item->>'active')::boolean, true), crm_jobsites.source, lat, lng, true);
      r := jsonb_build_object('job_id', r->>'job_id', 'jobsite_id', r->'jobsite_id', 'result', r->>'result')
           || case when r ? 'message' then jsonb_build_object('message', r->>'message') else '{}'::jsonb end;
      case r->>'result' when 'created' then n_created := n_created + 1; when 'updated' then n_updated := n_updated + 1; else n_skipped := n_skipped + 1; end case;
    exception when others then
      if sqlstate in ('42501') then raise; end if;   -- a paused company: stop the whole call, say why once
      r := jsonb_build_object('job_id', left(coalesce(item->>'job_id', ''), 100), 'jobsite_id', null, 'result', 'error', 'message', sqlerrm);
      n_errors := n_errors + 1;
    end;
    results := results || jsonb_build_array(r);
  end loop;

  return jsonb_build_object('results', results, 'created', n_created, 'updated', n_updated, 'skipped', n_skipped, 'errors', n_errors);
end;
$$;
revoke all on function public.crm_jobsites(text, jsonb, text) from public;
grant execute on function public.crm_jobsites(text, jsonb, text) to anon, authenticated;
