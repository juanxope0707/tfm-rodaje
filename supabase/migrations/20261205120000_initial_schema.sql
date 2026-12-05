-- Esquema inicial del MVP (docs/DISENO-TECNICO.md, sección 3).
-- Reglas:
--   * Toda tabla hija lleva project_id y RLS: solo el dueño del proyecto lee y escribe (RNF-06).
--   * Las relaciones entre tablas hijas usan claves foráneas compuestas (id, project_id), para que
--     nadie pueda enlazar una fila suya con una escena o un sitio de otro proyecto. Las FK no
--     pasan por RLS, así que esta es la única forma de impedirlo en la base de datos.

-- ---------------------------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Proyectos
-- ---------------------------------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  -- Ritmo de rodaje en octavos de página por jornada (RF-07). 32 octavos = 4 páginas.
  eighths_per_day integer not null default 32 check (eighths_per_day between 1 and 400),
  max_locations_per_day integer not null default 2 check (max_locations_per_day between 1 and 10),
  -- Descanso mínimo entre jornadas, en horas (RF-10).
  min_rest_hours integer not null default 12 check (min_rest_hours between 0 and 24),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_owner_id_idx on public.projects (owner_id);

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

-- Comprueba si el usuario actual es el dueño del proyecto. security definer para que las
-- políticas de las tablas hijas no dependan de la RLS de projects; search_path vacío para que
-- no se pueda secuestrar con objetos de otro esquema.
create or replace function public.is_project_owner(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_project_id and p.owner_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_project_owner(uuid) from public, anon;
grant execute on function public.is_project_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Guion y desglose (bloque 1)
-- ---------------------------------------------------------------------------------------------

create table public.scripts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.projects (id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 255),
  format text not null check (format in ('fountain', 'pdf')),
  storage_path text,
  title_page jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Sitios reales: dirección y mapa (RF-05, RF-09).
create table public.places (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  address text check (char_length(address) <= 500),
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  is_public_road boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, project_id)
);

create index places_project_id_idx on public.places (project_id);

-- Localizaciones tal como las nombra el guion. Varias pueden ser el mismo sitio real.
create table public.sets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  place_id uuid,
  unique (project_id, name),
  unique (id, project_id),
  foreign key (place_id, project_id) references public.places (id, project_id) on delete set null (place_id)
);

create index sets_place_id_idx on public.sets (place_id, project_id);

create table public.scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  script_order integer not null check (script_order >= 1),
  scene_number text check (char_length(scene_number) <= 20),
  heading text not null check (char_length(heading) <= 300),
  int_ext text not null check (int_ext in ('INT', 'EXT', 'INT/EXT')),
  time_of_day text not null check (time_of_day in ('DIA', 'NOCHE', 'SIN_DEFINIR')),
  set_id uuid not null,
  eighths integer not null check (eighths >= 1),
  elements jsonb not null default '[]'::jsonb check (jsonb_typeof(elements) = 'array'),
  unique (project_id, script_order),
  unique (id, project_id),
  foreign key (set_id, project_id) references public.sets (id, project_id) on delete cascade
);

create index scenes_set_id_idx on public.scenes (set_id, project_id);

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  unique (project_id, name),
  unique (id, project_id)
);

create table public.scene_characters (
  project_id uuid not null references public.projects (id) on delete cascade,
  scene_id uuid not null,
  character_id uuid not null,
  speaks boolean not null default true,
  primary key (scene_id, character_id),
  foreign key (scene_id, project_id) references public.scenes (id, project_id) on delete cascade,
  foreign key (character_id, project_id) references public.characters (id, project_id) on delete cascade
);

create index scene_characters_character_idx on public.scene_characters (character_id, project_id);
create index scene_characters_project_idx on public.scene_characters (scene_id, project_id);

-- ---------------------------------------------------------------------------------------------
-- Equipo y reparto (bloque 3)
-- ---------------------------------------------------------------------------------------------

create table public.crew_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  role text not null check (char_length(role) between 1 and 100),
  department text check (char_length(department) <= 50),
  phone text check (char_length(phone) <= 30),
  email text check (char_length(email) <= 254),
  -- Si es actor o actriz, el personaje que interpreta.
  character_id uuid,
  created_at timestamptz not null default now(),
  unique (id, project_id),
  foreign key (character_id, project_id) references public.characters (id, project_id) on delete set null (character_id)
);

create index crew_members_project_id_idx on public.crew_members (project_id);
create index crew_members_character_idx on public.crew_members (character_id, project_id);

-- ---------------------------------------------------------------------------------------------
-- Necesidades (RF-03, RF-04, RF-06)
-- ---------------------------------------------------------------------------------------------

create table public.needs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  scene_id uuid not null,
  category text not null check (category in (
    'attrezzo', 'vestuario', 'maquillaje', 'vehiculos', 'animales',
    'figuracion', 'efectos', 'sonido', 'iluminacion', 'equipo'
  )),
  description text not null check (char_length(description) between 1 and 300),
  -- explicita: la dice el guion. sugerida: deducida por regla o por la IA.
  origin text not null check (origin in ('explicita', 'sugerida')),
  -- Las sugeridas no cuentan hasta que el organizador las acepta.
  accepted boolean not null default true,
  status text not null default 'pendiente' check (status in ('pendiente', 'conseguida')),
  responsible_id uuid,
  -- Frase del guion de la que sale (trazabilidad).
  source_quote text check (char_length(source_quote) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (scene_id, project_id) references public.scenes (id, project_id) on delete cascade,
  foreign key (responsible_id, project_id) references public.crew_members (id, project_id) on delete set null (responsible_id)
);

