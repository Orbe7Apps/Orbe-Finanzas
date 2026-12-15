# Orbe · contexto del proyecto

Léelo al empezar cualquier sesión nueva. Las reglas de diseño y de trabajo están en [`ESTILO.md`](ESTILO.md).

## Qué es

**Orbe** (Orbe Finanzas) es una app de finanzas personales para el teléfono. Se instala como PWA desde Safari en el iPhone, que es donde la usa y prueba el dueño. Sirve para:

- Cuentas en varias monedas: USD, Bs, EUR y USDT, con tasas del BCV y otras.
- Movimientos (gastos e ingresos), transferencias y plantillas.
- Pagos y cobros programados, metas de ahorro y metas compartidas.
- Ahorro automático («Bóveda»), cuadrar con el banco, resumen con IA y atajos de Siri y Apple Pay.

## Cómo está hecha

- **Un solo archivo:** `index.html` (unas 15.000 líneas), con HTML, CSS y JS sin frameworks ni compilación. Se edita directo.
- **PWA:**
  - `manifest.webmanifest`, `sw.js` (caché `orbe-v2`, pide primero a la red) e `icons/`.
- **Datos:**
  - Se guardan en el teléfono, en `localStorage`, clave `gastos-v1`. Lo que se guarda lo arma `save()`, que toma una lista fija de campos de `state`; al agregar un dato nuevo hay que sumarlo ahí y en la carga.
  - Con «?demo» la app abre con datos de ejemplo en la clave `gastos-demo`, sin nube.
- **Nube (opcional):** Supabase, proyecto **orbe-finanzas** (`homninhiimgcpkbqbycg`, antes llamado «a-fuego»; no se renombra ni se desconecta), tabla `orbe_data`. Ver `supabase/LEEME.md`. También está la función `supabase/functions/borrar-cuenta`.
- **Orbe Negocios** (otra app, en diseño): `negocios/PLAN.md` y `negocios/ESTILO.md`.

### Piezas clave dentro de `index.html`

- **`makeOrb(cfg)`:** el orbe 3D en canvas, uno solo para los dos orbes de la app.
  - Lo usan Cuentas en Inicio (`#acc-sum`) y Metas en Ahorro (`#go-sum`).
  - La configuración común está en `orbCfg()`, y la guía es el orbe de Inicio.
  - Empieza plano. Al girarlo con el dedo pasa a 3D, y con doble toque en un espacio vacío vuelve a la vista plana.
  - Deslizar en vertical siempre desplaza la página, y mientras la página se desplaza el orbe no se redibuja.
  - El centro es un punto que late; al elegir un anillo crece y muestra su monto.
- **`drawTrend()`:** gráfico de Inicio. `state.trendMode` puede ser `"mes"`, `"30d"` o `"none"`; el valor por defecto es `"none"`, y el modo se elige al empezar y en Ajustes.
  - La píldora «este mes» (`#bal-delta`) despliega u oculta Ingresos, Gastos y Ahorrado.
  - Ese estado queda en `state.sumOpen`.
  - La píldora va bajo el total en todos los modos (08-12-2026). Con gráfico, el orden es total, píldora, resumen del mes y gráfico (`drawTrend()` mueve `#trend` tras `#flows`).
  - El rótulo «Saldo total» con su ficha de moneda y el total van centrados y del mismo tamaño en todos los modos, con o sin gráfico (08-12-2026, solo CSS sobre `.bal-hero`).
- **Colores por tono:** `tone()`, `toneTable()` y `TONE_STEP`.
  - En todos los colores de app —incluido **Orbe (morado)** desde el 15-12-2026, además de azul, verde, rosa y naranja—, las categorías, cuentas, metas y plantillas se ven en 11 tonos de ese mismo color. El matiz casi no cambia; varían la luz y la saturación.
  - En blanco y negro no hay color.
