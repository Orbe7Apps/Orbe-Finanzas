# Orbe Finanzas · diagnóstico y plan de evolución

6 de diciembre de 2026. **Solo diagnóstico y plan: no se cambió código, datos, Supabase ni despliegues.** Nada de esto se implementa sin la aprobación de Guillermo.

Objetivo: llevar Orbe a una plataforma de inteligencia financiera personal para Estados Unidos y Latinoamérica, con el control del flujo de caja como diferenciador, **sobre la app actual**: mismo `index.html`, mismo estilo, misma navegación y el mismo proyecto de Supabase.

## 1. Qué se revisó

- Repositorio `Orbe7Apps/Orbe-Finanzas`, rama `main` (último commit `f592a91`, 5 dic). `main` y `multi-pais` son idénticas en `index.html`.
- `index.html` completo por partes (15.449 líneas), `sw.js`, `manifest.webmanifest`, `supabase/` y la función `borrar-cuenta`.
- Supabase, proyecto `homninhiimgcpkbqbycg` (el que antes se llamaba **a-fuego** y hoy aparece como **orbe-finanzas**), **solo lectura**: tablas, migraciones, funciones y avisos de seguridad y rendimiento.
- Pruebas de `tests/` con `tests/run.sh` en el simulador (Chromium). No se probó en el iPhone.
- Notion: la «Auditoría de Orbe Finanzas · 4 dic 2026» y el Puente, para no repetir hallazgos.

## 2. Cómo está hoy (resumen)

- **App:** PWA en un solo `index.html`, sin frameworks. Los datos viven en el teléfono (`localStorage`, clave `gastos-v1`). La demo usa `?demo`.
- **Nube opcional:** Supabase, tabla `orbe_data` (una fila JSON por persona, con RLS) y metas compartidas (`sg_goals`, `sg_members`, `sg_aportes`). Hoy hay 2 usuarios. La fila más grande pesa unos 11 KB con 260 movimientos: hay mucho margen.
- **Monedas:** USD, moneda local (por país, 25 países), EUR y USDT, con tasas automáticas o manuales.
- **Idioma:** solo español. `<html lang="es">` y textos escritos directamente en el código; los números usan formato `es-VE`.

## 3. Inventario: qué existe, qué mejorar y qué falta

Leyenda: **Existe** (funciona y se conserva) · **Mejorar** (existe a medias) · **Nuevo** (hay que construirlo).

### 3.1 Inteligencia de flujo de caja

| Pieza | Estado | Dónde está hoy |
| --- | --- | --- |
| Saldo total de cuentas | Existe | Orbe de Cuentas en Inicio, `accBalance()` |
| Dinero reservado (ahorro apartado, Bóveda, metas) | Existe | `savMap()`, «Ahorro libre», Bóveda (`state.forz`), metas. El ahorro apartado ya se resta de la cuenta, así que no se cuenta dos veces |
| Dinero comprometido (pagos pendientes) | Existe | Pagos y cobros programados (`state.payments`, series) |
| «Cuánto puedo gastar hoy» | Existe | `dayBudget()`: cuentas sin ahorro, menos pagos del mes, repartido en los días que quedan |
| Desglose claro: total → reservado → comprometido → libre | **Mejorar** | Cada número existe, pero en pantallas distintas. No hay una vista que los sume y explique |
| Un solo cálculo para todo | **Mejorar** | `dayBudget()`, `drawTrend()` y `buildInsights()` calculan cada uno a su manera: el diario no suma los cobros esperados y la proyección sí. Hay que unirlos en una función (`cashflow()`) con pruebas, para que los números coincidan siempre |

### 3.2 Proyecciones

