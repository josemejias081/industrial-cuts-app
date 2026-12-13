# Auditoría del README

**Fecha:** 13 de diciembre de 2026
**Archivo auditado:** [`README.md`](../README.md) (309 líneas), en `main` después del merge del PR #9 (`b4d1673`)
**Método:** lectura completa y comparación de cada afirmación con el código, `package.json`, los workflows, `LICENSE` y el sitio publicado.
**Alcance:** solo el README. No se modificó ningún archivo, salvo la creación de este informe.

---

## 1. Resumen

| Criterio | Estado | Nota |
|---|---|---|
| Exactitud técnica | 🟡 Buena, con errores puntuales | Las claves de `localStorage`, las dependencias, las versiones, los scripts y el CI coinciden con el código. Las secciones generales siguen describiendo solo dos herramientas. |
| Actualización | 🔴 Parcial | El módulo de curvado aparece en Funcionalidades y en Estructura, pero no en la introducción, Inicio, Flujo recomendado, Revisión manual, Criterios de cálculo ni Limitaciones. |
| Estructura | 🟡 Mejorable | La sección «Demo online» quedó dentro de «Ejecución local», entre la opción 1 y la opción 2. No hay índice. |
| Completitud profesional | 🔴 Incompleta | Faltan capturas, índice, guía de contribución, historial de versiones, glosario, contacto y una nota de privacidad. |
| Estilo y redacción | 🟢 Bueno | Español claro y consistente. Explica bien los criterios de cálculo. |
| Coherencia de marca y licencia | 🟡 Por confirmar | El README y `LICENSE` atribuyen la propiedad a «Mejias Group C.A.»; la app firma «by Invertya». |

**Estado global: unos 65/100.** Es una buena base, precisa en lo técnico, pero no está al día con el módulo de curvado y le faltan las secciones que se esperan en un README profesional. Con las correcciones de la sección 3 llega a unos 85/100; con las de la sección 4, a 100.

---

## 2. Lo que está bien (comprobado)

- **Claves de `localStorage`:** las 12 de la tabla coinciden exactamente con las del código (`indcut-theme`, 10 claves `wf_*` y `wf_curvado`). No falta ni sobra ninguna.
- **Dependencias:** las versiones y los nombres de archivo de Lucide 1.89.0, jsPDF 4.2.1, AutoTable 5.0.9 y Tailwind 3.4.17 coinciden con `js/vendor/` y `package.json`. Existe `js/vendor/licencias/`.
- **Recursos externos:** solo se carga la tipografía Inter de Google Fonts (`css/plate.css` y `css/index.css`), tal como dice el README.
- **Node:** `engines >= 18` en `package.json`, y el CI prueba con Node 18 y 24.
- **CI y publicación:** el workflow de pruebas se ejecuta en cada PR y el de publicación en cada push a `main`. Ambos ejecutan `check`, `test` y `check:css`, y no publican si alguno falla.
- **Reglas de cálculo:** el kerf solo entre cortes, el criterio estricto y el aviso de kerf, las 10 estrategias de empaquetado y el ejemplo de 1498,5 mm coinciden con el código y con las pruebas.
- **Botones de borrado:** «Limpiar» en barras (`tubular.html`) y «Borrar todo» en placas (`plate.html`) existen, como dice el texto.
- **Datos corruptos:** las tres páginas descartan los datos guardados que no son válidos y usan los valores por defecto (`storage.js` y `cargarEstado` en `js/bending.js`).
- **Sitio publicado:** la URL de la demo responde, y las cuatro páginas están publicadas.

---

## 3. Problemas encontrados

### 🔴 Críticos: información incorrecta o desactualizada

| # | Línea | Problema | Corrección propuesta |
|---|---|---|---|
| C1 | 3 | La introducción solo menciona barras, perfiles, placas y tableros, y solo PDF. | Añadir el curvado de tubos y chapas y la exportación DXF. |
| C2 | 15 | «Acceso centralizado a las herramientas de corte lineal y corte 2D». | «…de corte lineal, corte 2D y curvado». |
| C3 | 223 | «…conservan la configuración, el pedido de **la otra** herramienta…». Ahora hay tres herramientas, y Curvado no tiene botón de borrado. | «…de las otras herramientas…». Indicar que Curvado guarda sus datos y no tiene botón de borrado. |
| C4 | 254–262 | El flujo recomendado solo cubre barras y placas («Agrega las piezas…»). El curvado tiene otro flujo: sin lista de piezas y con cálculo en vivo. | Añadir un flujo para el curvado o generalizar el actual. |
| C5 | 284, 286, 290 | La revisión manual habla de «las tres páginas», de la navegación entre `index`, `tubular` y `plate`, y de «los dos tipos de PDF». | Cuatro páginas, incluir `bending.html`, tres tipos de PDF más el DXF, y añadir las comprobaciones del curvado: los cinco tipos, un arco parcial, una pieza que no cabe y abrir el DXF. |
| C6 | 112 | «La aplicación **está preparada** para publicarse…». Ya está publicada. | «La aplicación se publica automáticamente en…». |

### 🟡 Importantes: estructura, coherencia y vacíos

