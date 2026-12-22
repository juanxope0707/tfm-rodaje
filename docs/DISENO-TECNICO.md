# Diseño técnico · Del guion al rodaje

> Estado: versión 1.0 · 17/12/2026 · Desarrolla la especificación (`ESPECIFICACION.md`).
> Formato de design doc del máster (bloque 018): contexto, decisiones con alternativas, diseño,
> riesgos y plan por fases. Las decisiones van como ADR numerados.

---

## 1. Arquitectura

Arquitectura por capas con la regla de dependencias de Clean Architecture: **las capas de dentro
no conocen a las de fuera**. El dominio es TypeScript puro, sin Next.js, sin Supabase y sin IA.

```mermaid
flowchart TB
  UI["Interfaz · Next.js App Router<br/>páginas, componentes, route handlers"] --> APP
  APP["Aplicación · casos de uso<br/>createProjectFromScript, savePlan, createCallLink..."] --> DOM
  INF["Infraestructura · adaptadores<br/>Supabase, OpenAI y Gemini, OpenStreetMap, PDF"] --> APP
  INF --> DOM
  DOM["Dominio · TypeScript puro<br/>guion, escenas, octavos, plan, necesidades, avisos"]
```

- **Dominio** (`src/domain`): modelos y reglas. Lector de Fountain, cálculo de octavos, propuesta
  de plan, deducción de necesidades, avisos. Sin dependencias externas. Cobertura 100 %.
- **Aplicación** (`src/application`): casos de uso que orquestan. Definen los **puertos**
  (interfaces) que necesitan: `ProjectRepository`, `NeedExtractor`, `PlanRepository`, `Geocoder`,
  `PdfReader`, `GeneradorImagenes`...
- **Infraestructura** (`src/infrastructure`): implementa los puertos. Es lo único que importa
  `@supabase/supabase-js` o los SDK de IA.
- **Interfaz** (`src/app`, `src/components`): Next.js. Llama a los casos de uso desde los route
  handlers y server actions. Las claves de API viven solo aquí, en servidor.

Lección aprendida del proyecto de referencia del máster (invoices-api): los casos de uso **no**
importan nada de infraestructura. Dependen de la interfaz del puerto, y la implementación se
inyecta.

```
src/
├── domain/            # puro, testeado al 100 %
├── application/       # casos de uso + puertos
├── infrastructure/    # supabase/, ia/, imagenes/, mapas/, pdf/
├── app/               # rutas de Next.js
└── components/
```

---

## 2. Decisiones (ADR)

### ADR-001 · Stack
- **Decisión:** Next.js (App Router) + TypeScript estricto + Tailwind CSS v4 + Supabase
  (PostgreSQL, Auth) + Vercel. Tests con Vitest.
- **Revisión 1.0:** no se ha usado Storage (las viñetas de los ejemplos son ficheros estáticos y el guion
  se guarda como texto) ni Playwright: las pantallas se prueban pintándolas en Vitest y en el navegador a
  mano (sección 5).
- **Por qué:** es el stack por defecto de mis proyectos personales, tiene capa gratuita en todo
  (restricción de coste cercano a cero) y Supabase da RLS para aislar a cada usuario.
- **Alternativas:** backend separado (Express o NestJS) + SPA. Más piezas que desplegar y
  mantener sin ganar nada para este tamaño.

### ADR-002 · La IA solo lee; el plan lo calcula código
- **Decisión:** la IA extrae del guion lo que dice (escenas, personajes, necesidades explícitas) y
  propone planos. La duración, la propuesta de plan, las necesidades deducidas por regla y los
  avisos son **funciones puras del dominio**.
- **Por qué:** el plan tiene que dar siempre el mismo resultado con los mismos datos, poder
  testearse a fondo y recalcularse gratis cada vez que el usuario mueve una escena.
- **Alternativa descartada:** pedir el plan entero a la IA. Resultados distintos en cada llamada,
  imposible de testear y con coste en cada cambio.

### ADR-003 · Fountain como formato de referencia y lector propio
- **Decisión:** el guion se convierte siempre al modelo de dominio a través de un lector de
  Fountain propio. Un PDF se pasa a texto y se normaliza al mismo modelo.
- **Por qué:** Fountain es texto plano y abierto, y su sintaxis cubre lo que necesitamos
  (encabezados, personajes, diálogos, acotaciones). Un lector propio pequeño y testeado se entiende
  y se controla mejor que una dependencia que hace mucho más.