| Pieza | Estado | Dónde está hoy |
| --- | --- | --- |
| Saldo proyectado a fin de mes | Existe | Gráfico de Inicio: al mantener presionado muestra cómo cerrarías el mes (ritmo de gasto, pagos pendientes y cobros) |
| Ingresos que se repiten | Existe | `expectedIncomes()`, que evita duplicarlos con los cobros ya anotados |
| Proyección de gastos del mes | Existe | `buildInsights()` («A este ritmo cerrarás con…») |
| Proyección a fin de semana | **Nuevo** | No existe |
| Aviso de déficit (antes de quedarse en rojo) | **Nuevo** | Solo hay avisos de «gastas más de lo que ingresas»; no hay aviso de «el día 24 te quedarías sin saldo» |
| Ver cómo afectan los próximos movimientos | **Mejorar** | La proyección existe, pero escondida tras mantener presionado y sin lista de «lo que viene» |

### 3.3 Registro rápido (prioridad alta)

| Pieza | Estado | Dónde está hoy |
| --- | --- | --- |
| Formulario manual simplificado | Existe | Nuevo movimiento: monto grande, fichas Cuenta, Fecha y Nota (opción C) |
| Recordar la cuenta | Existe | `state.lastAcc` |
| Categorías frecuentes | Existe | Tres píldoras de frecuentes (`.cat-quick`) y buscador por grupos |
| Plantillas con montos rápidos | Existe | Plantillas (`rap`) |
| Apple Pay y Siri | Existe | `?guardar=1&gasto=…&comercio=…`, con «Deshacer» |
| Recordar cuenta y categoría **por comercio o nota** | **Nuevo** | Hoy solo recuerda la última cuenta |
| Registro por texto natural («Gasté 25 dólares en supermercado») | **Nuevo** | No existe. El asistente entiende preguntas, no movimientos |
| Registro por voz | **Nuevo** | No existe |
| Importar movimientos (CSV del banco) | **Nuevo** | Solo se exporta a CSV y se restaura la copia JSON propia |
| Escaneo de recibos | **Nuevo** (fase posterior) | No existe |
| Transferencias entre cuentas sin duplicar | Existe | Tipo `traspaso`, con monedas distintas; no cuenta como ingreso ni gasto. Mejorable: acceso más rápido desde Nuevo movimiento |

### 3.4 Presupuestos

| Pieza | Estado | Dónde está hoy |
| --- | --- | --- |
| Límites por categoría, mensual y semanal | Existe | `state.limits`, `state.limitsW`, `limInfo()`, `limInfoW()`, círculos de «Tus gastos» y widget |
| Disponible semanal o mensual por categoría | Existe | «Te quedan … esta semana / este mes» |
| Alerta **antes** de superar | **Mejorar** | Se ve el estado al abrir, pero no hay aviso al registrar un gasto que lleva al 80 % o 100 % |
| Patrones de gasto | **Mejorar** | `buildInsights()` detecta categoría dominante, subidas frente al mes anterior y gastos hormiga. Falta día de la semana, comercio repetido y suscripciones |

### 3.5 IA financiera

| Pieza | Estado | Dónde está hoy |
| --- | --- | --- |
| Preguntas con datos reales del teléfono | Existe | Asistente: mes, en qué gasto, cuánto puedo gastar hoy, metas, pagos y saldo. Se calcula en el teléfono, sin inventar |
| Preguntas libres | **Mejorar** | Solo con la clave de Anthropic de cada persona (guardada en el teléfono y llamada desde el navegador). Envía solo totales por categoría. El texto del sistema dice «alguien en Venezuela» |
| Explicar tendencias y detectar problemas | **Mejorar** | Diagnóstico del mes (`buildInsights`); falta cruzarlo con la proyección y los límites |
| Reglas: no inventar, no alterar cálculos, no operar | **Nuevo** (formalizar) | La IA solo debe recibir números ya calculados por la app y no puede guardar nada; cualquier propuesta suya pasa por confirmación |

### 3.6 Dashboard

| Pieza | Estado |
| --- | --- |
| Inicio con total, gráfico opcional, píldora «este mes», orbe de Cuentas, «Tus gastos» y widgets | Existe |
| Disponible, comprometido y reservado juntos | **Mejorar**: se agrega sin rediseñar (ver fase 2, con maqueta A/B/C) |
| Alertas importantes (déficit, límite cerca, pago que vence) | **Mejorar**: hoy están repartidas |

