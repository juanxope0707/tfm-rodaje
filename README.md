# Del guion al rodaje

Trabajo de Fin de Máster del **Máster en Desarrollo con IA** (BIG School).

Herramienta gratuita y en español para cortos y producciones pequeñas: subes el guion y obtienes el
desglose por escenas, las localizaciones con sus días estimados, la lista de necesidades por
departamento, una propuesta de plan de rodaje y una hoja de rodaje para cada persona del equipo.

> Estado: en desarrollo. Ya está hecho el núcleo del dominio (lector de guiones, duración en octavos
> y propuesta de plan) con sus tests. La interfaz y el despliegue llegan en las siguientes fases.

## Documentación

- [Especificación](docs/ESPECIFICACION.md): problema, usuarios, historias de usuario y fases.
- [Diseño técnico](docs/DISENO-TECNICO.md): arquitectura, decisiones (ADR), modelo de datos,
  seguridad y estrategia de tests.

## Arquitectura en una línea

Capas con la regla de dependencias de Clean Architecture: un **dominio en TypeScript puro**
(cubierto al 100 % por tests) que no conoce ni Next.js, ni Supabase, ni la IA. La IA solo lee el
guion. El plan de rodaje lo calcula código determinista, testeable y gratis de recalcular.

## Stack

Next.js (App Router) · TypeScript estricto · Tailwind CSS · Supabase · Vitest · Vercel.

## Puesta en marcha

```bash
npm install
npm run dev             # http://localhost:3000
npm test                # tests
npm run test:coverage   # cobertura del dominio (mínimo 100 %)
npm run typecheck
npm run lint
```

## Licencia

Pendiente de definir.
