# Pruebas de Orbe

Pruebas automáticas que abren `index.html` en Chromium (Playwright), simulando un iPhone 15, con los datos de ejemplo de `datos.js`.

## Cómo correrlas

Necesitas Node y Playwright con Chromium. En las sesiones en la nube de Claude Code ya vienen instalados.

Correr todas:

```bash
bash tests/run.sh
```

Correr solo algunas:

```bash
bash tests/run.sh c sum
```

Cada prueba imprime ✓ o «✗ FALLA», y al final se ven los errores de la página. Las capturas se guardan en `tests/out/`, que no se sube al repositorio.

## Qué prueba cada una

| Archivo | Qué revisa |
|---|---|
| `anim.test.js` | Animaciones medidas cuadro a cuadro: carga, abrir hoja, subir y bajar con el teclado, guardar con el teclado abierto, fila nueva, pestañas y «reducir movimiento» |
| `kbtipo.test.js` | Teclado numérico y de letras, y el iPhone desplazando la pantalla: la hoja sube una sola vez, sin pasarse y volver |
| `kbnota.test.js` | Con el teclado abierto, la hoja de Nuevo movimiento sube y el monto y la nota quedan a la vista |
| `c.test.js` | Nuevo movimiento: fichas de Cuenta, Fecha y Nota, número que salta y guardado |
| `bigsave.test.js` | Pago, transferencia, ahorro y meta se guardan con el monto grande |
| `patrones.test.js` | Patrones del diagnóstico: pagos que se repiten, comercio repetido y día de la semana |
| `limaviso.test.js` | Aviso de límite en Nuevo movimiento: 80 %, pasarse, semanal o mensual, ingresos y sin límite |
| `importar.test.js` | Importar del banco: formatos CSV y .xlsx, repetidos, categorías, nada se guarda antes de «Agregar» |
| `cf.test.js` | «Libre para usar» en Inicio: el número, el detalle al tocarlo, que se recuerda, el ojito de ahorros y el aviso de déficit |
| `qx.test.js` | Escribe o dicta: el intérprete (monto, moneda, cuenta, fecha, categoría y nota), que la hoja se llena sin guardar y que Agregar guarda una sola vez |
| `flujo.test.js` | `cashflow()`: disponible, reservado, comprometido, libre, proyecciones (ritmo del día a día, sin gastos fijos; cobros, ingresos y gastos fijos esperados) y déficit; y que el saldo de arriba y «cuánto puedo gastar hoy» quedan iguales que en `main` |
| `pr.test.js` | «Cómo se calcula»: el gasto por día en la burbuja de «Libre para usar», la hoja con la cuenta de fin de mes, las categorías y lo que queda fuera del promedio, en claro, oscuro y blanco y negro |
| `posible.test.js` | Cobros posibles: Seguro/Posible en la hoja de cobro (centrado, solo en cobros), que no se suman a fin de mes, «Si llega lo posible» en «Cómo se calcula» y «Posible» en la lista |
| `aprende.test.js` | Cuentas nuevas: los primeros 14 días sin estimaciones, «A fin de mes · En N días», la hoja «Tu predicción del mes» y que el aviso de rojo por pagos sigue |
| `hcal.test.js` | Historial: «Gastos por día» plegado a la semana de hoy, «Ver todo el mes» y separación de la búsqueda |
| `sum.test.js` | La píldora «este mes» despliega u oculta el resumen y se recuerda |
| `notrend.test.js` | Modos del gráfico de Inicio: mes, 30 días y sin gráfico |
| `hero.test.js` | Total de Inicio y «≈ $» debajo |
| `kb.test.js` | Relleno detrás del teclado (el teclado se simula) |
| `tone.test.js` | Tonos del color de la app; arcoíris en Orbe; nada de color en blanco y negro |
| `orb3d.test.js` | Gestos de los dos orbes: girar de lado y desplazar en vertical |
| `dot.test.js` | Centro en punto de los orbes, que crece al elegir |
| `gchart.test.js` | Tarjetas y gráficos de cada meta |
| `catgrp.test.js` | Selector de categorías por grupos y buscador |
| `new.test.js` | Montos rápidos en plantillas, inicio de sesión y Apple Pay |
| `onbtrend.test.js` | Paso de bienvenida para elegir el gráfico |
| `ai.test.js` | Resumen con IA |
| `nav.test.js` | Flechas de cambio de mes centradas |

## Ojo

- **No reemplazan probar en el iPhone:** el teclado, los gestos y Safari se comportan distinto.
- **Fallas falsas:** si la máquina va lenta, alguna prueba de tiempos (por ejemplo, «se recuerda tras recargar» en `sum`) puede fallar. Córrela sola antes de buscar un error.
- **Si cambias algo a propósito**, actualiza la prueba que lo revisa.