### 3.7 Freemium

No existe nada: no hay planes, ni cobro, ni control de qué funciones tiene cada persona. En Notion, «Orbe Finanzas con mensualidad» figura como *por definir*. Este plan **no fija precios ni condiciones**.

### 3.8 Idiomas

**Solo español.** El inglés es **Nuevo** y es el trabajo más grande de la lista: hay que sacar unos miles de textos del código a un diccionario y elegir el formato de números y fechas por idioma (`en-US`). Es requisito antes de salir a Estados Unidos.

## 4. Seguridad, cuenta, sincronización y copias

| Tema | Estado | Riesgo y propuesta |
| --- | --- | --- |
| Reglas de la tabla (RLS) | Bien | `orbe_data`: cada persona solo lee y escribe su fila. Metas compartidas con funciones en esquema privado |
| Clave en el código | Bien | Solo la publicable; no hay secretos en el repo |
| Avisos de Supabase | Atención | «Leaked password protection» apagada (se activa en el panel; requiere aprobación). `sg_join` y `sg_preview` son `SECURITY DEFINER` ejecutables con sesión: es como funcionan las metas compartidas, pero conviene revisar qué devuelven |
| Inicio de sesión | Bien, con pendientes | Correo y contraseña (mínimo 8). Sesión guardada en el teléfono y renovada sola |
| Recuperar contraseña | Pendiente | Existe en la app, pero el correo de Supabase es de prueba (pocos correos por hora) y faltan Site URL y Redirect URLs. Para vender hace falta dominio y correo propio (Resend) |
| Bloqueo de la app | Bien | Código y Face ID (WebAuthn local), con espera tras intentos fallidos |
| Sincronización | **Riesgo medio** | Se sube el documento entero y gana el cambio más reciente. Si dos teléfonos anotan sin conexión, se pierden los movimientos de uno (quedan en Copias automáticas de ese teléfono, pero hay que rescatarlos a mano). Propuesta: unir por movimiento (cada `id` se conserva) antes de crecer en usuarios |
| Copias | Bien en el teléfono | Copia diaria automática en el teléfono (IndexedDB), copia antes de sincronizar y archivo JSON para guardar en Archivos. **En el servidor no se verificó que haya copias diarias**: depende del plan de Supabase; revisar en el panel (Database → Backups) |
| Datos dañados | Bien | `sanitizeData()` limpia todo lo que entra y guarda aparte un archivo dañado |
| Borrar la cuenta | Bien | Ajustes → Tu cuenta → Borrar mi cuenta (escribir BORRAR) → función `borrar-cuenta`, que pasa el liderazgo de metas compartidas y borra todo en cascada. Ojo: `supabase/LEEME.md` aún dice que también quita el acceso a a-fuego; ese texto es viejo (ya señalado el 5 dic) |
| Navegador | Atención | Sin Content-Security-Policy. La clave de IA de cada persona vive en `localStorage`. Para vender con IA incluida, la IA debe ir por el servidor |
| Detalle menor | Error | En Ajustes hay dos `<input id="bk-file">` iguales (líneas 4324 y 4325). Sin efecto visible hoy, pero conviene dejar uno |

## 5. Viabilidad técnica de lo nuevo

Todo cabe en la arquitectura actual. **No hace falta migrar ni reconstruir.** Lo único que toca Supabase son agregados nuevos (una tabla y funciones), nunca cambios ni borrados de lo que existe, y siempre con aprobación.

