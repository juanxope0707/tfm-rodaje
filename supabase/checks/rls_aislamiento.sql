-- Prueba de aislamiento entre usuarios (RLS, permisos y claves foráneas compuestas).
-- Crea dos usuarios de prueba, A y B, y comprueba que B no puede leer ni tocar nada de A.
-- Todo va dentro de un único bloque que termina con un error a propósito: la transacción se
-- deshace entera y no queda ningún dato. El informe es el mensaje de ese error.
-- Se lanza con: node scripts/rls-check.mjs  (usa la cuenta personal de .env.supabase)

do $$
declare
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  pa uuid;
  pb uuid;
  sa uuid;
  sb uuid;
  ea uuid;
  la uuid;
  na uuid;
  da uuid;
  db uuid;
  ca uuid;
  ka uuid;
  n integer;
  q1 boolean;
  q2 boolean;
  q3 boolean;
  failed boolean;
  report text := '';
begin
  insert into auth.users (id, email, aud, role)
  values (a, 'rls-a@test.invalid', 'authenticated', 'authenticated'),
         (b, 'rls-b@test.invalid', 'authenticated', 'authenticated');

  -- ---------------------------------------------------------------- Usuario A crea sus datos
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  insert into public.projects (title) values ('Proyecto de A') returning id into pa;
  insert into public.places (project_id, name) values (pa, 'CASA') returning id into la;
  insert into public.sets (project_id, name, place_id) values (pa, 'COCINA', la) returning id into sa;
  insert into public.scenes (project_id, script_order, heading, int_ext, time_of_day, set_id, eighths)
  values (pa, 1, 'INT. COCINA - DÍA', 'INT', 'DIA', sa, 3) returning id into ea;
  insert into public.needs (project_id, scene_id, category, description, origin)
  values (pa, ea, 'attrezzo', 'Taza de café', 'explicita') returning id into na;
  insert into public.shooting_days (project_id, day_number, light, shoot_date, call_time)
  values (pa, 1, 'DIA', '2027-01-10', '08:00') returning id into da;
  insert into public.day_scenes (project_id, shooting_day_id, scene_id, position) values (pa, da, ea, 1);
  insert into public.crew_members (project_id, name, role) values (pa, 'Luz', 'Sonido') returning id into ca;
  insert into public.call_links (project_id, crew_member_id, token_hash, expires_at)
  values (pa, ca, repeat('a', 64), '2027-01-17 23:59:59+00') returning id into ka;
  update public.needs set responsible_id = ca where id = na;

  select count(*) into n from public.projects;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'A ve su proyecto' || E'\n';

  -- ---------------------------------------------------------------- Usuario B intenta llegar a A
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);

  insert into public.projects (title) values ('Proyecto de B') returning id into pb;
  insert into public.sets (project_id, name) values (pb, 'SALÓN') returning id into sb;

  select count(*) into n from public.projects;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'B solo ve su proyecto' || E'\n';

  select count(*) into n from public.scenes where project_id = pa;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no ve las escenas de A' || E'\n';

  select count(*) into n from public.sets where id = sa;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no ve las localizaciones de A' || E'\n';

  update public.projects set title = 'Hackeado' where id = pa;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede cambiar el proyecto de A' || E'\n';

  delete from public.projects where id = pa;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede borrar el proyecto de A' || E'\n';

  failed := false;
  begin
    insert into public.scenes (project_id, script_order, heading, int_ext, time_of_day, set_id, eighths)
    values (pa, 2, 'EXT. CALLE - NOCHE', 'EXT', 'NOCHE', sa, 1);
  exception when others then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede meter escenas en el proyecto de A' || E'\n';

  failed := false;
  begin
    insert into public.projects (title, owner_id) values ('Suplantación', a);
  exception when others then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede crear un proyecto a nombre de A' || E'\n';

  failed := false;
  begin
    update public.projects set owner_id = a where id = pb;
  exception when others then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede regalar su proyecto a A' || E'\n';

  -- La clave foránea se comprueba sin RLS: la compuesta (id, project_id) es la que lo impide.
  failed := false;
  begin
    insert into public.scenes (project_id, script_order, heading, int_ext, time_of_day, set_id, eighths)
    values (pb, 1, 'INT. COCINA - DÍA', 'INT', 'DIA', sa, 1);
  exception when foreign_key_violation then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede enlazar la localización de A en su proyecto' || E'\n';

  -- Necesidades (RF-06)
  select count(*) into n from public.needs where project_id = pa;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no ve las necesidades de A' || E'\n';

  update public.needs set status = 'conseguida' where id = na;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede marcar las necesidades de A' || E'\n';

  delete from public.needs where id = na;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede borrar las necesidades de A' || E'\n';

  failed := false;
  begin
    insert into public.needs (project_id, scene_id, category, description, origin)
    values (pb, ea, 'attrezzo', 'Intrusa', 'explicita');
  exception when foreign_key_violation then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede colgar una necesidad de una escena de A' || E'\n';

  -- Sitios reales (RF-05, RF-09)
  select count(*) into n from public.places where project_id = pa;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no ve los sitios reales de A' || E'\n';

  update public.places set address = 'Calle Falsa 1', is_public_road = true where id = la;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede cambiar la dirección de A' || E'\n';

  update public.sets set place_id = null where id = sa;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede mover los decorados de A' || E'\n';

  failed := false;
  begin
    update public.sets set place_id = la where id = sb;
  exception when foreign_key_violation then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede rodar su decorado en el sitio de A' || E'\n';

  -- Plan de rodaje (RF-08, RF-09)
  select count(*) into n from public.shooting_days where project_id = pa;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no ve las jornadas de A' || E'\n';

  update public.shooting_days set shoot_date = '2030-01-01' where id = da;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede cambiar la fecha de una jornada de A' || E'\n';

  delete from public.day_scenes where shooting_day_id = da;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede sacar escenas del plan de A' || E'\n';

  insert into public.shooting_days (project_id, day_number, light) values (pb, 1, 'DIA') returning id into db;
  failed := false;
  begin
    insert into public.day_scenes (project_id, shooting_day_id, scene_id, position) values (pb, db, ea, 1);
  -- Salta antes la clave primaria (la escena ya está en una jornada) o, si no, la foránea compuesta
  exception when foreign_key_violation or unique_violation then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede meter una escena de A en su jornada' || E'\n';

  -- Equipo y enlaces de hoja (RF-11, ADR-006)
  select count(*) into n from public.crew_members where project_id = pa;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no ve el equipo de A' || E'\n';

  select count(*) into n from public.call_links where project_id = pa;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no ve los enlaces de A' || E'\n';

  update public.call_links set revoked_at = now() where id = ka;
  get diagnostics n = row_count;
  report := report || case when n = 0 then 'OK    ' else 'FALLO ' end || 'B no puede revocar un enlace de A' || E'\n';

  failed := false;
  begin
    insert into public.call_links (project_id, crew_member_id, token_hash, expires_at)
    values (pb, ca, repeat('b', 64), now() + interval '7 days');
  exception when foreign_key_violation then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede crear un enlace para alguien del equipo de A' || E'\n';

  -- Crear un proyecto con su desglose de una vez (create_project_with_breakdown)
  select public.create_project_with_breakdown(
    'Corto de B', 'corto.fountain', E'INT. BAR - NOCHE\n\nEntra.\n', '{"autor":"B"}'::jsonb,
    array['BAR'],
    '[{"name":"BAR - BARRA","place":"BAR"}]'::jsonb,
    array['LUIS'],
    '[{"order":1,"number":null,"heading":"INT. BAR - BARRA - NOCHE","int_ext":"INT","time_of_day":"NOCHE","set":"BAR - BARRA","eighths":2,"elements":[{"kind":"action","text":"Entra."}],"characters":["LUIS"]}]'::jsonb
  ) into pb;
  select count(*) into n
  from public.projects p
  join public.scripts s on s.project_id = p.id and s.source like 'INT. BAR%'
  join public.scenes sc on sc.project_id = p.id
  join public.sets st on st.id = sc.set_id
  join public.places pl on pl.id = st.place_id and pl.name = 'BAR'
  join public.scene_characters scc on scc.scene_id = sc.id
  where p.id = pb and p.owner_id = b;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'B guarda un proyecto con su desglose y es suyo' || E'\n';

  select public.is_project_owner(pa) into q1;
  report := report || case when not q1 then 'OK    ' else 'FALLO ' end || 'is_project_owner dice que B no es dueño de A' || E'\n';

  -- ---------------------------------------------------------------- Cupo de IA
  failed := false;
  begin
    insert into public.usage_counters (user_id, kind, used) values (b, 'guion', 0);
  exception when insufficient_privilege then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'B no puede escribir su contador a mano' || E'\n';

  select public.consume_quota('guion', 2) into q1;
  select public.consume_quota('guion', 2) into q2;
  select public.consume_quota('guion', 2) into q3;
  report := report || case when q1 and q2 and not q3 then 'OK    ' else 'FALLO ' end || 'consume_quota corta al llegar al límite' || E'\n';

  select count(*) into n from public.usage_counters;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'B solo ve su consumo' || E'\n';

  -- ---------------------------------------------------------------- Visitante sin sesión
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('role', 'anon', true);

  failed := false;
  begin
    select count(*) into n from public.projects;
  exception when insufficient_privilege then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'Sin sesión no se lee ninguna tabla' || E'\n';

  failed := false;
  begin
    select public.consume_quota('guion', 5) into q1;
  exception when insufficient_privilege then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'Sin sesión no se consume cupo' || E'\n';

  failed := false;
  begin
    perform public.create_project_with_breakdown('x', 'x.fountain', 'x', '{}'::jsonb, array[]::text[], '[]'::jsonb, array[]::text[], '[]'::jsonb);
  exception when insufficient_privilege then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'Sin sesión no se crean proyectos' || E'\n';

  failed := false;
  begin
    select count(*) into n from public.call_links;
  exception when insufficient_privilege then failed := true;
  end;
  report := report || case when failed then 'OK    ' else 'FALLO ' end || 'Sin sesión no se leen los enlaces de hoja' || E'\n';

  -- ---------------------------------------------------------------- A sigue intacto
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select count(*) into n from public.projects where id = pa and title = 'Proyecto de A';
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'El proyecto de A sigue intacto' || E'\n';

  select count(*) into n from public.scenes where project_id = pa;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'A conserva solo su escena' || E'\n';

  select count(*) into n from public.sets st join public.places pl on pl.id = st.place_id
  where st.id = sa and pl.id = la and pl.address is null and not pl.is_public_road;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'El sitio real de A sigue intacto' || E'\n';

  select count(*) into n from public.shooting_days d join public.day_scenes ds on ds.shooting_day_id = d.id
  where d.id = da and d.shoot_date = '2027-01-10' and ds.scene_id = ea;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'El plan de A sigue intacto' || E'\n';

  select count(*) into n from public.call_links k join public.crew_members c on c.id = k.crew_member_id
  where k.id = ka and k.revoked_at is null and c.id = ca;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'El enlace y el equipo de A siguen intactos' || E'\n';

  select count(*) into n from public.needs where id = na and status = 'pendiente';
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'La necesidad de A sigue intacta' || E'\n';

  update public.needs set status = 'conseguida' where id = na;
  get diagnostics n = row_count;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'A sí puede marcar su necesidad' || E'\n';

  select count(*) into n from public.projects;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'A no ve los proyectos de B' || E'\n';

  raise exception using message = 'INFORME RLS' || E'\n' || report;
end;
$$;
