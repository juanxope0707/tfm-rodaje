-- La hoja pública de rodaje (ADR-022) lee desde el servidor con la clave secreta. Esa clave se salta la
-- RLS, pero no los permisos de tabla: como el proyecto no concede permisos por defecto, sin esto la hoja
-- respondía "permission denied". Solo lectura y solo de las tablas que la hoja necesita.
grant select on
  public.projects, public.scripts, public.places, public.sets, public.scenes,
  public.characters, public.crew_members, public.needs,
  public.shooting_days, public.day_scenes, public.call_links
to service_role;