| Función | Viable | Cómo, sin tocar la infraestructura | Esfuerzo |
| --- | --- | --- | --- |
| `cashflow()` único (total, reservado, comprometido, libre, proyectado) | Sí | Una función en `index.html` que reemplaza los cálculos sueltos, con pruebas | Bajo |
| Proyección semanal y aviso de déficit | Sí | Misma función, por día hasta el domingo y hasta fin de mes | Bajo |
| Recordar cuenta y categoría por comercio o nota | Sí | Un mapa local que aprende de lo ya registrado | Bajo |
| Texto natural | Sí | Intérprete en el teléfono (monto, moneda, «ayer», categoría por palabras, cuenta por nombre), gratis y sin internet. Si no entiende, IA en el servidor (Plus). **Siempre** abre Nuevo movimiento ya lleno para confirmar | Medio |
| Voz | Sí | Primero el dictado del teclado del iPhone sobre el campo de texto (funciona siempre y no cuesta nada). El reconocimiento de voz del navegador falla a menudo en la app instalada en el iPhone: se evalúa después | Bajo |
| Importar CSV del banco | Sí | Archivo → elegir columnas → vista previa → marca posibles duplicados (misma fecha, monto y nota) → confirmar. Cada movimiento importado lleva su origen | Medio |
| Alertas de presupuesto al registrar | Sí | Aviso dentro de la app al cruzar 80 % y 100 % | Bajo |
| Avisos con la app cerrada | Parcial | Necesita servidor de notificaciones (Web Push con la app instalada). Ya estaba en pendientes | Medio |
| IA sin clave propia | Sí | Función nueva en Supabase que guarda la clave de Anthropic como secreto, limita el uso por persona y solo recibe números ya calculados. Respuestas sin poder de guardar nada | Medio |
| Escaneo de recibos | Sí, después | Foto → función de IA en el servidor → movimiento propuesto para confirmar | Medio |
| Planes Free y Plus | Sí | Tabla nueva de planes por persona (solo lectura para la app) y una función que la consulta. El cobro se decide aparte | Medio |
| Inglés | Sí | Diccionario `es`/`en`, idioma en Ajustes, formatos por idioma. Se hace por pantallas | **Alto** |
| Conexión directa con bancos (EE. UU.) | Evaluar | Tiene costo por cuenta y requisitos legales. No antes de tener Plus funcionando | Alto |

Riesgo general: `index.html` ya tiene 15.449 líneas. Cada fase añade código; se mantiene el archivo único, pero cada función nueva va en un bloque con su prueba en `tests/`.

## 6. Propuesta Free y Plus (sin precios)

Principio: **nadie pierde lo que ya usa**. Todo lo que existe hoy sigue en Free.

| Free | Plus |
| --- | --- |
| Todo lo actual: cuentas, monedas, movimientos, transferencias, pagos, metas, Bóveda, límites, plantillas, Apple Pay y Siri, copias, exportar, nube y bloqueo | IA conversacional sin clave propia (con límite mensual de preguntas) |
| Desglose de flujo de caja y «cuánto puedo usar» | Escaneo de recibos |
| Proyección a fin de semana y de mes, aviso de déficit | Proyecciones avanzadas: varios meses y escenarios («¿y si pago esto?») |
| Texto natural en el teléfono y dictado | Texto natural con IA para frases difíciles |
| Importar CSV | Avisos con la app cerrada |
| Asistente con las preguntas de datos del teléfono | Patrones avanzados y suscripciones detectadas |
| La IA con clave propia (como hoy) | Cuentas compartidas (cuando se construyan) |

Precio, prueba gratis, forma de cobro y países: **decisión de Guillermo**. No se cambia nada comercial sin su aprobación.

## 7. Plan por fases

Cada fase sigue las reglas del proyecto: maqueta A/B/C para lo que se vea, pruebas en `tests/`, capturas en claro, oscuro y blanco y negro, publicación en `main` y `multi-pais`, y prueba final en el iPhone.

