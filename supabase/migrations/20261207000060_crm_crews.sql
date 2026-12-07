-- CRM connector, crews: a company's own system (CRM, ops or payroll) sends its crews and the people on them, so the
-- talk's roster fills itself and the presenter only checks who's there. Same company API key and limits as the job
-- sites (0054, 0059).
--   POST <project url>/rest/v1/rpc/crm_crews    headers: apikey: <publishable key>, Content-Type: application/json
--   body: {"key": "<company API key>", "source": "romanos",
--          "crews": [{"crew_id": "C-12", "name": "Example Crew", "active": true,
--                     "members": [{"member_id": "L-301", "name": "Pat Example", "active": true, "language": "es"}]}]}
--   returns: {"results": [{"crew_id", "team_id", "result": "created"|"updated"|"skipped"|"error", "message",
--                          "members": {"created", "updated", "deactivated", "skipped", "errors": [{"member_id", "message"}]}}],
--             "created": n, "updated": n, "skipped": n, "errors": n}
-- Additive: two columns on teams and on people (who sent it, under what ID), one function.
--
-- - The crew ID is the team's upsert key and the member ID the person's, per company. People and teams made by hand
--   in the app (no external ID) are never touched.
-- - Names only, plus a language when sent: no phone, email, pay or anything else. A person is a crew member who signs
--   (no job title) until the company gives one in the app.
-- - Never deletes. "active": false (on the member, or on the whole crew) takes the person off rosters; their records
--   stay (people are deactivated, never deleted). A closed crew or person that isn't here yet is skipped.
-- - A member sent under a different crew moves to it.
-- - Each crew, and each member, succeeds or fails on its own. The plan's roster size still applies (a member past it
--   comes back as an error with the plan's message).
-- - Up to 100 crews and 2,000 members per call, counted as one call toward the 600 an hour.

alter table public.teams
  add column external_id text check (external_id is null or char_length(external_id) between 1 and 100),
  add column external_source text check (external_source is null or char_length(external_source) <= 60),
  add column external_updated_at timestamptz;
create unique index teams_external_id_idx on public.teams (company_id, external_id) where external_id is not null;

alter table public.people
  add column external_id text check (external_id is null or char_length(external_id) between 1 and 100),
  add column external_source text check (external_source is null or char_length(external_source) <= 60),
  add column external_updated_at timestamptz;
create unique index people_external_id_idx on public.people (company_id, external_id) where external_id is not null;

create or replace function public.crm_crews(key text, crews jsonb, source text default 'crm')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  k public.company_api_keys;
  src text := left(btrim(coalesce(source, 'crm')), 60);
  crew jsonb; m jsonb;
  t public.teams; p public.people;
  cid text; cname text; crew_active boolean;
  mid text; mname text; m_active boolean; lang text;
  r jsonb; results jsonb := '[]'::jsonb;
  n_created int := 0; n_updated int := 0; n_skipped int := 0; n_errors int := 0;
  mc int; mu int; md int; ms int; merrs jsonb;
  total_members int := 0;