- **Nuevo movimiento:**
  - El monto es grande y da un salto al escribir (`amtPop`).
  - Debajo hay tres fichas: Cuenta, Fecha y Nota (`msUpd`, `msOpen`). Cuenta y Nota se despliegan; Fecha abre el calendario.
  - Las tres fichas van en `#ms-row`, que se desliza de lado si no caben (una nota o una cuenta de nombre largo) y se desvanece en el borde que tiene más (`--fl`, `--fr`); el micrófono queda fijo a la derecha. La cuenta muestra hasta 150 px de nombre y la nota hasta 220 px (opción A, 08-12-2026; antes la ficha de la cuenta se aplastaba y su círculo se salía).
  - Las subcategorías están ocultas, pero se conservan al editar un movimiento.
  - Entre la categoría y el botón quedan 32 px (opción B, 28-11-2026); la línea de avisos (`#err`, `#ok`) solo ocupa lugar si hay un aviso.
- **Demás hojas con monto** (pago y cobro, ahorro, metas, transferir, aportes, cuadrar, plantilla, Binance Earn):
  - Mismo estilo: monto grande arriba, divisa debajo y fecha en una ficha.
  - Lo hacen las funciones `big()` y `dateChip()`, que solo reordenan y visten los campos; la lógica de cada hoja es la misma.
- **Selector de categorías por grupos:** `catGroupsHtml()` con buscador. Lo usan Nuevo movimiento y el editor de plantillas.
- **Montos rápidos:** solo al usar una plantilla (`rap` en la plantilla).
- **Teclado:** `#kb-fill` pinta lo que queda detrás del teclado translúcido del iPhone. Empieza donde empieza el teclado y sigue de largo hacia abajo, para tapar también cuando el iPhone desplaza la pantalla (en Plantillas se veía la pantalla de inicio detrás del teclado, 28-11-2026).
  - Con el teclado abierto, la hoja queda justo encima de él (clase `kb-up` en `<html>`, variables `--kb` y `--kbt`); si no cabe, se ajusta al espacio y su contenido se desplaza para mostrar el campo (opción B, 28-11-2026).
  - **Movimiento simple (28-11-2026):** el dueño vio en el iPhone que todo se movía de más (la hoja subía, se pasaba y volvía, y la página de atrás también). Se quitaron las capas extra (subir antes de que llegue el teclado con la altura recordada, la página quieta a la fuerza y la animación cuadro a cuadro). Ahora, cuando el teclado aparece, cambia de alto o se va, la hoja se desliza una sola vez desde donde se veía (0,26 s, curva de las hojas). Si el iPhone solo desplaza la pantalla, la hoja lo acompaña sin moverse. Al terminar de escribir, la página vuelve a donde estaba. Si la hoja se cierra con el teclado abierto, baja desde donde se veía (`drop()`). La hoja de IA y la de la nube tienen su propio arreglo.
