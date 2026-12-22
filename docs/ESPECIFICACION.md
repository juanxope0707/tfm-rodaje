# Especificación · Del guion al rodaje (TFM)

> Estado: versión 1.0 · 17/12/2026 (primer borrador: 05/12/2026).
> Formato según el máster (bloque 018 Requisitos y 019 SDD): historias de usuario, criterios
> DADO / CUANDO / ENTONCES, prioridad MoSCoW. Esta especificación es la fuente de verdad del proyecto.

---

## 1. Problema

En un corto o en una producción pequeña, la misma persona dirige, produce y hace de ayudante de
dirección. Con el guion terminado le toca, a mano y en hojas sueltas:

- desglosar escena por escena qué personajes, localizaciones y objetos hacen falta,
- calcular cuántos días de rodaje necesita y en qué orden rodar,
- conseguir todo prestado o traído por alguien del equipo,
- mandar a cada persona dónde y a qué hora tiene que estar, y avisar cuando algo cambia.

Las herramientas que hacen esto (StudioBinder, Movie Magic) son de pago, en inglés y pensadas para
producciones grandes.

**Propuesta:** del guion al rodaje en una tarde. Gratis, en español, para cortos y producciones
pequeñas.

## 2. Usuarios

| Usuario | Quién es | Qué necesita |
|---|---|---|
| **Organizador** | Filmmaker, estudiante de cine o productor de un equipo de 3 a 20 personas. A menudo dirige y produce a la vez | Pasar del guion a un plan de rodaje y a la lista de cosas que conseguir sin hacerlo a mano |
| **Miembro del equipo o del reparto** | Amigos, técnicos, actores, muchas veces sin cobrar | Saber dónde, cuándo y qué traer, desde el móvil, sin crear cuenta |

Escala de diseño: guiones de 5 a 30 páginas y rodajes de 1 a 5 días.

## 3. Objetivos y no objetivos

**Objetivos**
- Convertir un guion en un borrador de producción (escenas, localizaciones, días, necesidades)
  que el organizador solo tenga que revisar y aterrizar.
- Que cada persona del equipo reciba solo lo suyo, en el móvil.
- Ayudar a visualizar la película con lista de planos y storyboard sencillo.

**No objetivos** (fuera de alcance, se documentan en el README como siguientes pasos)
- Presupuesto y contabilidad.
- Partes de rodaje diarios.
- Gestión de disponibilidad de actores.
- Tramitar permisos de rodaje (solo se avisa de que pueden hacer falta).
- Producciones grandes: varias unidades, sindicatos, roles y permisos por departamento.
- Edición del guion: la app lo lee, no lo escribe.

## 4. Flujo principal

```mermaid
flowchart LR
  G[Guion PDF o Fountain] --> D[Desglose<br/>escenas, personajes,<br/>localizaciones, necesidades]
  D --> P[Propuesta de plan<br/>días por localización<br/>y orden]
  P --> A[Aterrizaje<br/>direcciones reales,<br/>fechas y horarios]
  A --> H[Hojas de rodaje<br/>un enlace por persona]
  D --> V[Personajes] --> S[Lista de planos<br/>y storyboard]
```

## 5. Requisitos funcionales

### Bloque 1 · Desglose del guion

**RF-01 Subir guion** · Must
Como organizador, quiero subir mi guion para no tener que desglosarlo a mano.
- DADO un guion en PDF con texto o en Fountain de hasta 30 páginas, CUANDO lo subo, ENTONCES veo
  la lista de escenas en orden con su número, encabezado y duración en octavos de página.
- DADO un PDF escaneado sin texto, CUANDO lo subo, ENTONCES la app me dice que no puede leerlo y
  por qué, sin crear un proyecto vacío.
- DADO un fichero de otro tipo o de más tamaño del permitido, CUANDO lo subo, ENTONCES se rechaza
  antes de procesarlo.

**RF-02 Desglose por escena** · Must
Como organizador, quiero ver qué hace falta en cada escena para preparar el rodaje.
- DADA una escena, CUANDO termina el desglose, ENTONCES veo: interior o exterior, día o noche,
  localización, personajes que hablan, personajes sin texto y necesidades.
- DADO un error de la IA, CUANDO edito cualquier dato del desglose, ENTONCES el cambio se guarda y
  se recalcula todo lo que depende de él (plan, necesidades, hojas).

**RF-03 Necesidades explícitas** · Must
Como organizador, quiero que salga todo lo que el guion menciona para no olvidarme de nada.
- DADA la frase "Ana coge la taza de café", CUANDO se desglosa, ENTONCES aparece "taza de café"
  en Attrezzo, asociada a esa escena.
- Categorías: attrezzo, vestuario, maquillaje y peluquería, vehículos, animales, figuración,
  efectos especiales, sonido específico, iluminación y equipo especial.