begin
  if jsonb_typeof(crews) is distinct from 'array' then raise exception 'Send "crews" as a list.' using errcode = '22023'; end if;
  if jsonb_array_length(crews) = 0 then raise exception 'The crews list is empty.' using errcode = '22023'; end if;
  if jsonb_array_length(crews) > 100 then raise exception 'Up to 100 crews per call. Split the list.' using errcode = '22023'; end if;
  select coalesce(sum(case when jsonb_typeof(c->'members') = 'array' then jsonb_array_length(c->'members') else 0 end), 0)
    into total_members from jsonb_array_elements(crews) c;
  if total_members > 2000 then raise exception 'Up to 2,000 members per call. Split the list.' using errcode = '22023'; end if;
  k := private.crm_use_key(crm_crews.key);

  for crew in select value from jsonb_array_elements(crews) loop
    mc := 0; mu := 0; md := 0; ms := 0; merrs := '[]'::jsonb;
    begin
      if jsonb_typeof(crew) is distinct from 'object' then raise exception 'Each crew must be an object.' using errcode = '22023'; end if;
      cid := btrim(coalesce(crew->>'crew_id', ''));
      cname := nullif(btrim(coalesce(crew->>'name', '')), '');
      if char_length(cid) not between 1 and 100 then raise exception 'Send the crew ID (1 to 100 characters).' using errcode = '22023'; end if;
      if cname is not null and char_length(cname) > 80 then raise exception 'Keep the crew name to 80 characters.' using errcode = '22023'; end if;
      if (crew ? 'active') and jsonb_typeof(crew->'active') not in ('boolean', 'null') then raise exception '"active" must be true or false.' using errcode = '22023'; end if;
      if (crew ? 'members') and jsonb_typeof(crew->'members') not in ('array', 'null') then raise exception '"members" must be a list.' using errcode = '22023'; end if;
      crew_active := coalesce((crew->>'active')::boolean, true);

      select * into t from public.teams x where x.company_id = k.company_id and x.external_id = cid;
      if t.id is null then
        if not crew_active then
          r := jsonb_build_object('crew_id', cid, 'team_id', null, 'result', 'skipped', 'message', 'Closed crew that isn''t here yet: not created.');
          n_skipped := n_skipped + 1;
          results := results || jsonb_build_array(r);
          continue;
        end if;
        if cname is null then raise exception 'A new crew needs a name.' using errcode = '22023'; end if;
        insert into public.teams (company_id, name, external_id, external_source, external_updated_at)
        values (k.company_id, cname, cid, src, now()) returning * into t;
        r := jsonb_build_object('crew_id', cid, 'team_id', t.id, 'result', 'created');
        n_created := n_created + 1;
      else
        update public.teams x set name = coalesce(cname, x.name), external_source = src, external_updated_at = now()
        where x.id = t.id returning * into t;
        r := jsonb_build_object('crew_id', cid, 'team_id', t.id, 'result', 'updated');
        n_updated := n_updated + 1;
      end if;

      for m in select value from jsonb_array_elements(coalesce(crew->'members', '[]'::jsonb)) loop
        begin
          if jsonb_typeof(m) is distinct from 'object' then raise exception 'Each member must be an object.' using errcode = '22023'; end if;
          mid := btrim(coalesce(m->>'member_id', ''));
          mname := nullif(btrim(coalesce(m->>'name', '')), '');
          if char_length(mid) not between 1 and 100 then raise exception 'Send the member ID (1 to 100 characters).' using errcode = '22023'; end if;
          if mname is not null and char_length(mname) > 120 then raise exception 'Keep the name to 120 characters.' using errcode = '22023'; end if;
          if (m ? 'active') and jsonb_typeof(m->'active') not in ('boolean', 'null') then raise exception '"active" must be true or false.' using errcode = '22023'; end if;
          lang := nullif(lower(btrim(coalesce(m->>'language', ''))), '');
          if lang is not null and lang not in ('en', 'es', 'pt', 'ht', 'vi', 'zh') then
            raise exception 'Language must be one of en, es, pt, ht, vi, zh.' using errcode = '22023';
          end if;
          -- A closed crew takes everyone on it off rosters.
          m_active := crew_active and coalesce((m->>'active')::boolean, true);

          select * into p from public.people x where x.company_id = k.company_id and x.external_id = mid;
          if p.id is null then
            if not m_active then ms := ms + 1; continue; end if;
            if mname is null then raise exception 'A new person needs a name.' using errcode = '22023'; end if;
            insert into public.people (company_id, full_name, team_id, preferred_language, active, external_id, external_source, external_updated_at)
            values (k.company_id, mname, t.id, coalesce(lang, 'en'), true, mid, src, now());
            mc := mc + 1;
          else
            update public.people x set
              full_name = coalesce(mname, x.full_name),
              team_id = case when m_active then t.id else x.team_id end,
              preferred_language = coalesce(lang, x.preferred_language),
              active = m_active,
              external_source = src,
              external_updated_at = now()
            where x.id = p.id;
            if p.active and not m_active then md := md + 1; else mu := mu + 1; end if;
          end if;
        exception when others then
          merrs := merrs || jsonb_build_array(jsonb_build_object('member_id', left(coalesce(m->>'member_id', ''), 100), 'message', sqlerrm));
        end;
      end loop;
      r := r || jsonb_build_object('members', jsonb_build_object('created', mc, 'updated', mu, 'deactivated', md, 'skipped', ms, 'errors', merrs));
    exception when others then
      r := jsonb_build_object('crew_id', left(coalesce(crew->>'crew_id', ''), 100), 'team_id', null, 'result', 'error', 'message', sqlerrm);
      n_errors := n_errors + 1;
    end;
    results := results || jsonb_build_array(r);
  end loop;

  return jsonb_build_object('results', results, 'created', n_created, 'updated', n_updated, 'skipped', n_skipped, 'errors', n_errors);
end;
$$;
revoke all on function public.crm_crews(text, jsonb, text) from public;
grant execute on function public.crm_crews(text, jsonb, text) to anon, authenticated;
