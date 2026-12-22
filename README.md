# Del guion al rodaje

Trabajo de Fin de Máster del **Máster en Desarrollo con IA** (BIG School).

Herramienta gratuita y en español para cortos y producciones pequeñas. Subes el guion y obtienes el
desglose por escenas, las localizaciones con sus días estimados, la lista de necesidades por departamento,
una propuesta de plan de rodaje y una hoja de rodaje para cada persona del equipo, que la abre en el móvil
sin crear cuenta.

**App publicada:** [tfm-rodaje.vercel.app](https://tfm-rodaje.vercel.app). Los dos cortos de ejemplo se abren sin cuenta.

**Presentación:** [slides en PDF](docs/slides.pdf).

## El problema

En un corto, la misma persona dirige, produce y hace de ayudante de dirección. Con el guion terminado le
toca desglosarlo a mano, calcular cuántos días hacen falta, conseguir todo prestado y avisar a cada persona
de dónde y a qué hora tiene que estar. Las herramientas que lo hacen son de pago, en inglés y pensadas para
producciones grandes. La propuesta: **del guion al rodaje en una tarde**.

## Qué hace

| | Funcionalidad | Requisito |
|---|---|---|
| Guion | Sube el guion en **Fountain** o en **PDF con texto** (exportado de Final Draft, Fade In, WriterDuet...). Un PDF escaneado se rechaza explicando por qué | RF-01 |
| Desglose | Escenas con número, interior o exterior, día o noche, localización, personajes y duración en **octavos de página** | RF-02 |
| Necesidades | Lo que el guion nombra lo lee **OpenAI** y solo se guarda si cita una frase real de su escena. Lo que el guion no dice pero el rodaje exige (noche exterior, coche en marcha, menores, animales, agua, lluvia) lo sugieren **reglas en código**. Estado, responsable y vistas por departamento, localización y jornada | RF-03, RF-04, RF-06 |
| Localizaciones | Decorados agrupados en sitios reales, con dirección y **mapa de OpenStreetMap**, y aviso de permiso en la vía pública | RF-05 |
| Plan de rodaje | Propuesta **determinista** por localización y día o noche; mover escenas entre jornadas, fechas, citación y fin. Avisos: jornada sin fecha, sitio sin dirección, descanso corto, ritmo, menores de noche | RF-07 a RF-10 |
| Hojas de rodaje | Un **enlace por persona**, revocable y con caducidad, con su citación, el sitio con mapa, sus escenas y lo que le toca traer. Lista para imprimir | RF-11 |
| Storyboard | Fichas de personaje y una viñeta por plano en estilo boceto, con OpenAI o Gemini | RF-14 a RF-16 |
| Demo | Dos cortos de ejemplo completos (**Marea baja** y **El último tranvía**) que se abren sin cuenta, también con presupuesto y storyboard | RF-17 |

Lo que queda fuera a propósito (presupuesto contable, partes diarios, disponibilidad de actores, permisos)
está en la sección 3 de la [especificación](docs/ESPECIFICACION.md).

## Cómo está hecha

```mermaid
flowchart TB
  UI["Interfaz · Next.js App Router<br/>páginas, server actions"] --> APP
  APP["Aplicación · casos de uso y puertos"] --> DOM
  INF["Infraestructura · Supabase,<br/>OpenAI y Gemini, OpenStreetMap, PDF"] --> APP
  DOM["Dominio · TypeScript puro<br/>lector de Fountain, octavos, plan, avisos, reglas"]
```

- **Clean Architecture:** el dominio no conoce ni Next.js, ni Supabase, ni la IA, y tiene **100 % de
  cobertura** (el CI falla si baja). Los casos de uso solo hablan con puertos; los adaptadores se inyectan.
- **La IA solo lee (ADR-002):** el plan, los octavos y los avisos son funciones puras, testeables y gratis
  de recalcular. Lo que devuelve la IA se valida con Zod y el guion va siempre como dato, nunca como
  instrucción (OWASP LLM01).
- **Seguridad:** RLS en todas las tablas con una prueba de acceso cruzado entre dos usuarios
  (`npm run check:rls`), claves solo en el servidor, límite diario de uso de IA por usuario y tokens de las
  hojas guardados solo como hash. Repaso del OWASP Top 10 en la sección 4 del diseño técnico: cabeceras de
  seguridad (ADR-025) y vuelta tras entrar limitada a rutas propias.
- **Método:** especificación primero (SDD), TDD y una decisión de arquitectura (ADR) por cada cambio
  importante. Todo está en [docs/](docs/).

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript estricto · Tailwind CSS 4 · Supabase
(PostgreSQL, Auth, RLS) · OpenAI para leer el guion · OpenAI y Gemini para imágenes · OpenStreetMap ·
Zod · Vitest · GitHub Actions · Vercel.

## Estructura

```
src/
├── domain/            TypeScript puro: guion, octavos, plan, necesidades, localizaciones, hojas (100 %)
├── application/       Casos de uso y puertos (interfaces)
├── infrastructure/    Adaptadores: supabase/, ia/, imagenes/, mapas/, pdf/
├── app/               Rutas de Next.js: inicio, entrar, proyectos, ejemplos y la hoja pública
├── components/        Componentes de la interfaz
└── content/ejemplos/  Los dos cortos de ejemplo: guion, producción, presupuesto y storyboard
supabase/
├── migrations/        Esquema, RLS y funciones
└── checks/            Prueba de aislamiento entre usuarios
scripts/               Usuario de prueba, storyboard de los ejemplos, prueba de RLS y logo
docs/                  Especificación y diseño técnico con los ADR
```

## Puesta en marcha

Requisitos: Node.js 24 y npm.

```bash
npm install
npm run dev             # http://localhost:3000
```

Sin variables de entorno ya funcionan los dos ejemplos (ADR-009). Para crear proyectos propios, copia
`.env.example` a `.env.local` y rellena al menos `NEXT_PUBLIC_SUPABASE_URL` y
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Cada variable está explicada en `.env.example`:

| Variable | Para qué | Si falta |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Cuentas y proyectos guardados | Solo los ejemplos |
| `SUPABASE_SECRET_KEY` | Hoja pública de cada persona y alta del usuario de prueba | La hoja dice que no está disponible |
| `OPENAI_API_KEY` | Leer las necesidades del guion y dibujar el storyboard | El botón de leer lo explica; se ven las viñetas ya dibujadas de los ejemplos |
| `GEMINI_API_KEY` | Alternativa a OpenAI para dibujar el storyboard | Se usa OpenAI |

La base de datos se crea con las migraciones de `supabase/migrations` (`npx supabase db push`).

### Comandos

```bash
npm test                 # tests (Vitest)
npm run test:coverage    # cobertura; falla si el dominio baja del 100 %
npm run typecheck        # tsc --noEmit
npm run lint             # ESLint
npm run check:rls        # aislamiento entre dos usuarios contra la base remota (no deja datos)
npm run usuario:prueba   # crea el usuario de prueba con datos inventados
npm run storyboard:ejemplo   # dibuja las viñetas que falten de los ejemplos
```

## Usuario de prueba

Para probar la parte con cuenta (subir un guion, guardar necesidades, plan, localizaciones y hojas):

- **Correo:** `tribunal@tfm-rodaje.test`
- **Contraseña:** la que figura en la entrega del TFM (no se guarda en el repositorio).

Ya tiene un proyecto, "Marea baja (proyecto de prueba)", con el guion de ejemplo y un equipo y reparto
inventados. Todos los datos son ficticios. Para crearlo en otra base de datos:

```bash
TEST_USER_EMAIL=tribunal@tfm-rodaje.test TEST_USER_PASSWORD=<la que elijas> npm run usuario:prueba
```

El script solo admite correos de dominios reservados para pruebas (`.test`, `.example`...), se puede repetir
sin duplicar nada y guarda el proyecto con la sesión del propio usuario, así que pasa por la RLS (ADR-023).

## Despliegue

En Vercel, importando el repositorio: no necesita configuración de build. `vercel.json` pone las funciones en
Dublín, junto a la base de datos (Irlanda). Hay que poner cuatro variables en el proyecto de Vercel:
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` y `OPENAI_API_KEY`. Las
dos últimas son secretas: solo en el entorno *Production*, nunca en *Preview*, porque el repositorio es público.
Después se añade la URL de producción en Supabase, en *Authentication > URL Configuration*. Cada push a `main` pasa
antes por el CI de GitHub Actions: lint, tipos, tests con cobertura, auditoría de dependencias y build
(ADR-021).

## Cómo se ha construido con IA

- **Especificación primero (SDD):** [docs/ESPECIFICACION.md](docs/ESPECIFICACION.md) con historias de usuario,
  criterios DADO / CUANDO / ENTONCES y prioridad MoSCoW, y [docs/DISENO-TECNICO.md](docs/DISENO-TECNICO.md) con
  cada decisión como ADR antes de escribir el código que la implementa.
- **Reglas para el agente:** [CLAUDE.md](CLAUDE.md) y [AGENTS.md](AGENTS.md) fijan la arquitectura, la regla de
  dependencias, los comandos y las convenciones, y obligan a leer la guía de Next.js 16 que viene con el
  paquete antes de tocar código de Next (cambia mucho respecto a versiones anteriores).
- **TDD con el agente:** el test que falla va primero; el dominio se escribe hasta cubrirlo al 100 % y los
  casos de uso se prueban con dobles de los puertos.
- **Prototipo antes que funcionalidad:** cada sección se aprobó como pantalla navegable con datos de ejemplo
  y después se construyó de verdad (ADR-011).
- **Verificación:** antes de cada commit, tipos, lint, tests con cobertura y build; el CI repite lo mismo en
  cada push. Un commit por pieza terminada y en verde.

## Calidad

- 403 tests en Vitest; el dominio, al 100 % de líneas, ramas y funciones.
- Prueba de RLS con dos usuarios contra la base real: nadie ve ni toca los proyectos, el equipo, los
  enlaces o las necesidades de otro.
- Tests de inyección de prompt con guiones que intentan dar órdenes a la IA (RNF-07).

## Documentación

- [Especificación](docs/ESPECIFICACION.md): problema, usuarios, historias de usuario con criterios DADO /
  CUANDO / ENTONCES, requisitos no funcionales, fases y riesgos.
- [Diseño técnico](docs/DISENO-TECNICO.md): arquitectura, 25 decisiones (ADR), modelo de datos, seguridad y
  estrategia de tests.

## Siguientes pasos

- Lista de planos editable y storyboard bajo demanda en los proyectos propios (hoy, en los ejemplos).
- Corregir a mano el encabezado y los personajes de una escena (RF-02; hoy se corrigen necesidades, sitios y plan).
- Cambios destacados en la hoja de cada persona (RF-12) y hoja general en PDF (RF-13).
- Confirmación del correo con un SMTP propio antes de abrir la app al público.
- Importar Final Draft (`.fdx`).