- **Límites por categoría (05-12-2026):** el mensual (`state.limits`, `limCur`) y el semanal (`state.limitsW`, `limCurW`) son independientes; una categoría puede tener los dos. Se guardan en USD. El semanal cuenta de lunes a domingo (`limInfoW`). El círculo y el widget muestran el más apretado (`cvStatus`); el detalle muestra los dos. El viejo `limPer: "sem"` se convierte solo en límites semanales al cargar. Prueba: `tests/lim.test.js`.
- **Círculos de «Tus gastos» (05-12-2026, opción B):** el porcentaje va sin decimal (o «<1») con el % pequeño al lado; el número y el ícono crecen con el círculo (`cvPctN` y el tamaño en `cvDraw`). El aria-label conserva el decimal.
- **Patrones del mes (06-12-2026):** `patternInsights()` suma al diagnóstico (`buildInsights`, el que se ve en «¿Cómo va mi mes?»): pagos que se repiten cada mes con la misma nota y monto parecido (±10 %), el comercio al que vuelves 4 veces o más en el mes, y el día de la semana que se lleva el 30 % o más de los gastos de los últimos 2 meses. Prueba: `tests/patrones.test.js`.
- **Aviso de límite antes de guardar (06-12-2026, opción B):** en Nuevo movimiento, bajo las categorías frecuentes, una línea (`#lim-warn`, `limWarnUpd()`) cuando con ese gasto la categoría llega al 80 % de su límite del mes o de la semana del gasto («llegas al 81 % · te quedan $27,60») o se pasa («te pasas por $12,40»). Muestra el más apretado, no cuenta el movimiento que se edita, no sale en ingresos ni al dividir, y no impide guardar. Prueba: `tests/limaviso.test.js`.
- **Importar movimientos del banco (07-12-2026, opción B):** en Ajustes, encima de «Exportar movimientos a Excel» (`#im-all`). Lee CSV (`;` `,` tab, UTF-8 o Windows-1252, títulos aunque vengan más abajo) y Excel .xlsx (zip abierto con `DecompressionStream`, sin librerías; el .xls viejo no). Detecta fecha (día/mes o mes/día por el contenido; si es ambiguo, mes/día solo en EE. UU.), descripción y monto, o débito/crédito; si no hay signos, los positivos son gastos (interruptor en «Columnas del archivo»). La hoja `#im-sheet` pide la cuenta, propone categoría (columna del archivo, lo que ya usaste con esa descripción o palabras clave de `QX_CAT`) y apaga los que ya están (misma cuenta, día, tipo y monto). Nada se guarda hasta «Agregar N movimientos»; cada uno lleva `src: "banco"`. Prueba: `tests/importar.test.js`.
- **Escribe o dicta (06-12-2026, opción A):** barra arriba del monto en Nuevo movimiento (`#qx`), solo al crear (no al editar). Se escribe o se dicta con el micrófono del teclado («Gasté 25 dólares en supermercado»). `qxParse()` interpreta en el teléfono, sin IA: tipo, monto (25 · 25,50 · 1.200 · 8$ · 25 mil), moneda, cuenta por su nombre, fecha (ayer, el lunes, el 3 de noviembre, hace 2 días), categoría (la nombrada, la que usaste antes con esa misma nota o por palabras clave) y nota. `qxApply()` llena la hoja y avisa «Revisa y toca Agregar»; nunca guarda sola y no inventa lo que no entiende. Al escribir la Nota a mano pasa lo mismo (`noteMemory()`): si ese comercio ya tiene un movimiento, pone su categoría y su cuenta, salvo que ya las hayas elegido en esa hoja. Prueba: `tests/qx.test.js`.
- **«Puedes gastar hoy» en píldora (07-12-2026):** con el aviso activado en Ajustes, en el Inicio sale arriba del total como una píldora centrada (`.fz-today .fz-line`), con el mismo estilo que «Libre para usar»: punto, texto, cifra y flecha; al tocarla abre su hoja. Solo CSS.
- **Ahorro libre centrado (07-12-2026):** en la pestaña Ahorro, el título, el total y «este mes» van centrados como el total de Inicio (mismo tamaño), y «este mes» es una píldora como la de Inicio. El gráfico sigue a todo el ancho. Solo CSS (`.sav-hero > …`).
- **Registro mínimo (07-12-2026, opción B de «Orbe · Registrar más simple»):** el + sigue como antes (un toque abre el menú y «Nuevo movimiento» la hoja; mantener presionado abre Plantillas, que es lo más rápido: el dueño no quiso cambiarlo). La hoja no muestra título ni «Monto ($)» (la divisa solo aparece si no es dólar); Gasto/Ingreso es una píldora chica; «Escribe o dicta» se abre con el micrófono junto a Cuenta, Fecha y Nota (`#qx-mic`); las 3 categorías frecuentes y «Más» son círculos en una fila (`.cat-row`); el botón dice «Agregar». Prueba: `tests/registro.test.js`.
- **Resumen de Pagos (08-12-2026, opción A):** se quitó la cuenta regresiva al próximo pago (07-12-2026) porque al dueño no le gustó; arriba del calendario vuelve el resumen de siempre: anillo de lo pagado, «Por pagar en …» con el total y «N pendientes · M pagados». Los botones «Por pagar · Por cobrar» van centrados (`.pay-tabs`).
- **Mes en puntos y «Así cerró» para compartir (07-12-2026, ideas 3 y 5 de «Orbe · Ideas que la distinguen»):** en Historial, bajo el resumen, «Gastos por día» (`#hist-days`, `renderHistDays`): un punto por día que crece según lo gastado; tocarlo lleva a ese día en la lista (`.hday[data-day]`, muestra todo si hacía falta). En meses cerrados trae «Compartir». El mismo botón va en la tarjeta «Así cerró» de Inicio (días 1-3). Abre una tarjeta (`openShare`, `#shc`) con lo que quedó libre, las categorías como orbes y la comparación con el mes anterior; «Guardar imagen» y «Compartir» generan un PNG en canvas (`shareCanvas`) y usan la hoja de compartir del teléfono si existe.
- **Calendario del Historial plegable (07-12-2026):** «Gastos por día» se pliega como el de Pagos: en el mes actual muestra solo la semana de hoy y «Ver todo el mes» / «Ver solo esta semana» (`.cal-more`, `hist.calOpen`, no se recuerda al recargar). Meses pasados, todo el mes. Más aire (18 px) antes de la búsqueda. Prueba: `tests/hcal.test.js`.
- **Retoques visuales (07-12-2026, las 4 de la maqueta «Orbe · Mejoras visuales»):** Historial con el total centrado e Ingresos/Gastos en dos píldoras (sin la línea vertical); movimientos del Historial y del detalle de cuenta sin líneas entre filas y algo más juntos; «Agregar widget» como ficha suave sin borde punteado y sin «Puedes poner hasta 4» (la hoja ya dice «0 de 4»; `.w-meta` se oculta sin widgets); en Ahorro, aire bajo el aviso de la cuenta de ahorro (`.sav-tip1`). Solo CSS salvo `.w-meta`.
- **Libre para usar e interruptor en Ajustes (06-12-2026, opción A; siempre visible desde 14-12-2026; interruptor 15-12-2026):** bajo el total de Inicio, una píldora «Libre para usar $X» (`#cf-line`) siempre disponible en el mes actual cuando hay cuentas (salvo que la persona apague «Estimaciones del mes» en Ajustes › Funciones, `#set-cf`, `state.cfOff`, o toque «Ocultar del Inicio» `#pr-hide` al pie de la hoja, lo que también quita la línea futura del gráfico «Este mes»); al tocarla se despliega el detalle con la altura animada (`#cf-box`): disponible hoy, pagos por vencer, libre, reservado (se oculta con el ojito de ahorros), por cobrar, gasto por día tocable (`#cf-rate`) y el saldo estimado al domingo y a fin de mes. Si el mes quedaría en rojo, la píldora dice el día («El 20 nov quedarías en −$473»). Se recuerda abierta (`state.cfOpen`). Prueba: `tests/cf.test.js`.
- **Varios días en pagos y cobros (07-12-2026, opción A):** en la hoja de pago o cobro, «¿Cada cuánto?» tiene Una vez · Varios días · Cada mes. «Varios días» despliega el mes dentro de la hoja (`#pg-days`, `drawPgDays()`, `pgDays`) para tocar los días (los pasados no se pueden); la ficha de fecha dice «N días», debajo sale «4 cobros de $50,00 · $200,00 en total» y el botón «Guardar 4 cobros». Guarda un pago o cobro aparte por día (sin `serie`), así cada uno se marca, edita o borra solo y entra una vez en `cashflow()`. Solo al crear, no al editar. La etiqueta del monto dice «Monto a cobrar» en los cobros. Prueba: `tests/varios.test.js`.
- **Flujo de caja (`cashflow()`, 06-12-2026):** un solo cálculo de disponible, reservado (ahorro y metas), total, comprometido, por cobrar, libre, saldo estimado a fin de mes y el domingo, y primer día de déficit. La proyección día a día está en `monthProj()`, que también usa el gráfico del Inicio. Se muestra en Inicio con `renderCf()` (ver abajo). El disponible no cuenta lo anotado con fecha futura (el total del Inicio sí). Prueba: `tests/flujo.test.js`.
- **Predicción más real (08-12-2026):** el ritmo de gasto de `monthProj()` ya no es «lo gastado este mes ÷ días que van», que repetía cada día el alquiler y los pagos ya hechos y daba déficits falsos. Ahora `spendRate()` usa los gastos del día a día de los últimos 30 días (o desde el primer movimiento), sin los gastos fijos que se repiten ni los que corresponden a un pago de Pagos. `recurringFlows()` detecta ingresos y gastos fijos que se repiten (2 de los últimos 3 meses, monto ±15 %, fecha ±3 días; gastos solo en categorías de 6 o menos al mes) y los suma o resta una vez, el día que tocan, si no llegaron ya ni están en Pagos (pagados o no). Los cobros pendientes de Pagos siguen entrando el día que vencen. Un pago o cobro pendiente que ya se anotó como gasto o ingreso (mismo monto ±2 %, ±10 % en otra moneda, hasta 10 días después o poco antes: 5 días en pagos, 1 en cobros, para que el sueldo de la semana pasada no tape el de esta) se da por hecho en `cashflow()` y la proyección (`settledPays()`), para no contarlo dos veces; cada movimiento sirve para un solo pago y primero lo toman los ya marcados. Un gasto cuenta como pago de Pagos si el monto es igual (±2 %), o parecido (±10 %) si se pagó en otra moneda. Tampoco cuenta en el ritmo las compras fuera de lo normal: 4 veces o más la mediana de su categoría en 90 días (u 8 veces la de todos los gastos si la categoría tiene menos de 4), salvo que en esos 90 días haya otro gasto de la categoría de al menos la mitad (así el mercado semanal sí cuenta). Prueba: `tests/flujo.test.js` (alquiler, comida diaria, sueldo, suscripción, cobro, televisor y mercado semanal).
- **«Cierre del mes» con curva con degradado, íconos y gasto diario editable (08-12-2026, opción B; 14-12-2026, ritmo editable; 15-12-2026, opción A visual + degradado):** la burbuja de «Libre para usar» muestra el gasto por día en una píldora tocable (`#cf-rate`, con `· fijado` cuando lo cambiaste) y el botón «Cómo se calcula» (`#cf-how`); ambos abren `#pr-sheet` (`drawPr()`, título «Cierre de ‹mes›»). Arriba va el monto estimado de fin de mes en grande con píldora de estado («Cerrarías en positivo» en verde o «En rojo el …» en coral) y la curva día a día de Hoy a fin de mes (`#pr-spark`) con degradado inferior, guías punteadas y punto final como el gráfico de Inicio; debajo, «Tu ritmo diario» con `−` y `+` (`#pr-dec`, `#pr-inc`), monto tocable (`#pr-val` → `#pr-inp`, sin abrir el teclado solo, guardado en `state.prRate` en `save()`, `load()` y `sanitizeData()`) y botón «Promedio» (`#pr-reset`). Luego el resumen corto con puntos de color (`#pr-math`), «Dónde se te va» y «Dejados fuera del promedio» con los íconos y colores de cada categoría (`CAT_ICON`, `colorFor`), sin párrafos explicativos largos, y «Ocultar del Inicio» (`#pr-hide`) abajo. En cuentas nuevas (< 14 días), «Fijar un gasto por día ahora» (`#pr-set-man`) activa la estimación sin esperar. Prueba: `tests/pr.test.js`.
- **Cobros posibles (08-12-2026, opción A):** en la hoja de cobro, «¿Qué tan seguro es?» Seguro · Posible (`#pg-seg-w`, `pgPos`; solo en cobros). Guarda `posible: true` en el cobro (y en su serie). Lo posible no entra en «Por cobrar», ni en la proyección ni en el déficit; `cashflow().porCobrarPosible` lo suma aparte y «Cómo se calcula» muestra «Si llega lo posible (+X): Y» bajo el fin de mes. En la lista de Pagos dice «Posible». Los selectores Pago/Cobro y Seguro/Posible van centrados. Prueba: `tests/posible.test.js`.
- **Cuentas nuevas (08-12-2026, opción B):** los primeros 14 días (`LEARN_DAYS`, contados desde la primera cuenta o el primer movimiento, `learnDays()`) la predicción no usa gasto por día y `cashflow()` da `aprendiendo: { dias, faltan }` sin `proyMes`, `proySemana` ni `calc`; el aviso de rojo por pagos sigue. En la burbuja, «A fin de mes (estimado)» muestra el botón «En N días» (`#cf-learn`) que abre la misma hoja (`#pr-sheet`) como «Tu predicción del mes»: anillo N/14, «Cuando esté lista verás» (gasto por día, cierre del mes, en qué se va) y un adelanto borroso. Prueba: `tests/aprende.test.js`.
- **Detalle de la meta (08-12-2026, opción A; 15-12-2026, curva con degradado como Inicio):** la hoja `#gd-sheet` (`fillGd()`) muestra monto grande y centrado, «de X · N %», barra lisa (`.gd-bar`), píldoras «Te faltan» y «Lista en mes año» (o «Lograda el…»), la curva en una burbuja con degradado inferior, guías punteadas, línea base y punto con aro como el gráfico de Inicio (`goalSpark()`, con ID de degradado único para Safari) y «Al ritmo actual de X por mes», «Para lograrla» en 6 y 12 meses en filas (`.pr-card`/`.pr-row`), últimos aportes o movimientos en burbuja y Retirar/Editar como píldoras centradas con «Eliminar meta» debajo. Prueba: `tests/meta.test.js`.
- **Apple Pay:** `?guardar=1&gasto=…&comercio=…` anota el gasto solo, con «Deshacer». La guía está en el atajo de Siri.

