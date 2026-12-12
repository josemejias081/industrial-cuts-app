# Diseño cerrado: Módulo de Curvado (IndCut Pro)

**Estado:** diseño aprobado por el usuario el 12 de diciembre de 2026. Todavía no hay código.
**Repositorio:** este (`industrial-cuts-app`, IndCut Pro by Invertya). No va en el ERP de Rails.
**Material de partida:** [`curvado_idea_original.md`](curvado_idea_original.md), [`boceto_curvado_laser.jpg`](boceto_curvado_laser.jpg)

---

## 1. Patrón a seguir (el mismo que en los módulos existentes)

| Aspecto | Patrón actual | Módulo de curvado |
|---|---|---|
| Stack | Sitio estático en HTML, JS y Tailwind compilado, sin servidor | Página `bending.html` y una tarjeta nueva en `index.html` |
| Cálculo | Módulos puros en `js/core/` (UMD: navegador con `window.IndCutCore` y Node con `require`) | `js/core/bending.js` (geometría pura) |
| Pruebas | `node:test` en `tests/` y `npm test` | `tests/bending.test.js` (y `tests/dxf.test.js`) |
| Entradas | `leerNumero`, que admite coma o punto; todo en mm | Lo mismo |
| Plano en pantalla | `div` posicionados en % (solo rectángulos) | **SVG** |
| PDF | jsPDF vectorial (`plano-pdf.js`) más `report.js` (observaciones, firma y pie) | `js/core/plano-curvado.js`; arcos dibujados con curvas Bézier; reutiliza `report.js` |
| DXF | No existe | `js/core/dxf.js` propio (texto ASCII con entidades LINE y ARC), sin librerías |
| Persistencia | `localStorage` con claves `wf_*` | `wf_curvado` |
| Reutilización | `linear.js` (barras, FFD) y `packing.js` (guillotina 2D) | Se reutilizan para el plan de cortes dentro del módulo |
| Flujo de trabajo | Una rama por paso, PR y merge normal a `main` (publica en GitHub Pages) | Lo mismo |

Para que el plano en pantalla y el del PDF coincidan, el núcleo genera una lista de **primitivas** (arco, línea, cota y texto) que dibujan tanto el SVG como el PDF.

Si se añaden clases de Tailwind, hay que ejecutar `npm run build:css`; si `css/tailwind.css` no está al día, la CI falla.

---

## 2. Entradas

**Comunes a todos los tipos:**
- **Diámetro**, con un selector de cara: **interior** (por defecto), eje o exterior.
- **Ángulo total**: 360° por defecto; se admiten arcos parciales (por ejemplo, 180° en 3 piezas).
- **Cantidad de piezas N**: todas iguales.
- **Margen recto por extremo** (lo ingresa el usuario). Esas puntas se cortan y se desechan después de curvar. No aplica al láser.

**Datos de cada tipo:**

| Tipo | Datos | Radio neutro Rn | Margen | Pieza que se corta |
|---|---|---|---|---|
| Tubo redondo | Ø, espesor | R_int + Ø/2 | Sí | Barra de L + 2m |
| Tubo cuadrado | Lado, espesor | R_int + lado/2 | Sí | Barra de L + 2m |
| Tubo rectangular | Alto × ancho × espesor, **y qué lado queda en el plano del círculo** | R_int + lado_en_plano/2 | Sí | Barra de L + 2m |
| Chapa rolada (de perfil) | Espesor (la cara que apoya en la superficie) y ancho (la altura) | R_int + e/2 | Sí | Rectángulo de (L + 2m) × ancho |
| Chapa a láser | **Ø interior y Ø exterior**, espesor | No aplica | **No** | Sector de corona |

En los tubos, el espesor no cambia Rn (la fibra neutra pasa por el eje). Se usa para la descripción y, en el futuro, para avisar de radios mínimos.

**Datos para el plan de cortes, dentro del mismo módulo:**
- **Tubos:** largo de la barra comercial y kerf.
- **Chapa rolada:** medida de la chapa comercial (3000×1500 o 2000×1000), kerf y si se permite rotar.
- **Láser:** ninguno.

---

## 3. Fórmulas