- Cada necesidad enlaza a su escena y a la frase del guion de la que sale.

**RF-04 Necesidades sugeridas** · Should
Como organizador, quiero que la app me recuerde lo que el guion no dice pero el rodaje exige.
- DADA una escena exterior de noche, CUANDO se desglosa, ENTONCES aparece como sugerencia
  "iluminación: focos y grupo electrógeno".
- DADA una escena de diálogo en un coche en marcha, ENTONCES se sugiere "soporte de cámara para
  coche o rodaje remolcado".
- Las sugerencias salen marcadas como tales y el organizador las acepta o las descarta.
- Las deducciones claras salen de reglas en código. La IA puede añadir otras, siempre como sugerencia.

**RF-05 Localizaciones** · Must
Como organizador, quiero la lista de localizaciones para saber cuántos sitios necesito conseguir.
- DADO el desglose, ENTONCES veo cada localización con sus escenas, páginas totales y días estimados.
- DADAS "CASA DE ANA - COCINA" y "CASA DE ANA - SALÓN", CUANDO las junto en un solo sitio real,
  ENTONCES se suman sus escenas y se recalculan los días.
- DADA una localización exterior en la vía pública, ENTONCES se avisa de que puede necesitar
  permiso del ayuntamiento.

**RF-06 Gestión de necesidades** · Must
Como organizador, quiero saber qué falta por conseguir y quién lo trae.
- Cada necesidad tiene estado (pendiente o conseguida) y una persona responsable opcional.
- Vistas: por departamento, por localización y por día de rodaje.

### Bloque 2 · Plan de rodaje

**RF-07 Propuesta de plan** · Must
Como organizador, quiero una propuesta de días y orden para no montarla desde cero.
- DADO el desglose y un ritmo en páginas por día (configurable), CUANDO pido la propuesta,
  ENTONCES las escenas se agrupan por localización y por día o noche, y se reparten en jornadas.
- La propuesta la calcula código determinista, sin IA: con los mismos datos da siempre el mismo plan.

**RF-08 Ajustar el plan** · Must
Como organizador, quiero mover escenas entre jornadas porque la realidad manda.
- DADA una escena, CUANDO la arrastro a otra jornada, ENTONCES el plan, las necesidades por día y
  las hojas se actualizan.

**RF-09 Aterrizar el plan** · Must
Como organizador, quiero poner fechas, horarios y direcciones reales.
- Cada jornada tiene fecha, hora de citación y hora de fin.
- Cada localización tiene dirección y punto en el mapa.

**RF-10 Avisos del plan** · Should
Como organizador, quiero que la app me avise de los problemas antes del rodaje.
- Localización sin dirección o jornada sin fecha.
- Descanso entre el fin de una jornada y la citación de la siguiente por debajo del mínimo configurado.
- Actor que viene un día solo para una escena (aviso informativo).
- Jornada con más páginas que el ritmo configurado.

### Bloque 3 · Hojas de rodaje

**RF-11 Hoja de rodaje por persona** · Must
Como miembro del equipo, quiero ver solo lo mío desde el móvil y sin cuenta.
- DADA una jornada cerrada, CUANDO el organizador comparte, ENTONCES cada persona tiene un enlace
  con su hora de citación, la localización con mapa, sus escenas y lo que le toca traer.
- El enlace no se puede adivinar, se puede revocar y caduca después del rodaje.

**RF-12 Cambios marcados** · Should
Como miembro del equipo, quiero ver qué ha cambiado desde la última vez que miré.
- DADO un cambio de horario o de escena que me afecta, CUANDO abro mi enlace, ENTONCES el cambio
  aparece destacado.

**RF-13 Hoja general** · Could
Como organizador, quiero la hoja completa de la jornada en PDF para imprimirla.

### Bloque 4 · Visualización

**RF-14 Lista de planos** · Should
Como filmmaker, quiero una lista de planos por escena para pensar la película.
- DADA una escena, CUANDO pido la lista, ENTONCES la IA propone planos (tipo, descripción,
  personajes) y yo los edito, añado o borro.

**RF-15 Personajes** · Should
Como filmmaker, quiero definir el aspecto de cada personaje una vez para que salga igual en todo
el storyboard.
- DADO un personaje del desglose, CUANDO genero su ficha, ENTONCES obtengo un dibujo de referencia
  sencillo que puedo aprobar o regenerar.

**RF-16 Storyboard** · Should
Como filmmaker, quiero un storyboard sencillo de cada escena para explicarla al equipo.
- DADA una escena con lista de planos y personajes aprobados, CUANDO genero el storyboard,
  ENTONCES obtengo una viñeta por plano en estilo boceto en blanco y negro, usando las fichas de
  los personajes como referencia.