## Repositorio y ramas

- **Repositorio:** `Orbe7Apps/Orbe-Finanzas` (antes `Gllm57/misgastos`).
- **`main`:** la versión principal. La web de Orbe Apps abre la demo en `/Orbe-Finanzas/?demo`, así que la app pública sale de GitHub Pages de `Orbe7Apps/Orbe-Finanzas`. Comprobar en GitHub → Settings → Pages que la rama sea `main`.
- **`multi-pais`:** se mantiene idéntica a `main` en `index.html`. Siempre se une `main` hacia `multi-pais`.
- **Ramas `claude/…`:** ramas de trabajo de cada sesión.

### Cómo se publica un cambio

1. Commit en la rama de trabajo.
2. Push de la rama.
3. Llevar el cambio a `main` sin commit de unión (fast-forward) y hacer push.
4. Unir `main` en `multi-pais` y hacer push.
5. Revisar que no queden diferencias: `git diff --quiet main multi-pais -- index.html`.

## Pruebas

Están en `tests/` y se corren en Chromium con Playwright. Ver [`tests/LEEME.md`](../tests/LEEME.md). Lo que pasan no prueba el comportamiento en el iPhone real: gestos, teclado y Safari hay que verlos en el teléfono.

## Decisiones tomadas

- Un solo `index.html`, sin frameworks; todo en español.
- **Inicio:**
  - Por defecto, «Sin gráfico» (el total grande). Al empezar, la persona elige el modo viendo cómo se vería cada uno.
  - Ingresos, Gastos y Ahorrado ocultos por defecto; se despliegan con la píldora, en todos los modos.
  - El «≈ $» va debajo del total, no al lado.
