# CLAUDE.md · tfm-rodaje

TFM del Máster en Desarrollo con IA (BIG School): **del guion al rodaje** para cortos y
producciones pequeñas. Repositorio público. Proyecto individual.

@AGENTS.md

## Documentos (fuente de verdad, se leen antes de tocar código)

- `docs/ESPECIFICACION.md`: qué hace la app. Historias de usuario RF-xx, requisitos RNF-xx y fases.
- `docs/DISENO-TECNICO.md`: cómo está hecha. Capas, ADR-xxx, modelo de datos, seguridad y tests.

Si un cambio contradice la especificación o un ADR, primero se actualiza el documento y luego el código.

## Método (el del máster)

Especificar → diseñar → test que falla → implementación → refactor → verificar contra la spec.
Nada de código sin su RF o ADR de referencia. Las decisiones nuevas van como ADR en el diseño técnico.

## Arquitectura

```
src/domain          TypeScript puro. Sin Next, sin Supabase, sin IA. Cobertura 100 % obligatoria.
src/application     Casos de uso y puertos (interfaces). No importa nada de infrastructure.
src/infrastructure  Adaptadores: Supabase, Claude, imágenes. Implementan los puertos.
src/app             Next.js App Router. Claves de API solo en servidor.
```

- Regla de dependencias: domain ← application ← infrastructure / app. Nunca al revés.
- La IA solo lee el guion y propone. El plan, los octavos y los avisos son funciones puras (ADR-002).
- Salidas de la IA siempre validadas con Zod antes de usarse. El guion es dato, nunca instrucción.

## Comandos

```bash
npm run dev             # servidor de desarrollo
npm test                # tests (Vitest)
npm run test:coverage   # cobertura; falla si el dominio baja del 100 %
npm run typecheck       # tsc --noEmit
npm run lint            # ESLint
npm run supabase -- <comando>   # CLI de Supabase con la cuenta PERSONAL (token en .env.supabase)
npm run check:rls       # prueba de aislamiento entre dos usuarios contra la base remota (no deja datos)
```

## Cuentas (proyecto personal, nunca las de Flownexion)

- GitHub: `juanxope0707`. El remoto y `credential.username` del repo ya fuerzan esa cuenta; no hace
  falta cambiar la cuenta activa de `gh`.
- Supabase: cuenta personal, vía `npm run supabase`, que lee `SUPABASE_ACCESS_TOKEN` de
  `.env.supabase`. No usar el conector MCP de Supabase en este proyecto: está en la cuenta de empresa.
  En este PC hay un `SUPABASE_ACCESS_TOKEN` global de empresa: por eso el script usa `dotenv -o`
  (el del fichero manda). Proyecto `tfm-rodaje`, ref `wavntwomoeyfgyhjecty`, organización `tfm`.
- Migraciones en remoto: `npm run supabase -- db push --remote -p <contraseña> --dry-run`, y sin
  `--dry-run` más `--yes` para aplicar. Después, `npm run check:rls`.
- El repo está conectado a la integración de GitHub de Supabase: lo que llegue a `main` en
  `supabase/migrations` se despliega solo. Las migraciones se aplican y prueban antes del push.

## Convenciones

- **Commits con sentido.** El historial lo puede revisar el tribunal: un commit por bloque terminado
  (una funcionalidad, una pantalla, una decisión), nunca por un botón o un color.

- Interfaz y textos de usuario en español. Código y commits en inglés, salvo el dominio del cine.
- Sin emojis en la UI: iconos SVG.
- Secretos en `.env.local`, documentados en `.env.example`.
- Antes de escribir código de Next.js, leer la guía en `node_modules/next/dist/docs/` (versión 16).
