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
  insert into public.sets (project_id, name) values (pa, 'COCINA') returning id into sa;
  insert into public.scenes (project_id, script_order, heading, int_ext, time_of_day, set_id, eighths)
  values (pa, 1, 'INT. COCINA - DÍA', 'INT', 'DIA', sa, 3);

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

  -- ---------------------------------------------------------------- A sigue intacto
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);

  select count(*) into n from public.projects where id = pa and title = 'Proyecto de A';
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'El proyecto de A sigue intacto' || E'\n';

  select count(*) into n from public.scenes where project_id = pa;
  report := report || case when n = 1 then 'OK    ' else 'FALLO ' end || 'A conserva solo su escena' || E'\n';

  raise exception using message = 'INFORME RLS' || E'\n' || report;
end;
$$;