- **Orbes:** el de Metas usa la misma configuración que el de Inicio. Los arcos se dibujan como curvas continuas, porque Safari dibujaba mal los tramos cortos.
- **Nuevo movimiento:** se eligió la opción C de la maqueta, con fichas de Cuenta, Fecha y Nota. Se quitaron las subcategorías y el campo grande de nota.
- **Montos rápidos:** solo en plantillas, con el título «Montos rápidos (opcional)» y sin texto de explicación.
- **Colores:** todos los temas (incluido Orbe morado) usan 11 tonos de su propio color, sin arcoíris; en blanco y negro, nada de color.
- **Hojas altas con el teclado:** se eligió la opción B, «se ajusta»: si la hoja no cabe sobre el teclado, se ajusta al espacio y muestra el campo, en vez de quedar con lo de arriba fuera de la pantalla.
- **Subida de la hoja con el teclado:** se eligió la opción B de la maqueta, «Junto al teclado» (sin esperar al teclado ni saltar). La primera vez, sin altura recordada, sube cuando el teclado avisa.
- **Pantalla de carga:** se eligió la opción A de la maqueta, «Órbitas»: cada anillo gira a su ritmo (el del medio al revés) y el punto central late con un halo relleno. Sin barra de carga. En blanco y negro el anillo interior usa `--sp3`, que pasa a `--ink`. **Salida (08-12-2026):** el dueño vio un salto y que Inicio se asomaba a medio armar mientras la carga se iba (fundido con zoom encima de Inicio, que ya animaba). Eligió la opción B de una maqueta grabada, «El logo se recoge»: anillos y nombre se achican y se desvanecen sobre el fondo (0,36 s), y luego el fondo se aclara mientras Inicio sube. Mientras está `html.hold`, `main`, la barra y el + quedan invisibles. El aviso «¿… sigue en …?» (`.cq-alert`) tenía retraso sin `backwards` y parpadeaba al entrar; se arregló.
- **Flechas de cambio de mes:** dibujadas con máscara SVG, no con los caracteres ‹ ›, que en el iPhone quedaban descentrados.
- **Ritmo de las animaciones (04-12-2026):** se eligió la opción B de la maqueta, «Lento y suave»: todas las animaciones duran un 60 % más y usan la curva `cubic-bezier(0.33, 0.2, 0.15, 1)` (`--spring`), que arranca suave y frena largo; los rebotes se cambiaron por `cubic-bezier(0.3, 1.12, 0.4, 1)` (`--bounce`). Se dejaron igual los toques (0,1 s o menos, y el hundirse de los botones), las animaciones que se repiten sin fin y lo que acompaña al teclado del iPhone (la hoja que sube con él y `#cloud-sheet`). Las esperas en JS atadas a una animación también se alargaron. **Ajuste (07-12-2026):** al dueño le parecieron muy lentas y eligió la opción B, «Intermedio», de una segunda maqueta: ahora duran un 30 % más que las originales (por ejemplo, abrir una hoja 0,8 s), con la misma curva suave. **Ajuste (08-12-2026):** pidió un poco más rápido y eligió la opción A de una tercera maqueta: ahora duran un 15 % más que las originales, un 12 % menos que antes (abrir una hoja 0,71 s), con la misma curva. Al agregar una animación nueva, usar estas mismas duraciones y curvas.
- **Inicio de sesión:** el correo se pasa a minúsculas y la contraseña no se escribe con mayúscula automática.