| Fase | Qué incluye | Impacto | Esfuerzo | Toca Supabase |
| --- | --- | --- | --- | --- |
| **0. Base** | `cashflow()` único con pruebas (sin cambiar lo que se ve); quitar el `bk-file` repetido; corregir textos viejos de a-fuego (ya propuesto el 5 dic) | Medio | Bajo | No |
| **1. Registro rápido** *(prioridad alta)* | Campo «Escribe o dicta» en Nuevo movimiento con intérprete local y confirmación; recordar cuenta y categoría por comercio; acceso rápido a Transferir; dictado del teclado | **Alto** | Medio | No |
| **2. Flujo de caja visible** | Desglose total → reservado → comprometido → libre en Inicio (detrás de un toque, sin rediseñar); proyección a fin de semana; aviso de déficit; lista «lo que viene» | **Alto** | Bajo-medio | No |
| **3. Presupuestos y patrones** | Aviso al 80 % y 100 % al registrar; patrones nuevos; importar CSV con detección de duplicados | Medio-alto | Medio | No |
| **4. Inglés** | Diccionario, selector de idioma y formatos; empezar por Inicio, Nuevo movimiento y Ajustes | Alto para EE. UU. | **Alto** | No |
| **5. Plus e IA en el servidor** | Tabla de planes, función de IA con límites, preguntas libres sin clave propia, escaneo de recibos, avisos con la app cerrada | Alto (ingresos) | Medio-alto | Sí, solo agregar (con aprobación) |
| **6. Preparar la venta** | Dominio y correo propio, Site URL, leaked password protection, CSP, legal, copias en el servidor, unir sincronización por movimiento | Requisito para vender | Medio | Configuración (con aprobación) |

Orden recomendado: 0 → 1 → 2 → 3, en paralelo con 6 cuando haya dominio; luego 4 y 5. Las fases 1 y 2 son las de más impacto y no tocan el servidor.

## 8. Reglas que se respetan en todas las fases

- No se rediseña ni se reorganiza la navegación; lo nuevo entra detrás de un toque o en hojas que ya existen.
- No se borran datos ni se alteran movimientos históricos. Los campos nuevos son opcionales y se agregan en `save()` y en la carga.
- Nada interpretado (texto, voz, recibo, importación o IA) se guarda sin que la persona lo vea y confirme. La IA no inventa saldos ni hace cálculos propios: recibe los de la app.
- No se modifica, renombra ni desconecta el proyecto de Supabase. Solo se agregan piezas nuevas, con aprobación.
- Orbe Finanzas sigue separado de Orbe Negocios (proyectos de Supabase distintos; la carpeta `negocios/` del repo es documentación vieja, ya señalada).

## 9. Decisiones de Guillermo

**6 dic 2026: aprobado «como recomiendes».** Plan y orden de fases, reparto Free/Plus de la sección 6 (sin precios), se mantiene la IA con clave propia y el inglés va antes de Plus. Siguen pendientes los puntos 5 y 6. Fase 0 hecha el mismo día. Fase 1: «Escribe o dicta» aplicado con la opción A de la maqueta. Fase 2: «Libre para usar» en Inicio, opción A. Fase 3: aviso de límite antes de guardar, opción B; patrones nuevos; importar del banco (CSV o Excel) en Ajustes, opción B (7 dic). Fase 3 cerrada; sigue la fase 4 (inglés).

Lo que se preguntó:

1. Aprobar el plan y el orden de fases.
2. Confirmar el reparto Free / Plus (o ajustarlo).
3. ¿La IA con clave propia se mantiene junto a la IA incluida en Plus?
4. ¿Cuándo empieza el inglés: antes o después de Plus?
5. Revisar y, si hace falta, activar copias diarias del servidor en Supabase (puede tener costo).
6. Cobro de Plus: proveedor, países y momento (después de dominio, correo y legal).

## 10. Pruebas del simulador (6 dic 2026)

Resultado de `tests/run.sh` en Chromium, sin cambios en el código: **16 de 19 pasan**. No reemplaza la prueba en el iPhone.

- `new` (el ojito no se mueve al tocarlo) y `tone` (tonos de categorías por color): ya fallaban antes del 4 dic.
- `sum`: falló una vez; al revisarla pasó tres veces seguidas. Es una prueba que depende del tiempo de espera, no un fallo de la app.
