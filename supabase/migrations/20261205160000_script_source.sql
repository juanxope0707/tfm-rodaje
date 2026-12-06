-- Texto del guion en Fountain (RF-01). Hasta 500 000 caracteres: un largo ronda los 200 000.
-- El PDF original, cuando llegue, irá a Storage (storage_path).
alter table public.scripts
  add column source text check (char_length(source) <= 500000);

-- Guardar un proyecto nuevo con su desglose de una vez: o se guarda todo o nada.
-- security invoker: se ejecuta con los permisos y la RLS del usuario que lo llama.
create or replace function public.create_project_with_breakdown(
  p_title text,
  p_file_name text,
  p_source text,
  p_title_page jsonb,
  p_places text[],
  p_sets jsonb,       -- [{ "name": "CASA - COCINA", "place": "CASA" }]
  p_characters text[],
  p_scenes jsonb      -- [{ order, number, heading, int_ext, time_of_day, set, eighths, elements, characters }]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_project uuid;
  v_scene jsonb;
  v_scene_id uuid;
begin
  insert into public.projects (title) values (p_title) returning id into v_project;

  insert into public.scripts (project_id, file_name, format, source, title_page)
  values (v_project, p_file_name, 'fountain', p_source, coalesce(p_title_page, '{}'::jsonb));

  insert into public.places (project_id, name)
  select v_project, unnest(p_places);

  insert into public.sets (project_id, name, place_id)
  select v_project, s->>'name', pl.id
  from jsonb_array_elements(p_sets) s
  left join public.places pl on pl.project_id = v_project and pl.name = s->>'place';

  insert into public.characters (project_id, name)
  select v_project, unnest(p_characters);

  for v_scene in select * from jsonb_array_elements(p_scenes) loop
    insert into public.scenes (project_id, script_order, scene_number, heading, int_ext, time_of_day, set_id, eighths, elements)
    select v_project, (v_scene->>'order')::int, v_scene->>'number', v_scene->>'heading', v_scene->>'int_ext',
           v_scene->>'time_of_day', st.id, (v_scene->>'eighths')::int, v_scene->'elements'
    from public.sets st
    where st.project_id = v_project and st.name = v_scene->>'set'
    returning id into v_scene_id;

    insert into public.scene_characters (project_id, scene_id, character_id)
    select v_project, v_scene_id, c.id
    from jsonb_array_elements_text(v_scene->'characters') n
    join public.characters c on c.project_id = v_project and c.name = n;
  end loop;

  return v_project;
end;
$$;

revoke execute on function public.create_project_with_breakdown(text, text, text, jsonb, text[], jsonb, text[], jsonb) from public, anon;
grant execute on function public.create_project_with_breakdown(text, text, text, jsonb, text[], jsonb, text[], jsonb) to authenticated;