- **Alcance del lector:** portada, encabezados de escena (también en español: INTERIOR, EXTERIOR,
  DÍA, NOCHE), personajes con extensiones (V.O., O.S., OFF, CONT'D, CONT.), diálogos, acotaciones,
  transiciones, notas `[[ ]]` y bloques ignorados `/* */`.
- **Coste proporcional al texto:** el guion lo escribe el usuario, así que el lector no usa expresiones
  regulares que puedan retroceder sobre él (ReDoS, CWE-1333). Notas, números de escena y extensiones se
  buscan recorriendo el texto una vez; un test lee textos preparados de 100 000 caracteres.

### ADR-004 · Duración en octavos de página, estimada
- **Decisión:** la duración de cada escena se estima simulando la maqueta estándar de guion
  (Courier 12): acción a 61 caracteres por línea, diálogo a 35, acotación a 30 y 55 líneas por
  página. Se redondea a octavos con un mínimo de 1/8.
- **Por qué:** es la unidad del oficio y la base del cálculo de días.
- **Límite conocido:** es una estimación. En un PDF real se puede contrastar con las páginas del
  documento. Se documenta en el README.

### ADR-005 · Proveedores de IA detrás de puertos
- **Decisión:** dos puertos, `NeedExtractor` (texto) y `GeneradorImagenes` (imágenes).
  - Texto: OpenAI lee las necesidades explícitas, con salida estructurada que se valida con Zod antes de
    usarla (ADR-018). El desglose no usa IA: lo hace el lector de Fountain del dominio (ADR-003).
  - Imágenes: `GeneradorImagenes` (`src/application/storyboard.ts`) con dos adaptadores, OpenAI
    (`gpt-image-2`) y Gemini (`gemini-2.5-flash-image`), los dos con imágenes de referencia. Primero se
    dibuja una ficha por personaje y luego cada viñeta lleva las fichas de quien sale, para que los
    personajes se parezcan en todas. Los modelos se cambian con `OPENAI_IMAGE_MODEL` y `GEMINI_IMAGE_MODEL`.
  - Si el proveedor rechaza o falla, la viñeta guarda el motivo y se enseña (RF-16); el resto sigue.
  - El storyboard del proyecto de ejemplo se dibuja una vez con `npm run storyboard:ejemplo` y las
    imágenes se sirven como ficheros estáticos: visitar el ejemplo no gasta nada.
- **Por qué:** cambiar de proveedor no toca ni el dominio ni los casos de uso. En los tests se usan
  dobles de los puertos y no se gasta nada.
- **Pendiente:** confirmar el precio por imagen de cada proveedor al usarlo en proyectos reales.

### ADR-006 · Enlaces de hoja de rodaje
- **Decisión:** cada persona recibe un enlace con un token aleatorio de 128 bits. En la base de
  datos se guarda solo su hash. El enlace caduca después de la última jornada y se puede revocar.
- **Por qué:** la hoja se ve sin cuenta (RF-11), así que el token es la única barrera. No debe
  poder adivinarse ni servir si alguien roba la base de datos.
- **Acceso:** la ruta pública de la hoja lee en servidor y devuelve solo los datos de esa persona.

### ADR-007 · Trabajos largos en segundo plano
- **Estado:** aplazada en la versión 1.0. El desglose resultó ser código puro y tarda milisegundos, la
  lectura con IA va en tandas de 25 escenas dentro de una petición (ADR-018) y el storyboard solo se
  dibuja con un script para los ejemplos (ADR-005). La tabla `jobs` existe, con RLS, pero no se usa todavía;
  hará falta cuando el storyboard se dibuje bajo demanda en los proyectos propios.
- **Decisión:** el desglose y la generación de imágenes se registran como trabajos (`jobs`) y se
  procesan por partes (escena a escena). La interfaz consulta el progreso.
- **Por qué:** un guion de 30 páginas o diez viñetas no caben en una sola petición con los límites
  de tiempo de las funciones de Vercel, y el usuario tiene que ver que avanza (RNF-01).

### ADR-008 · Sistema visual: cristal líquido con los colores de Juan Paraíso
- **Estado:** sustituida por ADR-013.
- **Decisión:** superficies de cristal translúcido (desenfoque, saturación y brillo en el canto)
  sobre un fondo fijo de manchas cian y azul. Paleta del logo de Juan Paraíso: degradado
  `#00BEFF` → `#0080FF`. Modo claro y oscuro con los mismos tokens CSS; claro luminoso sobre un
  lienzo gris azulado y oscuro sobrio, casi opaco, con el color solo en la acción principal, la
  pestaña activa y los estados. Tipografía única: Plus Jakarta Sans. Sin librería de componentes:
  las piezas son pocas y propias (Tailwind 4 + utilidades `superficie`, `vidrio`, `vidrio-acento`).
- **Logo:** claqueta abierta cuyo cuerpo es una página de guion, en SVG propio sobre el mismo
  degradado (`components/logo.tsx` y `app/icon.svg` para la pestaña). Vectorial: nítido de 16 px
  a cualquier tamaño y sin dependencias.
- **Tema sin parpadeo:** un script en línea en `<head>` pone la clase `dark` antes de pintar, a
  partir de `localStorage` o de la preferencia del sistema (guía de Next 16, *Preventing flash*).
- **Por qué:** una sola definición de tokens hace que cada pantalla nueva salga ya en el estilo, y
  el modo oscuro es el habitual en posproducción y rodaje nocturno.

### ADR-009 · La demo funciona sin variables de entorno
- **Decisión:** la demo (RF-17) se calcula en el servidor con las funciones puras del dominio a
  partir de un guion de ejemplo propio incluido en el repositorio. No llama a Supabase ni a la IA.
- **Por qué:** quien clone el repositorio ve la app funcionando con `npm run dev` y nada más, y la
  demo pública no gasta cupo de IA. Lo que necesita IA (necesidades sugeridas, storyboard) se
  añadirá a la demo como datos generados una vez y guardados.

### ADR-010 · El inicio es el selector de proyectos; cuenta con correo y contraseña
- **Decisión:** la página de inicio no es una portada: es la lista de proyectos. Primero la tarjeta
  «Nuevo proyecto» (subir el guion o pegarlo), luego los proyectos del usuario y al final los cortos
  de ejemplo (ADR-012). Cada ejemplo es una tarjeta más y se abre sin cuenta (ADR-009). Sin sesión,
  la lista solo tiene «Nuevo proyecto» y los ejemplos; la cuenta se pide al crear el primer proyecto.
- **Acceso:** Supabase Auth con correo y contraseña (mínimo 8 caracteres). El proxy refresca la
  sesión y manda `/proyectos/*` a `/entrar?siguiente=…`; cada acción de servidor vuelve a comprobar
  la sesión junto a los datos, porque el proxy no es la única barrera. El destino `siguiente` solo
  admite rutas internas (sin redirecciones abiertas) y los errores de acceso son genéricos.
- **Sin confirmar el correo, de momento:** el plan gratuito de Supabase envía 2 correos por hora y
  bloquearía al tribunal. Antes de abrir la app al público se activa la confirmación con un SMTP
  propio (riesgo anotado en la sección 4).
- **Guardar de una vez:** el proyecto, el guion y su desglose (lugares, localizaciones, personajes y
  escenas) se guardan con una sola función `create_project_with_breakdown`, en una transacción y
  con `security invoker`: se aplica la RLS del usuario y no queda nunca un proyecto a medias.
  `npm run check:rls` comprueba que el proyecto queda a nombre de quien lo crea y que sin sesión no
  se puede llamar.
- **Por qué:** quien entra quiere seguir con su rodaje o empezar otro; la demo sigue a un clic.

### ADR-011 · Prototipo navegable antes de construir cada sección
- **Decisión:** el proyecto de ejemplo es un espacio de trabajo completo (resumen, guion marcado,
  desglose por departamentos, plan en tiras, localizaciones, reparto y equipo, hojas de rodaje y
  storyboard) con datos escritos a mano en `src/content/ejemplos/<slug>/`. Se aprueba así cómo se
  ve y cómo se usa; después cada sección se construye de verdad (dominio con TDD, IA detrás de
  puertos, Supabase) y los proyectos guardados usan las mismas pantallas.
- **Plan en tiras:** colores del plan de rodaje clásico (interior día blanco, exterior día amarillo,
  interior noche azul, exterior noche verde) y números de reparto. Se arrastran entre jornadas o se
  mueven con un selector, que es la alternativa accesible al arrastre.
- **Por qué:** la primera versión resolvía bien el cálculo pero no parecía una herramienta de
  producción. Ver las pantallas antes evita construir lo que no sirve.

### ADR-012 · Dos proyectos de ejemplo con los datos separados por proyecto
- **Decisión:** hay dos ejemplos, «Marea baja» (corto grande: menores, un perro, agua y noche) y
  «El último tranvía» (corto pequeño: tres intérpretes y un tranvía prestado). Cada uno vive en
  `src/content/ejemplos/<slug>/` (guion, análisis, producción, presupuesto, personajes y viñetas) y
  se describe con el tipo `ProyectoEjemplo`. Las pantallas no importan datos de un ejemplo concreto:
  reciben el slug y piden sus consultas a `consultas(slug)`.
- **Rutas:** `/proyectos/ejemplo/[slug]`, con `generateStaticParams` en el layout: los dos se
  construyen enteros al compilar y un slug que no existe da 404. `/demo` y `/proyectos/ejemplo`
  llevan a Marea baja.
- **Navegador:** lo que se marca o se cambia en un ejemplo se guarda con el slug delante de la clave
  (`<slug>:conseguidas`, `<slug>:presupuesto`), así que un ejemplo no pisa al otro.
- **Integridad:** como los datos se escriben a mano, un test comprueba que cada necesidad, aparición,
  plano, sitio y línea del presupuesto apunta a algo que existe en su guion, y que cada cita está
  literalmente en el texto de su escena. El guion del tranvía es además el guion fijo de los tests
  del lector.
- **Por qué:** con un solo ejemplo, las pantallas acababan escritas para ese corto. El segundo, muy
  distinto, demuestra que funcionan con cualquier guion y prepara el paso a los proyectos guardados.

### ADR-013 · Sistema visual: la claqueta
- **Decisión:** el diseño sale de la claqueta. Claqueta negra de serie (`#0b0b0b`, texto `#ececea`)
  y claqueta blanca como modo claro. Un solo color, el rojo de grabar (`--rec`), para la acción
  principal, la sección activa y lo que pide atención. Paneles planos y rectos, con una línea fina,
  sin cristal, sin sombras y sin degradados. Las franjas diagonales de la claqueta marcan la cabecera
  y cada proyecto, que se presenta como su pizarra (producción, dirección, formato y fechas en casillas).
- **Letra:** Barlow Condensed en mayúsculas para los rótulos, Barlow para el texto y JetBrains Mono
  para etiquetas y números, como un código de tiempo.
- **Aberración cromática:** los títulos grandes llevan los canales rojo y azul desplazados (en `em`,
  para que crezca con el tamaño) y un glitch breve al pasar el ratón. Nunca en el texto de lectura, y
  el glitch se quita con `prefers-reduced-motion`.
- **Lo que no cambia:** los colores de las tiras del plan de rodaje (interior y exterior, día y noche)
  y los de cada departamento, porque son del oficio y dan información.
- **Cómo:** todo va en los tokens y utilidades de `globals.css` (`superficie`, `vidrio`, `titular`,
  `etiqueta`, `franjas`, `aberracion`, `glitch`), así que las pantallas heredan el estilo sin tocarlas
  una a una. Logo nuevo: una claqueta en blanco y negro con el piloto rojo.
- **Por qué:** con el cristal y el degradado cian, la app se parecía a cualquier otra. La claqueta es
  del cine y se reconoce a primera vista.

### ADR-014 · Los proyectos guardados usan el espacio de trabajo de los ejemplos
- **Decisión:** `/proyectos/[id]` tiene la misma pizarra, el mismo menú y las mismas pantallas que los
  ejemplos (ADR-011). Un proyecto guardado se convierte a la forma de un ejemplo con
  `espacioDeProyecto` (`components/proyecto/proyecto-guardado.ts`): el desglose y el plan se recalculan
  con el dominio (ADR-002), las necesidades salen de la base de datos (ADR-016) y lo que aún no se guarda
  (reparto, equipo, storyboard y presupuesto) queda vacío; los sitios reales se editan en su pantalla (ADR-019)
  y el plan, con sus fechas, en la suya (ADR-020). El equipo y los enlaces de hoja se gestionan en la
  pantalla de hojas (ADR-022). Las pantallas reciben los datos del
  proyecto, no un slug, y piden sus consultas a `consultasDe(proyecto)`, así que no saben de dónde salen.
- **Secciones:** resumen, guion, desglose, plan, localizaciones y hojas. Equipo, presupuesto y
  storyboard no salen en el menú hasta que tengan datos guardados.
- **Vacío y explicado:** cada pantalla dice qué falta y dónde aparecerá (sin necesidades, sin fechas,
  sin hojas), nunca rellena con datos de ejemplo.
- **Lectura:** el layout y la página piden el proyecto a la vez; `cache` de React hace una sola
  lectura por petición. Todo va dentro de `Suspense` porque depende de la sesión (`cacheComponents`).
  Si la RLS no deja verlo, 404.
- **Por qué:** una sola versión de cada pantalla. Lo que se construya para un proyecto real lo ven
  también los ejemplos, y al revés.

### ADR-015 · Guion en PDF: se lee el texto con su posición y se pasa a Fountain
- **Decisión:** un PDF se convierte a Fountain y entra por el mismo lector que el resto (ADR-003). Tres
  piezas: `pdfToFountain` en el dominio (`domain/pdf-layout.ts`, función pura) rehace las líneas con la
  posición de cada trozo de texto, quita números de página y avisos de continuación (CONTINÚA, MORE),
  deduce las líneas en blanco por el interlineado y distingue personaje de acción por la sangría; el
  puerto `PdfReader` y el caso de uso `scriptFromPdf` (`application/guion-pdf.ts`) hacen las comprobaciones;
  y el adaptador `LectorPdfUnpdf` (`infrastructure/pdf/unpdf.ts`) saca el texto con unpdf.
- **Comprobaciones, en este orden:** tamaño (5 MB), firma `%PDF-` en el contenido (no basta la
  extensión), que se pueda abrir (dañado o con contraseña), páginas (40, contadas antes de leer el
  texto) y que tenga texto: con menos de 20 letras por página es un escaneado y se rechaza explicando
  por qué, sin crear proyecto. El formulario avisa del tamaño antes de subir, y las Server Actions
  admiten 6 MB (`experimental.serverActions.bodySizeLimit`).
- **Portada:** si la primera página no tiene escenas y las demás sí, su primera línea es el título y la
  línea de "Guion de" o "Escrito por" da el autor.
- **Lo que no se intenta:** OCR de escaneados (otra dependencia pesada y errores en nombres y
  encabezados) ni leer negritas o subrayados. Se guarda el Fountain resultante, que es lo que se ve en
  la sección de guion.
- **Por qué unpdf:** lleva PDF.js sin dependencias nativas, funciona en Node y en Vercel, está
  mantenido y da cada trozo con sus coordenadas, que es lo que hace falta para la maqueta de guion.
- **Pruebas:** el dominio con páginas simuladas (100 %), el caso de uso con un doble del puerto y el
  adaptador con PDF reales que escribe `pdf-de-prueba.ts` (Courier 12, con portada y números de
  escena), así no se guardan PDF binarios en el repositorio.

### ADR-016 · Necesidades guardadas: la tabla del esquema inicial, añadir a mano y cuatro vistas
- **Decisión:** las necesidades de un proyecto guardado viven en `needs` (migración inicial), que ya
  tiene estado, responsable, origen, aceptación, cita y RLS: no hace falta migración nueva. Tres piezas:
  las vistas en el dominio (`domain/needs.ts`: por departamento, por localización y por jornada, con
  cuántas hay conseguidas), el puerto `NeedRepository` con sus casos de uso (`application/necesidades.ts`:
  añadir, marcar y quitar, validados con Zod) y el adaptador `RepositorioNecesidadesSupabase`.
- **Añadir a mano (RF-02):** el organizador añade en cada escena lo que el desglose no ha sacado. Se
  guarda como `explicita` sin cita: es un hecho que confirma el organizador, no una sugerencia que
  aceptar. La escena se comprueba contra las del proyecto (el caso de uso) y además la clave foránea
  compuesta impide colgarla de una escena ajena.
- **Pantalla:** el desglose es el mismo para ejemplos y proyectos guardados. Con acciones (las pasa la
  página del proyecto guardado) las marcas van a la base de datos con una acción de servidor que
  comprueba la sesión y llama a `refresh()`, y se ven al momento con `useOptimistic`; sin acciones (los
  ejemplos) siguen en el navegador. Las cuatro vistas (escena, departamento, localización y jornada)
  sirven para los dos.
- **Correspondencia:** las categorías de la tabla pasan a los departamentos del desglose clásico;
  iluminación va con efectos ("Efectos e iluminación") y se añade el departamento "Equipo especial".
  Las sugeridas aceptadas se enseñan como una necesidad más y las descartadas no (ADR-017).
- **Responsable:** la columna existe y se lee, pero se asigna cuando haya equipo guardado (RF-11).
- **Pruebas:** dominio al 100 %, casos de uso con un doble del puerto y `npm run check:rls` con cuatro
  casos más (B no ve, no marca, no borra y no cuelga necesidades de A).

### ADR-017 · Necesidades sugeridas por reglas: se recalculan y solo se guarda la decisión
- **Decisión:** las sugerencias de RF-04 salen de `suggestNeeds` (`domain/suggested-needs.ts`), una
  función pura que lee cada escena guardada. Seis reglas, como mucho una sugerencia por regla y escena:
  exterior de noche (focos y grupo electrógeno, por el encabezado), coche en marcha (soporte de cámara o
  rodaje remolcado), menores (tutor en el set y autorización), animales (adiestrador o cuidador), agua en
  exteriores (carcasa estanca y socorrista) y lluvia (lluvia artificial). Cada una lleva el motivo y,
  si sale del texto, la frase de la que sale.
- **Solo la acción:** las reglas leen la acción, que es lo que se ve y se rueda. Lo que se dice en un
  diálogo ("con esta mar no sale nadie") o en una voz en off no pide nada al rodaje. Las palabras se
  buscan enteras (marcha no es mar) y sin distinguir mayúsculas.
- **Pendientes sin guardar:** las sugerencias no se escriben en la base de datos al abrir el proyecto
  (leer no escribe). Se recalculan en cada visita y se quitan las que ya tienen en su escena una
  necesidad con el mismo texto (`pendingSuggestions`).
- **Aceptar y descartar:** las dos guardan una fila `sugerida` en `needs`, sin migración nueva.
  Aceptada (`accepted = true`) cuenta como cualquier otra necesidad y se marca "Sugerida" en el
  desglose; descartada (`accepted = false`) queda apuntada para que no vuelva a salir y no se enseña.
  El caso de uso `decideSuggestion` vuelve a calcular la sugerencia con el guion guardado: el navegador
  solo manda escena y regla, nunca el texto, y no se guarda dos veces.
- **Dónde salen:** en la vista por escena del desglose de un proyecto guardado, debajo de sus
  necesidades. Los ejemplos ya traen escritas a mano las suyas (ADR-012) y no las repiten.
- **Límites conocidos:** son palabras, no comprensión del texto: un menor que no se nombra con edad o
  con "niño" en la escena no se detecta, y "una piedra con forma de pájaro" sugiere un animal. Por eso
  son sugerencias y se descartan con un clic. La IA (RF-03) podrá añadir otras, también como sugerencia.
- **Pruebas:** reglas al 100 % con frases de cada caso y de los que no deben saltar, y el caso de uso
  con un doble del puerto (aceptar, descartar, no repetir y rechazar una regla o escena que no toca).

### ADR-018 · Necesidades explícitas con IA: solo se guarda lo que cita una frase real
- **Decisión:** el organizador pulsa "Leer el guion" en el desglose de un proyecto guardado. El caso de
  uso `extractExplicitNeeds` (`application/extraer-necesidades.ts`) manda las escenas al puerto
  `NeedExtractor`, valida la respuesta con Zod y pasa las candidatas a `acceptExtracted`
  (`domain/explicit-needs.ts`, 100 %), que se queda solo con las que citan una frase que existe de verdad
  en su escena (sin distinguir mayúsculas, espacios ni comillas tipográficas) y quita las repetidas. Las
  que pasan se guardan en `needs` como `explicita` con su `source_quote`, sin migración nueva.
- **Por qué `explicita` y no sugerencia:** la cita comprobada demuestra que el guion lo dice (RF-03), que
  es justo la diferencia con las sugeridas (ADR-017). Se ven como cualquier otra necesidad, con la frase
  al pasar por encima, y se quitan con un clic si no sirven.
- **Adaptador:** `ExtractorOpenAI` (`infrastructure/ia/openai.ts`) con `chat/completions` y salida
  estructurada estricta (`response_format.json_schema` sacado con `z.toJSONSchema` del mismo esquema Zod de la
  aplicación). Modelo `gpt-5.5`, cambiable con `OPENAI_TEXT_MODEL`. Si OpenAI falla, se niega, se corta o no da
  JSON, se lanza y no se guarda nada. Las instrucciones y el envoltorio del guion están en
  `infrastructure/ia/prompt.ts`, aparte del proveedor: cambiar de IA es cambiar solo el adaptador.
- **Por qué OpenAI y no Claude:** al principio el adaptador era de Claude. Se cambió para que toda la IA
  del producto (guion e imágenes) vaya con una sola cuenta y una sola clave, `OPENAI_API_KEY`. El puerto,
  el caso de uso, el dominio y sus tests no cambiaron.
- **Inyección de prompt (RNF-07, OWASP LLM01):** las instrucciones van solo en el mensaje de sistema; el guion va en el
  mensaje del usuario como JSON entre `<guion>` y `</guion>`, con `<` y `>` escapados para que ningún texto
  pueda cerrar la etiqueta; la IA no tiene herramientas; cada necesidad se valida una a una (categoría de
  la lista, longitudes, escena existente) y la cita se comprueba en el dominio. Lo peor que puede pasar es
  que se guarde una frase que sí está en el guion, a la vista y con su cita.
- **Referencias cortas:** a la IA se le manda el número de orden de cada escena, no su identificador; el
  caso de uso lo traduce. Así no puede apuntar a escenas de otro proyecto ni inventar identificadores.
- **Límite diario (RNF-03, OWASP LLM10):** cada lectura gasta una unidad de `consume_quota('guion', n)`
  (migración inicial) antes de llamar a la IA; `n` es `AI_DAILY_SCRIPT_LIMIT` (5 por defecto). Un guion
  largo se manda en tandas de 25 escenas y cuenta como una sola lectura; si una tanda falla, no se guarda
  nada a medias. Por eso cada lectura tiene un tope de 150 escenas y 150 000 caracteres: si el guion pasa,
  se explica sin gastar cupo ni llamar a la IA.
- **Sin clave:** si falta `OPENAI_API_KEY`, el botón explica que la lectura con IA no está activada y
  el resto del desglose funciona igual (ADR-009).
- **Límites conocidos:** una lectura es una llamada síncrona (ADR-007 queda para cuando los guiones lo
  pidan: con cortos cabe en el tiempo de una función). Si el organizador quita una necesidad de la IA y
  vuelve a leer el guion, puede volver a salir.
- **Pruebas:** el dominio al 100 % (citas que están, que no, en otra escena, vacías y repetidas), el caso
  de uso con dobles del puerto y del cupo (guiones que intentan dar órdenes, respuestas con categorías
  inventadas o campos de más, respuestas sin forma, tandas, límite diario y fallo a medias) y el adaptador
  con un cliente falso (petición sin herramientas, guion que intenta cerrar la etiqueta, negativas).

### ADR-019 · Localizaciones reales: sitios que agrupan decorados y mapa con OpenStreetMap
- **Decisión:** un sitio real (`places`) agrupa uno o varios decorados del guion (`sets`), como ya preveía
  la migración inicial: no hace falta migración nueva. En la pantalla de localizaciones de un proyecto
  guardado el organizador pone el nombre del sitio, su dirección y si está en la vía pública, y elige en
  cada decorado en qué sitio se rueda. Casos de uso `updatePlace` y `moveSet`
  (`application/localizaciones.ts`) con el puerto `PlaceRepository` y su adaptador de Supabase.
- **Juntar es mover (RF-05):** juntar "CASA DE ANA - COCINA" con "PISO DE LUIS" es mover el decorado al
  sitio del piso. Los días estimados y el plan ya agrupan por sitio (`estimateLocations` y
  `proposeSchedule`, ADR-002), así que se recalculan solos al volver a leer el proyecto. "Un sitio propio"
  lo separa en un sitio con su nombre. Los sitios que se quedan sin decorados no se borran: siguen en el
  selector para poder deshacer. Dos sitios del mismo proyecto no pueden llamarse igual, porque el desglose
  los agrupa por nombre.
- **Aviso de permiso (RF-05):** `permitNotice` (`domain/locations.ts`, 100 %). Solo los exteriores (también
  INT/EXT) pueden necesitar permiso. Si el organizador marca la vía pública, avisa del permiso del
  ayuntamiento; si no está marcada pero algún exterior se llama como una calle, una plaza, una playa o una
  parada, pide revisarlo. La app solo avisa: tramitar permisos queda fuera de alcance. Los ejemplos traen
  su estado de permiso escrito a mano y no usan el cálculo.
- **Mapa con OpenStreetMap, detrás de un puerto (RF-09):** el puerto `Geocoder` busca una dirección y
  devuelve su punto. El adaptador `GeocodificadorNominatim` (`infrastructure/mapas/openstreetmap.ts`) usa la
  búsqueda de Nominatim, gratis y sin clave, con un `User-Agent` que identifica la aplicación y un tiempo
  máximo. El mapa es el `iframe` de OpenStreetMap con el recuadro de `mapBox` (dominio) y el marcador, más un
  enlace para abrirlo aparte: sin librerías de mapas ni claves.
- **Política de uso de Nominatim:** como mucho una petición por segundo y guardar los resultados. Solo se
  busca cuando el organizador guarda una dirección nueva o que aún no tiene punto, y el punto se guarda en
  `places`: ver el mapa no llama a Nominatim. Si no la encuentra o no responde, la dirección se guarda sin
  punto y se explica; se puede volver a guardar más tarde.
- **Privacidad:** a OpenStreetMap solo llega la dirección del sitio de rodaje que escribe el organizador,
  nunca datos del equipo.
- **Alternativas:** Google Maps o Mapbox (piden clave y cuenta de pago a partir de un uso), y Leaflet con
  teselas propias (una dependencia más para lo mismo). Si hiciera falta más uso, se cambia el adaptador.
- **Pruebas:** dominio al 100 %, casos de uso con dobles de los dos puertos (sin punto, sin respuesta,
  nombres repetidos, decorados ajenos), el adaptador con un `fetch` falso, la pantalla pintada con un
  proyecto guardado y `npm run check:rls` con cuatro casos más (B no ve, no cambia ni mueve los sitios de A
  y no puede rodar su decorado en un sitio de A).

### ADR-020 · Plan ajustado y con fechas: se guarda entero y los avisos son del dominio
- **Decisión:** el organizador mueve las tiras entre jornadas, añade o quita jornadas y pone a cada una
  fecha, hora de citación y hora de fin; después guarda el plan entero de una vez. Se guarda en
  `shooting_days` y `day_scenes` (migración inicial), sin migración nueva. Mientras no se guarda, el plan es
  la propuesta del dominio (RF-07) y la pantalla lo dice.
- **Piezas:** `reconcilePlan`, `restHours`, `planWarnings` y `warningText` en el dominio
  (`domain/plan.ts`, 100 %); el puerto `PlanRepository` con `planOf`, `scheduleOf`, `warningScenesOf` y el
  caso de uso `savePlan` (`application/plan.ts`); el adaptador `RepositorioPlanSupabase`.
- **Guardar entero, no cada movimiento:** con el selector y el arrastre se prueban varias combinaciones
  mirando los avisos, y se guarda cuando cuadra. Una sola acción, una sola validación: cada escena del guion
  va una vez (no se pierde ninguna al mover tiras), fechas que existen, horas HH:MM y como mucho 60 jornadas.
  La luz de cada jornada (columna `light`) la calcula el caso de uso, no la manda el navegador.
- **El resto de pantallas siguen al plan (RF-08):** `espacioDeProyecto` cambia la propuesta por las jornadas
  guardadas (`scheduleOf`), así que el desglose por jornada y las hojas usan el plan del organizador. Si el
  guion tuviera escenas que no están en el plan guardado, `reconcilePlan` las pone en una jornada nueva al
  final, y quita las que ya no existen.
- **Avisos (RF-10), funciones puras que se recalculan en cada cambio:** jornada con escenas y sin fecha,
  localización sin dirección (con los sitios de ADR-019), descanso entre el fin de una jornada y la citación
  de la siguiente por debajo de `projects.min_rest_hours` (12 h por defecto; una jornada que acaba de
  madrugada termina al día siguiente, y dos jornadas que se pisan avisan de que se solapan), jornada que pasa
  del ritmo, menores en escenas de noche (con la regla de menores de ADR-017) e intérprete que viene un día por
  una sola escena. Este último es informativo y solo sale si esa persona tiene más escenas en otras jornadas:
  si solo tiene una en todo el guion no hay nada que agrupar. Las horas se cuentan en UTC sobre la fecha, sin
  husos ni cambios de hora: es una comprobación de descanso, no un calendario.
- **Ejemplos:** usan las mismas funciones de avisos con sus fechas y citaciones escritas a mano (sin hora de
  fin, así que no calculan el descanso, y sus menores ya van en sus necesidades escritas a mano); mover tiras
  en un ejemplo no se guarda.
- **Límite conocido:** guardar borra el plan anterior y escribe el nuevo en tres peticiones, sin
  transacción (una función en la base de datos pediría una migración). Si falla a medias, el proyecto se
  queda sin plan guardado, la pantalla vuelve a enseñar la propuesta y el error se explica; no quedan datos
  de otro proyecto ni escenas repetidas, porque las claves lo impiden.
- **Pruebas:** dominio al 100 %, el caso de uso con dobles de los puertos (escenas que faltan, repetidas o
  ajenas, fechas imposibles, horas no válidas, proyectos ajenos), la pantalla pintada con un plan guardado y
  `npm run check:rls` con cinco casos más (B no ve, no cambia ni vacía las jornadas de A, no mete escenas de A
  en las suyas y el plan de A sigue intacto).

### ADR-021 · Integración continua con GitHub Actions
- **Decisión:** cada push y cada pull request a `main` pasan por `.github/workflows/ci.yml`: `npm ci`,
  `next typegen`, lint, `tsc`, tests con cobertura (falla si el dominio baja del 100 %, RNF-04),
  `npm audit --audit-level=high` y `next build`. Un solo trabajo en Ubuntu con Node 24 y la caché de npm.
- **Sin claves en el CI:** los tests no llaman a servicios externos (los adaptadores se prueban con dobles o
  con respuestas grabadas) y la app compila y enseña los ejemplos sin variables de entorno (ADR-009). Así
  el CI no guarda secretos y un fork lo puede ejecutar igual.
- **`next typegen` antes de `tsc`:** en un clon limpio no existen los tipos de rutas (`PageProps`,
  `LayoutProps`) hasta que Next los genera; sin ese paso `tsc` falla aunque el código esté bien.
- **Fuera del CI:** `npm run check:rls` necesita la base remota y dos usuarios de prueba, así que se ejecuta a
  mano después de cada cambio de datos. Los tests de extremo a extremo quedan para cuando haya despliegue.
- **Permisos mínimos:** el flujo solo lee el repositorio (`permissions: contents: read`) y cancela la
  ejecución anterior de la misma rama.

### ADR-022 · Hoja de rodaje por persona con enlace
- **Decisión:** en la pantalla de hojas el organizador apunta al equipo (nombre, puesto y, si actúa, el
  personaje del guion), reparte las necesidades ("quién trae qué") y crea un enlace por persona. El enlace
  abre `/hoja/<token>`: una página pública, de solo lectura y lista para imprimir, con la hora de citación,
  el sitio con mapa, sus escenas y lo que le toca traer (RF-11). Sin tablas nuevas: `crew_members`,
  `call_links` y `needs.responsible_id` ya estaban en el esquema inicial (ADR-006). Una migración aparte da
  a la clave del servidor permiso de lectura, y solo de lectura, sobre las tablas que usa la hoja.
- **Qué ve cada persona (dominio, `domain/call-sheet.ts`, 100 %):** un intérprete ve las jornadas en las que
  sale su personaje y solo sus escenas; el equipo técnico ve todas las jornadas con escenas, enteras. "Te
  toca traer" son las necesidades que tiene asignadas en esas escenas; a un intérprete se le añaden el
  vestuario y el maquillaje de sus escenas aunque los lleve otra persona. Las sugerencias descartadas no salen.
- **El token:** 16 bytes de `crypto.randomBytes` en base64url (22 caracteres). Se guarda solo su SHA-256; el
  token en claro se enseña una vez, al crearlo, y no se puede recuperar: si se pierde, se crea otro. Un
  enlace nuevo revoca los anteriores de esa persona. Un token con otra forma no llega a buscarse.
- **Caducidad:** fin del día (UTC) una semana después de la última jornada con fecha. Por eso hace falta un
  plan guardado con fechas para compartir; la pantalla lo explica y el botón no se activa hasta entonces.
- **Lectura pública:** sin sesión no hay RLS que valga, así que la ruta usa la clave secreta del servidor
  (`SUPABASE_SECRET_KEY`, `server-only`). El caso de uso `openCallSheet` valida el token antes de leer nada,
  y todo lo demás se lee con los mismos repositorios de siempre, a los que se les pasa ese cliente, siempre
  filtrando por el proyecto del enlace. Un enlace que no existe, caducado o revocado enseña un mensaje sin
  ningún dato del proyecto. La página lleva `noindex` y `referrer: no-referrer` (el mapa de OpenStreetMap no
  recibe la URL con el token). Sin la clave, los enlaces se crean igual y la hoja dice que no está disponible.
- **Por qué no una función de base de datos con `security definer`:** pediría una migración y repetir en SQL
  lo que ya hace el dominio (qué jornadas y escenas le tocan a cada persona). Con la clave secreta en una
  sola ruta, la lógica vive en un único sitio y se prueba con dobles.
- **Pruebas:** dominio al 100 %, casos de uso con dobles (personajes inventados o repetidos, enlaces sin
  fechas, de otro proyecto, sustituidos, caducados y revocados, que el token en claro no se guarda), el
  servicio de tokens, la hoja y el panel pintados, y `npm run check:rls` con seis casos más (B no ve el
  equipo ni los enlaces de A, no revoca sus enlaces ni crea uno para su equipo, y sin sesión no se leen).
- **Límites conocidos:** RF-12 (cambios destacados desde la última vez) y RF-13 (hoja general en PDF) siguen
  fuera; la hoja de cada persona se imprime desde el navegador.

### ADR-023 · Usuario de prueba con un script que usa los casos de uso de la app
- **Decisión:** `npm run usuario:prueba` crea la cuenta de prueba que pide RF-18 y le deja el proyecto
  "Marea baja (proyecto de prueba)" con el guion del ejemplo y su equipo y reparto inventados. El caso de
  uso `prepareTestAccount` (`application/cuenta-prueba.ts`) da de alta la cuenta con el puerto
  `AccountAdmin`, entra con ella y llama a `createProjectFromScript` y `addCrewMember`, los mismos que usa la
  interfaz. Se puede repetir: si el proyecto ya está, no hace nada.
- **La clave secreta, solo para el alta:** es lo único que no puede hacer un usuario normal sin confirmar el
  correo. El proyecto y el equipo se guardan con la sesión del propio usuario, así que pasan por la RLS y por
  la función `create_project_with_breakdown` como cualquier proyecto (ADR-010). Si la cuenta ya existe no se
  cambia su contraseña: si no encaja, el script lo dice y no toca nada.
- **Nunca una persona real:** el correo tiene que ser de un dominio reservado para pruebas (`.test`,
  `.example`, `.invalid` o `example.com`, RFC 2606 y 6761). La contraseña se pasa por variable de entorno
  (`TEST_USER_PASSWORD`) y no está en el repositorio; el script no imprime claves.
- **Fuera de Next:** los adaptadores de Supabase llevan `import "server-only"`, que fuera de Next no existe.
  `scripts/tsconfig.json` lo resuelve al módulo vacío que trae Next y el script se lanza con
  `tsx --tsconfig scripts/tsconfig.json`; así reutiliza los repositorios en vez de copiarlos.
- **Pruebas:** el caso de uso con dobles en memoria (alta, repetición sin duplicados, dominios rechazados,
  contraseña corta, cuenta existente con otra contraseña, guion sin escenas y personajes que no salen).

### ADR-024 · Los ejemplos quedan fuera de la validación de navegación instantánea
- **Decisión:** el layout y las páginas de `/proyectos/ejemplo/[slug]` exportan `instant = false`. Con
  `cacheComponents`, `next dev` valida cada página como si su navegación tuviera que pintarse al instante y
  avisaba de que se leía `params` fuera de un `Suspense`.
- **Por qué no `Suspense`:** los ejemplos son estáticos de verdad: `generateStaticParams` da los dos slugs y
  `next build` los genera enteros (ADR-012), así que en producción la navegación ya sale de lo prerenderizado.
  Partir cada página en trozos con su `Suspense` solo para callar un aviso de desarrollo añadiría estados de
  carga que nunca se ven. `instant = false` solo apaga esa validación: la ruta se sigue prerenderizando igual.
- **Alcance:** solo los ejemplos. Los proyectos guardados (`/proyectos/[id]`) leen la sesión y siguen con sus
  `Suspense` y la validación por defecto.

### ADR-025 · Cabeceras de seguridad sin CSP de scripts
- **Decisión:** `next.config.ts` pone en todas las rutas una CSP con `frame-ancestors 'none'`,
  `object-src 'none'`, `base-uri 'self'` y `form-action 'self'`, y además `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` y una
  `Permissions-Policy` que apaga cámara, micrófono, ubicación y pagos. La hoja pública mantiene su
  `no-referrer` propio (ADR-022).
- **Por qué sin `script-src`:** una CSP de scripts estricta en Next 16 necesita un nonce por petición (lo que
  obliga a renderizar cada página en el momento y quita el prerenderizado de los ejemplos, ADR-012) o el
  SRI experimental. Para la versión 1.0 se cubre lo que no tiene coste: que nadie meta la app en un marco
  (clickjacking), plugins, cambiar la base de las URL o mandar un formulario a otra web. El mapa de
  OpenStreetMap sigue funcionando porque no se limita qué marcos carga la app, solo quién la carga a ella.
- **Siguiente paso:** probar el SRI de Next cuando deje de ser experimental y añadir `script-src`.

---

## 3. Modelo de datos

```mermaid
erDiagram
  projects ||--o| scripts : tiene
  projects ||--o{ scenes : tiene
  projects ||--o{ characters : tiene
  projects ||--o{ sets : tiene
  projects ||--o{ places : tiene
  projects ||--o{ needs : tiene
  projects ||--o{ shooting_days : tiene
  projects ||--o{ crew_members : tiene
  sets }o--o| places : "se rueda en"
  scenes }o--|| sets : ocurre
  scenes }o--o{ characters : aparecen
  needs }o--|| scenes : "sale de"
  shooting_days ||--o{ day_scenes : contiene
  crew_members ||--o{ call_links : recibe
  scenes ||--o{ shots : tiene
  characters ||--o| character_designs : tiene
  shots ||--o| storyboard_frames : tiene
```

- `sets`: localizaciones tal como las nombra el guion ("CASA DE ANA - COCINA").
- `places`: sitios reales con dirección y coordenadas. Varios `sets` pueden apuntar al mismo `place`.
- `needs`: categoría, descripción, origen (`explicita` o `sugerida`), estado, responsable y la frase
  del guion de la que sale.
- Además: `jobs` (trabajos en segundo plano, sin usar todavía: ADR-007) y `usage_counters` (límites de IA
  por usuario y día, con `consume_quota`).
- Todas las tablas llevan `project_id` y RLS: solo el dueño del proyecto lee y escribe.

---

## 4. Seguridad

| Riesgo | Medida |
|---|---|
| Acceso a proyectos ajenos | RLS en todas las tablas + test de acceso cruzado (RNF-06) |
| Subida de ficheros | Tipo comprobado por contenido (texto UTF-8 sin bytes binarios), no solo por extensión. Fountain: máximo 1 MB. PDF: firma `%PDF-`, 5 MB y 40 páginas contadas antes de leer el texto (ADR-015) |
| Cuentas sin confirmar el correo | Aceptado en desarrollo (ADR-010). Antes de abrir al público: confirmación con SMTP propio y límite de altas |
| Inyección de prompt en el guion (OWASP LLM01) | El guion va como dato delimitado, la IA no tiene herramientas, la salida se valida con Zod y nada de lo que devuelve se ejecuta |
| Consumo sin límites (OWASP LLM10) | Cuenta obligatoria para usar IA, contador diario por usuario y demo pregenerada |
| Fuga de claves | Claves solo en servidor, `.env.local` fuera del repo, `.env.example` documentado (RNF-05) |
| Enlaces de hoja | Token de 128 bits, hash SHA-256 en BD, caducidad y revocación (ADR-006). La hoja pública no se indexa ni manda el token en la cabecera Referer; la clave secreta solo se usa en esa ruta y filtrando por el proyecto del enlace (ADR-022) |
| Datos del equipo | Solo nombre, puesto y personaje: la app no pide teléfono ni correo (las columnas existen y no se usan). Si se añade el contacto, irá con aviso de privacidad |
| Redirección abierta tras entrar | `?siguiente=` se resuelve como URL y solo vale si se queda en el mismo origen (`app/entrar/destino.ts`, con test) |
| Configuración y cabeceras | CSP con `frame-ancestors`, `object-src`, `base-uri` y `form-action`, más `nosniff`, `Referrer-Policy` y `Permissions-Policy` en todas las rutas (ADR-025) |
| Cadena de suministro | `npm audit --audit-level=high` en el CI y `package-lock.json` con `npm ci` (ADR-021) |

---

## 5. Estrategia de tests

| Nivel | Qué | Herramienta |
|---|---|---|
| Unitarios | Dominio completo: lector de Fountain, octavos, plan, necesidades por regla, avisos. **100 %** | Vitest |
| Integración | Casos de uso con dobles de los puertos. RLS con dos usuarios contra la base remota (`npm run check:rls`) | Vitest y SQL |
| Pantallas | Componentes pintados con datos guardados y de ejemplo; la demo y la hoja, también en el navegador a mano | Vitest |
| IA | Guiones de prueba con desglose correcto conocido para medir aciertos | Vitest + fixtures |

---

## 6. Orden de construcción (MVP)

1. **Dominio:** lector de Fountain, octavos y propuesta de plan, con tests.
2. Proyecto en Supabase: esquema, RLS y autenticación.
3. Caso de uso **createProjectFromScript** con el lector de Fountain (y de PDF) del dominio.
4. Pantallas: desglose, localizaciones y necesidades.
5. Plan de rodaje: propuesta, ajuste y aterrizaje (fechas, horarios, direcciones).
6. Hojas de rodaje por persona con enlaces seguros.
7. Demo con un corto de ejemplo, despliegue y CI.