| # | Línea | Problema | Corrección propuesta |
|---|---|---|---|
| I1 | 92–132 | «Demo online» está intercalada entre la opción 1 (Python) y la opción 2 (Ruby) de «Ejecución local». La opción 2 queda bajo el título equivocado. | Mover «Demo online» antes o después de «Ejecución local». |
| I2 | 227–252 | «Criterios de cálculo» no explica el curvado (fibra neutra, cuerda, flecha, margen recto, redondeo hacia arriba, pieza continua). | Añadir una subsección «Curvado» con las fórmulas y un ejemplo verificado (tubo 50×50×3, Ø int 2000: corte 1910,1 mm). |
| I3 | 293–298 | Las limitaciones no mencionan el curvado. | Añadir: sin compensación de springback; sin radio mínimo por perfil; el DXF no se ha validado aún en CAD ni en el software del láser; el anidado de los sectores de láser no se hace en la app. |
| I4 | 5 y 17 | La línea 5 dice «escritorio y laptops»; la 17, «responsive… móvil». La decisión del proyecto es que el móvil es solo de consulta. | Decirlo explícitamente: «En móvil, solo consulta de planos; cargar pedidos y generar el PDF se hace en escritorio». |
| I5 | 94 | «Puede abrirse directamente desde el sistema de archivos»: **no se pudo comprobar** en esta auditoría. | Probar `file://` en Chrome y Firefox con las cuatro páginas, el PDF y el DXF. Si falla algo, recomendar solo el servidor local. |
| I6 | 268 | «No hay dependencias que instalar» para las pruebas. Es cierto para `npm test`, pero `npm run check:css`, que el CI ejecuta, necesita `npm install`. | Precisar: «`npm test` y `npm run check` no necesitan instalar nada; `build:css` y `check:css` necesitan `npm install`». |
| I7 | 278 | Dice que el CI ejecuta `test` y `check`, pero omite `check:css`. | Añadir `check:css` y que se prueba con Node 18 y 24. |
| I8 | 307–309 | La licencia dice «© Mejias Group C.A.». La app firma «IndCut Pro by Invertya», y la marca oficial del proyecto es Invertya. | **Decisión del titular:** confirmar quién es el titular legal y quién la marca. Si es intencionado, explicarlo en una línea: «IndCut Pro es una marca de Invertya, propiedad de Mejias Group C.A.». |
| I9 | 134–172 | En la estructura faltan `js/vendor/licencias/`, los nombres de los workflows (`tests.yml` y `pages.yml`) y el contenido de `docs/`. Además, el comentario de `plano-curvado.js` rompe la alineación. | Completar el árbol y alinear los comentarios. |

### 🟢 Menores: estilo

- Línea 223: «Si algún dato guardado está corrupto…» va mejor en su propio párrafo o en una nota.
- Línea 243: un párrafo de 9 líneas. Conviene dividirlo en una lista: estrategias, desempate y resultados.
- Hay mezcla de «chapa», «tablero» y «placa». Conviene fijarlas en el glosario (ver la sección 4).

---

## 4. Lo que falta para un README profesional

| Sección | Prioridad | Contenido sugerido |
|---|---|---|
| **Capturas de pantalla** | Alta | Una por herramienta (barras, placas, curvado) y una página de ejemplo del PDF, en `docs/img/`. Es lo primero que mira quien llega al repositorio. |
| **Índice** | Alta | Enlaces a las secciones: el README pasa de 300 líneas. |
| **Resumen inicial** | Alta | Bajo el título, una frase de valor, el enlace a la demo y las tres herramientas en viñetas. |
| **Insignias** | Media | Estado del CI (Pruebas y Publicar), versión y licencia. |
| **Guía de contribución / flujo de trabajo** | Media | Una rama por cambio, PR con las pruebas en verde y merge normal (no squash) a `main`, que publica en Pages. Incluir el aviso de que, si la publicación falla de forma transitoria, hay que lanzar una ejecución nueva y no «re-run failed jobs». |
| **Historial de versiones** | Media | `CHANGELOG.md` o una sección breve. `package.json` dice 0.1.0, y ya hay 9 PR fusionados (curvado, empaquetado, PDF vectorial…). |
| **Glosario** | Media | Kerf, retazo, guillotina, fibra neutra, cuerda, flecha, margen recto, desarrollo. Ayuda a operarios y a nuevos desarrolladores. |
| **Privacidad** | Media | «Los datos no salen del navegador; no hay servidor ni analítica». Es un buen argumento comercial. |
| **Compatibilidad** | Baja | Navegadores probados y sus versiones, en lugar de «navegador moderno». |
| **Solución de problemas** | Baja | El PDF no se descarga, los datos se pierden al limpiar el navegador, falla la publicación de Pages. |
| **Contacto / soporte** | Baja | A quién escribir: Invertya. |
| **Arquitectura** | Baja | Un párrafo o diagrama: páginas → `js/core` (puro, probado) → salidas (PDF, DXF), y el patrón de primitivas que comparten el SVG y el PDF del curvado. |

---

## 5. Plan para llegar al 100 %

1. **Corregir lo crítico (C1–C6) y lo importante (I1–I9).** Es solo texto, menos de una hora. El punto I8 necesita que decidas tú. → unos 85/100
2. **Añadir el índice, el resumen inicial, las insignias y la nota de privacidad.** → unos 90/100
3. **Hacer las capturas y añadir el glosario y la sección de compatibilidad.** Las capturas hay que tomarlas de la app publicada. → unos 95/100
4. **Crear `CHANGELOG.md`, la guía de contribución, la solución de problemas y el contacto.** Revisar el resultado con alguien que no conozca el proyecto. → 100/100

**Decisiones que te tocan:**
- **Titular de la licencia** frente a la marca: Mejias Group C.A. o Invertya (I8).
- **Alcance en móvil:** ¿se documenta como «solo consulta» (I4)?
- **Idioma:** ¿el README solo en español, o también una versión en inglés (`README.en.md`) si el servicio se va a ofrecer fuera?
- **Versión:** ¿pasar a 0.2.0 con el módulo de curvado?