## Pendiente

- **Evolución de Orbe (06-12-2026):** plan aprobado en [`DIAGNOSTICO_EVOLUCION_ORBE.md`](DIAGNOSTICO_EVOLUCION_ORBE.md). Fase 0 hecha (`cashflow()`). Fase 1: «Escribe o dicta» hecho (opción A); la nota a mano también recuerda. Transferir ya está a un toque (botón ⇄ de Cuentas en Inicio), así que no se cambió. Fase 2: «Libre para usar» en Inicio hecho (opción A). Fase 3: aviso de límite antes de guardar hecho (opción B). Patrones nuevos hechos. Importar del banco hecho (opción B, 07-12-2026). Fase 3 cerrada; sigue la fase 4 (inglés, con maqueta).

- **Revisión de animaciones (28-11-2026):** se midieron cuadro a cuadro en el simulador (`tests/anim.test.js`) la carga, las hojas, el teclado, la fila nueva del Historial y las pestañas, en claro, oscuro y blanco y negro. Se arreglaron dos fallos: la hoja daba un tirón hacia atrás al empezar a subir o bajar con el teclado, y al guardar con el teclado abierto saltaba de golpe hacia abajo. Falta confirmarlo en el iPhone.

- **Cuentas compartidas con otra persona:**
  - Propuesta: invitar con un código; las dos personas ven el saldo y los movimientos, y cada movimiento muestra quién lo anotó.
  - Falta que el dueño decida si las dos pueden anotar o solo una.
  - Necesita backend en Supabase. No hay nada hecho.