- θ = ángulo total / N
- Desarrollo: L = Rn · θ (θ en radianes)
- **Largo de corte = L + 2 × margen**
- **Cuerda:** c = 2 · R · sen(θ/2)
- Flecha: h = R · (1 − cos(θ/2))
- La cuerda y la flecha se muestran **en la cara elegida en el selector**, y las otras dos caras en letra más pequeña.
- **Láser:** cuerda y arco interior y exterior. Rectángulo que ocupa la pieza (con θ ≤ 180°): ancho = 2·Re·sen(θ/2), alto = Re − Ri·cos(θ/2).
- Cálculo interno en mm con doble precisión. **Se muestra con 1 decimal** en pantalla y en el PDF; el DXF lleva la precisión completa.
- Casos borde que hay que tratar: N = 1 con 360° (la cuerda es 0, así que se muestra el diámetro); θ > 180° (el rectángulo que ocupa la pieza cambia).
- Springback: **fuera del MVP**. El operario ajusta la máquina hasta que la cuerda y la flecha coincidan con el plano.

### Casos de prueba verificados a mano

| Caso | Datos | Resultado esperado |
|---|---|---|
| Círculo básico | Ø1000, 4 piezas | Cuerda 707,11 · flecha 146,45 · arco 785,40 |
| Tubo cuadrado | 50×50×3, Ø int 2000 (R int 1000), 4 piezas, margen 150 | Rn 1025 · L 1610,07 · corte 1910,07 · cuerda int/eje/ext 1414,21 / 1449,57 / 1484,92 · flecha en el eje 300,22 |
| Chapa rolada | 8 mm, ancho 500, Ø int 2000, 4 piezas, margen 100 | Rn 1004 · L 1577,08 · corte 1777,08 × 500 · cuerda int/ext 1414,21 / 1425,53 · flecha int 292,89 |
| Láser | Ø int 1000, Ø ext 1200, 6 piezas | θ 60° · cuerda ext/int 600 / 500 · arco ext/int 628,32 / 523,60 · rectángulo 600 × 166,99 |

---

## 4. Plano acotado (según el boceto)

**Recuadro 1: el aro completo**
- Círculos interior y exterior, con sus ejes de centro.
- Cotas del Ø interior y del Ø exterior.
- Divisiones numeradas y ángulo de cada pieza.
- En un arco parcial, se dibuja solo el arco.

**Recuadro 2: la pieza, aparte**
- El arco de la pieza.
- **Cuerda**, flecha, los dos radios y el ángulo.
- **Tubo y chapa rolada:** los tramos rectos del margen en otro color, el desarrollo y el largo total de corte.
- **Láser:** cuerda interior y exterior, arcos y el rectángulo que ocupa.

**Debajo:** una tabla con cantidad, material, desarrollo, margen y largo de corte.

---

## 5. Plan de cortes dentro del módulo, sin enviar nada a otros módulos

Todo se resuelve en la página de curvado para ahorrar clics:

- **Tubos:** se reparten las N piezas (L + 2m) en barras con `distribuirBarras` de `linear.js`. Se muestran las barras y el sobrante, como en Barras y perfiles.
- **Chapa rolada:** se colocan los N rectángulos (L + 2m) × ancho sobre las chapas con el empaquetado en guillotina de `packing.js`. Se muestra el plano de cortes, como en Placas.
- **Barra continua (informativo):** el sistema compara en pantalla dos opciones: «piezas por separado: X barras, sobrante Y» frente a «una barra continua cortada después: X barras, sobrante Y». Con la barra continua, el margen se pierde 2 veces en lugar de 2×N. Solo se muestra cuando el largo cabe en la barra.

**Reglas que se mantienen de los otros módulos:**
- El kerf solo se cuenta entre cortes, nunca en el borde.
- Si una pieza no cabe en la barra o en la chapa, no se corta más corta: el sistema muestra un aviso para anotarlo en Observaciones (empalme o chapa más larga).
- En chapa, el corte es siempre en guillotina.

---

## 6. Salidas (botones)

| Tipo | Botones |
|---|---|
| Tubos | **PDF**: plano de curvado y plan de cortes de barras, en un solo documento |
| Chapa rolada | **PDF**: plano de curvado y plano de corte de chapas, en un solo documento |
| Chapa a láser | **DXF** (la pieza a escala 1:1 en mm) y **PDF** (plano acotado) |

Todos los PDF usan el mismo encabezado, las observaciones, la firma del operario y el pie de los otros reportes (`report.js`).

---

## 7. Fuera del MVP (para más adelante)

- Compensación de springback por material.
- Espirales, elipses, arcos carpaneles y virolas cónicas.
- Librería de perfiles comerciales, con su inercia y su radio mínimo de curvado (avisos).
- Modo inverso: medir la cuerda y la flecha de una pieza y obtener el radio.
- Aprovechamiento de retales.
- Anidado de los sectores de láser en la chapa (lo hace el software del láser con el DXF).