create index needs_scene_idx on public.needs (scene_id, project_id);
create index needs_responsible_idx on public.needs (responsible_id, project_id);
create index needs_project_category_idx on public.needs (project_id, category);

create trigger needs_set_updated_at
before update on public.needs
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------
-- Plan de rodaje (bloque 2)
-- ---------------------------------------------------------------------------------------------

create table public.shooting_days (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  day_number integer not null check (day_number >= 1),
  light text not null check (light in ('DIA', 'NOCHE')),
  shoot_date date,
  call_time time,
  wrap_time time,
  unique (project_id, day_number) deferrable initially deferred,
  unique (id, project_id)
);

create table public.day_scenes (
  project_id uuid not null references public.projects (id) on delete cascade,
  shooting_day_id uuid not null,
  scene_id uuid not null,
  position integer not null check (position >= 1),
  -- Una escena se rueda en una sola jornada.
  primary key (scene_id),
  unique (shooting_day_id, position) deferrable initially deferred,
  foreign key (shooting_day_id, project_id) references public.shooting_days (id, project_id) on delete cascade,
  foreign key (scene_id, project_id) references public.scenes (id, project_id) on delete cascade
);

create index day_scenes_scene_project_idx on public.day_scenes (scene_id, project_id);
create index day_scenes_day_project_idx on public.day_scenes (shooting_day_id, project_id);

-- ---------------------------------------------------------------------------------------------
-- Enlaces de hoja de rodaje (ADR-006)
-- ---------------------------------------------------------------------------------------------

create table public.call_links (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  crew_member_id uuid not null,
  -- Solo el hash SHA-256 del token. El token en claro no se guarda nunca.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (crew_member_id, project_id) references public.crew_members (id, project_id) on delete cascade
);

create index call_links_crew_idx on public.call_links (crew_member_id, project_id);

-- ---------------------------------------------------------------------------------------------
-- Trabajos en segundo plano (ADR-007) y límites de uso de IA (RNF-03)
-- ---------------------------------------------------------------------------------------------

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind text not null check (kind in ('desglose', 'planos', 'personaje', 'storyboard')),
  status text not null default 'pendiente' check (status in ('pendiente', 'en_curso', 'terminado', 'error')),
  progress integer not null default 0 check (progress >= 0),
  total integer not null default 0 check (total >= 0),
  error_message text check (char_length(error_message) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index jobs_project_id_idx on public.jobs (project_id);

create trigger jobs_set_updated_at
before update on public.jobs
for each row execute function public.set_updated_at();

create table public.usage_counters (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null default current_date,
  kind text not null check (kind in ('guion', 'imagen')),
  used integer not null default 0 check (used >= 0),
  primary key (user_id, usage_date, kind)
);

-- Consume una unidad del cupo diario de forma atómica. Devuelve false si ya no queda.
-- Es la única vía de escritura en usage_counters: los usuarios no pueden tocar la tabla.
create or replace function public.consume_quota(p_kind text, p_daily_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_used integer;
begin
  if v_user is null then
    raise exception 'Sin sesión';
  end if;
  if p_daily_limit < 1 then
    raise exception 'Límite no válido';
  end if;

  insert into public.usage_counters as uc (user_id, kind, used)
  values (v_user, p_kind, 1)
  on conflict (user_id, usage_date, kind)
  do update set used = uc.used + 1
  where uc.used < p_daily_limit
  returning used into v_used;

  return v_used is not null;
end;
$$;

revoke execute on function public.consume_quota(text, integer) from public, anon;
grant execute on function public.consume_quota(text, integer) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------------------------

alter table public.projects enable row level security;
alter table public.scripts enable row level security;
alter table public.places enable row level security;
alter table public.sets enable row level security;
alter table public.scenes enable row level security;
alter table public.characters enable row level security;
alter table public.scene_characters enable row level security;
alter table public.crew_members enable row level security;
alter table public.needs enable row level security;
alter table public.shooting_days enable row level security;
alter table public.day_scenes enable row level security;
alter table public.call_links enable row level security;
alter table public.jobs enable row level security;
alter table public.usage_counters enable row level security;

create policy "El dueño gestiona su proyecto" on public.projects
for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

-- Mismo criterio en todas las tablas hijas.
do $$
declare
  t text;
begin
  foreach t in array array[
    'scripts', 'places', 'sets', 'scenes', 'characters', 'scene_characters', 'crew_members',
    'needs', 'shooting_days', 'day_scenes', 'call_links', 'jobs'
  ]
  loop
    execute format(
      'create policy "El dueño del proyecto gestiona sus datos" on public.%I
         for all to authenticated
         using (public.is_project_owner(project_id))
         with check (public.is_project_owner(project_id))',
      t
    );
  end loop;
end;
$$;

-- Cada usuario ve su propio consumo, pero solo consume_quota puede escribir.
create policy "Cada usuario ve su consumo" on public.usage_counters
for select to authenticated
using (user_id = (select auth.uid()));

-- Permisos explícitos: el proyecto se crea sin "Grant API access to new tables automatically",
-- así que una tabla nueva no se expone hasta que una migración lo diga. Los revoke dejan el
-- mismo resultado aunque el proyecto sí concediera permisos por defecto.
-- Los visitantes sin sesión no acceden a ninguna tabla. La hoja de rodaje pública se sirve
-- desde el servidor tras validar el token (ADR-006).
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on
  public.projects, public.scripts, public.places, public.sets, public.scenes,
  public.characters, public.scene_characters, public.crew_members, public.needs,
  public.shooting_days, public.day_scenes, public.call_links, public.jobs
to authenticated;
-- Cada usuario ve su consumo, pero solo consume_quota (security definer) lo escribe.
grant select on public.usage_counters to authenticated;
