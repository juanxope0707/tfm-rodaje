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
```

## Convenciones

- Interfaz y textos de usuario en español. Código y commits en inglés, salvo el dominio del cine.
- Sin emojis en la UI: iconos SVG.
- Secretos en `.env.local`, documentados en `.env.example`.
- Antes de escribir código de Next.js, leer la guía en `node_modules/next/dist/docs/` (versión 16).