- **Hojas aún sin el estilo de monto grande:** el retiro de la Bóveda (`fzr-monto`), que se arma en el momento.
- **Teclado del iPhone (28-11-2026):** el dueño vio que al agregar un movimiento toda la página subía de más y el campo se perdía arriba. Se arregló dejando la página quieta mientras se escribe en una hoja; falta confirmarlo en el teléfono.
- **Teclado del iPhone:** el dueño confirmó en el teléfono (27-11-2026) que la hoja sube bien junto con el teclado al escribir la nota. Falta confirmar en las demás hojas que no se ve el fondo detrás (`#kb-fill`).
- **Orbe de Metas en el iPhone:** el dueño dijo que no se movía igual que el de Inicio. Ya comparten configuración, pero en el simulador no se encontró la diferencia de movimiento; confirmar en el teléfono.
- **Lista vieja de pendientes:** comisiones bancarias automáticas, correos propios con Resend (necesita dominio), legal y contacto, tableta y computadora, Asesor y regla «Sobrante del mes». Venía del antiguo `PENDIENTES.md` (ya borrado); se copia abajo.

### Pendientes anteriores

- **Atajo de Siri:** el iPhone abre el enlace en Safari, que guarda los datos aparte. Para que el gasto llegue a la app instalada, la persona debe iniciar sesión en los dos.
- **Correos propios con Resend:** necesita dominio; ver `supabase/LEEME.md`.
- **Legal:**
  - Correo de contacto en la política de privacidad y en los términos.
  - Activar «Leaked password protection» en Supabase.
  - Revisión de un abogado: referido de Binance y metas compartidas.
- **Supabase:** poner la dirección pública en Site URL y Redirect URLs.
- **Diseño en tableta y computadora:**
  - Barra de abajo con ancho máximo.
  - «+» y ✦ junto al contenido.
  - Banderas de países como imágenes, porque en Windows se ven como letras.
- **Comisiones automáticas, en este orden:**
  1. Comisión fija por cuenta.
  2. Resumen de comisiones.
  3. Comisión por operación, con interruptor «Sin comisión esta vez».
- **Ahorro forzoso:**
  - Falta la pestaña Asesor y la regla «Sobrante del mes» (apartar el 50 % de lo no gastado).
  - Falta el recordatorio con la app cerrada, que necesita un servidor de notificaciones.

## Siguiente paso

1. El dueño prueba en el iPhone tres cosas: el teclado en las hojas, el orbe de Metas y la nueva hoja «Nuevo movimiento».
2. Decidir cómo funcionan las cuentas compartidas (quién puede anotar) y hacer primero una maqueta.
3. Pasar el retiro de la Bóveda al estilo de monto grande.