- Se genera por escena y bajo demanda, nunca el guion entero de golpe.
- Se puede regenerar una viñeta suelta.
- Si la API rechaza una imagen (por ejemplo, una escena violenta), la viñeta queda marcada con el
  motivo y el resto sigue.

### Bloque 5 · Acceso y demo

**RF-17 Demo sin cuenta** · Must
Como visitante, quiero ver el valor antes de registrarme.
- DADO que entro por primera vez, ENTONCES veo dos cortos de ejemplo ya procesados (desglose, plan,
  necesidades, presupuesto, hojas y storyboard) sin iniciar sesión.
- DADO que marco algo en un ejemplo, ENTONCES se queda guardado en mi navegador solo para ese ejemplo.

**RF-18 Cuenta para usar la IA** · Must
Como organizador, quiero crear mi cuenta para guardar mis proyectos.
- Subir un guion propio y generar imágenes requiere cuenta, para poder aplicar límites de uso.
- El README incluye un usuario de prueba con datos falsos.

## 6. Requisitos no funcionales

Los números son objetivos iniciales, a validar con el primer prototipo.

| ID | Requisito | Cómo se verifica |
|---|---|---|
| RNF-01 | El desglose de un guion de 15 páginas termina en menos de 3 minutos, con progreso visible | Medición con 3 guiones de prueba |
| RNF-02 | La hoja de rodaje por persona carga en menos de 2 s en un móvil con 4G (p95) | Lighthouse en móvil |
| RNF-03 | Límite de uso de IA por usuario y día: guiones procesados e imágenes generadas | Test de integración que supera el límite |
| RNF-04 | El cálculo del plan y de los días por localización tiene cobertura de tests del 100 % | Informe de cobertura en CI |
| RNF-05 | Ninguna clave de API llega al navegador | Revisión de código y test del bundle |
| RNF-06 | Cada usuario solo ve sus proyectos (RLS en todas las tablas) | Tests de acceso cruzado |
| RNF-07 | El texto del guion se trata como dato y nunca como instrucción para la IA | Tests con guiones que contienen inyección de prompt (OWASP LLM01) |
| RNF-08 | Interfaz en español y usable en móvil para las hojas de rodaje | Revisión manual en 375 px |

## 7. Restricciones

- Proyecto individual, repositorio público en GitHub, desplegado y con vídeo de presentación.
- Coste de funcionamiento cercano a cero: servicios con capa gratuita y gasto de IA limitado.
- Sin datos personales sensibles: nombres, teléfonos opcionales y correos del equipo, con aviso
  de privacidad.

## 8. Prioridad y fases

| Fase | Contenido | Requisitos |
|---|---|---|
| **MVP** | Guion → desglose → necesidades → plan → hojas, con demo | RF-01 a RF-03, RF-05 a RF-09, RF-11, RF-17, RF-18 |
| **MVP+** | Lo que hace la app más útil sin cambiar su base | RF-04, RF-10, RF-12, RF-14 |
| **Visualización** | Personajes y storyboard | RF-15, RF-16 |
| **Si sobra tiempo** | | RF-13, importar Final Draft (.fdx) |

Se entrega cuando el MVP esté desplegado, probado y documentado. Las reentregas son ilimitadas,
así que las fases siguientes se suman sin bloquear la entrega.

## 9. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| La IA desglosa mal escenas o necesidades | Plan incorrecto | Todo es editable y se recalcula. Guiones de prueba con desglose correcto conocido para medir aciertos |
| Los PDF de guion vienen con formatos muy distintos | No se leen bien | Aceptar Fountain como formato de referencia y probar con varios PDF reales |
| Coste de la IA en una app pública | Factura inesperada | Cuenta obligatoria para usar IA, límites diarios y demo pregenerada |
| Personajes distintos entre viñetas | Storyboard poco útil | Fichas de personaje como referencia y estilo boceto |
| Querer meter demasiado | No se entrega | Respetar las fases de la sección 8 |

## 10. Decisiones tomadas

Las que quedaron abiertas en el primer borrador, ya resueltas:

- **Nombre del producto:** "Del guion al rodaje".
- **Stack y arquitectura:** diseño técnico, ADR-001 y sección 1.
- **Ritmo por defecto:** 32 octavos (4 páginas) por jornada, como mucho 2 localizaciones por jornada y
  12 horas de descanso mínimo entre jornadas; se guardan por proyecto (ADR-020).
- **Proveedores de IA:** OpenAI para leer el guion (ADR-018) y OpenAI o Gemini para las imágenes del
  storyboard, siempre detrás de puertos (ADR-005).
- **Guiones de ejemplo:** dos cortos propios escritos para la app, "Marea baja" y "El último tranvía"
  (ADR-012), así no hay derechos de terceros.
