# IndCut Pro

[![Pruebas](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/tests.yml/badge.svg)](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/tests.yml)
[![Publicar en GitHub Pages](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/pages.yml/badge.svg)](https://github.com/josemejias081/industrial-cuts-app/actions/workflows/pages.yml)
![Versión](https://img.shields.io/badge/versi%C3%B3n-0.2.0-blue)
![Licencia](https://img.shields.io/badge/licencia-propietaria-lightgrey)

**Español** · [English](README.en.md)

Planificación de cortes y curvado para talleres metalmecánicos: reparte barras y chapas con el menor desperdicio, calcula piezas curvadas y genera planos listos para producción.

**[Abrir la demo →](https://josemejias081.github.io/industrial-cuts-app/)**

- **Barras y perfiles:** reparte cortes lineales sobre barras, con kerf, y muestra el sobrante de cada barra.
- **Placas y tableros:** coloca piezas rectangulares sobre chapas comerciales con cortes de guillotina y señala los retazos aprovechables.
- **Curvado de tubos y chapas:** divide un aro en piezas, calcula la cuerda, la flecha y el largo de corte con el margen recto de la curvadora, y genera el plano acotado en PDF y, para láser, en DXF.

Funciona en el navegador, sin instalación ni servidor. Los datos no salen del equipo.

![Página de inicio de IndCut Pro](docs/img/index.png)

## Índice

- [Estado del proyecto](#estado-del-proyecto)
- [Funcionalidades](#funcionalidades)
- [Uso](#uso)
- [Criterios de cálculo](#criterios-de-cálculo)
- [Requisitos y compatibilidad](#requisitos-y-compatibilidad)
- [Ejecución local](#ejecución-local)
- [Privacidad y datos](#privacidad-y-datos)
- [Arquitectura](#arquitectura)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Dependencias](#dependencias)
- [Desarrollo](#desarrollo)
- [Solución de problemas](#solución-de-problemas)
- [Limitaciones](#limitaciones)
- [Hoja de ruta](#hoja-de-ruta)
- [Glosario](#glosario)
- [Licencia y titularidad](#licencia-y-titularidad)

## Estado del proyecto

**Versión 0.2.0 — MVP funcional.** Las tres herramientas, la persistencia local, los planos en pantalla y la exportación a PDF y DXF están implementados y cubiertos por pruebas automatizadas. Todavía no hay cuentas de usuario, servidor ni base de datos. El historial de cambios está en [`CHANGELOG.md`](CHANGELOG.md).

**Dispositivos:** la aplicación está pensada para escritorio y portátil. En tablet y móvil la interfaz se adapta y sirve para **consultar** planos y resultados; la carga de pedidos y la exportación de PDF y DXF se recomiendan en escritorio.

## Funcionalidades

### Barras y perfiles

Página [`tubular.html`](tubular.html).

![Barras y perfiles](docs/img/tubular.png)

- Longitud de barra y kerf configurables.
- Pedido de medidas y cantidades.
- Reparto automático de los cortes sobre las barras (First Fit Decreasing).
- Barras dibujadas a escala, con los cortes y el kerf.
- Sobrante de cada barra y sobrante total.
- Aviso cuando el kerf obliga a usar más barras que un corte sin kerf.
- Reporte PDF: encabezado, kerf y longitud de barra, tabla de barras con medidas y sobrantes, observaciones y firma del operario con fecha.

### Placas y tableros

Página [`plate.html`](plate.html).

![Placas y tableros](docs/img/plate.png)

- Chapas comerciales de `3000 x 1500 mm` y `2000 x 1000 mm`, con espesor informativo.
- Costo por chapa, kerf y opción de permitir la rotación de las piezas.
- Pedido con descripción, largo, ancho y cantidad.
- Colocación automática sobre una o varias chapas, siempre con cortes de guillotina.
- Planos a escala, inversión, eficiencia y costo del desperdicio.
- Retazos recuperables de más de 300 x 300 mm.
- Reporte PDF con la tabla de piezas y el plano vectorial de cada chapa (nítido a cualquier zoom, con el texto seleccionable), observaciones y firma.

### Curvado de tubos y chapas

Página [`bending.html`](bending.html). Diseño completo en [`docs/curvado/diseno_modulo_curvado.md`](docs/curvado/diseno_modulo_curvado.md).

![Curvado de tubos y chapas](docs/img/bending.png)

- **Cinco tipos de material:**
  - tubo redondo;
  - tubo cuadrado;
  - tubo rectangular, indicando qué lado queda en el plano del círculo;
  - chapa rolada: curvada por el espesor y colocada de perfil;
  - chapa a láser: segmentos de aro cortados planos, sin pasar por la curvadora.
- **Datos:** diámetro medido por la cara interior, el eje o la exterior (en láser, Ø interior y exterior), ángulo total (admite arcos parciales), número de piezas iguales y margen recto por extremo.
- **Resultados:** ángulo de cada pieza, desarrollo, largo de corte, y la cuerda, la flecha y el arco de cada cara (interior, eje y exterior).
- **Cálculo en vivo:** los resultados y el plano se actualizan al escribir. Los errores de entrada se muestran en la página.
- **Plano acotado** en pantalla (SVG) y en el PDF: el aro completo con sus piezas numeradas y sus diámetros, y la pieza aparte con la cuerda, la flecha y los tramos rectos del margen.
- **Plan de cortes dentro del módulo:** las piezas de tubo se reparten en barras, como en Barras y perfiles, y las de chapa rolada en chapas comerciales, como en Placas y tableros.
- **Pieza continua:** compara con curvar una sola pieza y cortarla después, que pierde el margen recto solo dos veces.
- **Salidas:** PDF con el plano, las tablas y el plan de cortes. En chapa a láser, además, **DXF** de la pieza a escala 1:1 en milímetros.

### Interfaz

- Navegación entre las tres herramientas desde el encabezado de cualquier página, con la actual resaltada.
- Modo claro y oscuro: la preferencia inicial sigue al sistema (`prefers-color-scheme`) y la elegida se guarda en el navegador.
- Estados de foco visibles y controles accesibles con teclado.
- Iconos de [Lucide](https://lucide.dev).

## Uso

### Barras y perfiles, y placas y tableros

1. Abre la aplicación y elige la herramienta.
2. Define el material (longitud de barra o medida de chapa) y el kerf **antes** de cargar el pedido.
3. Añade las piezas: el plan se recalcula con cada cambio.
4. Revisa la distribución, los sobrantes y los retazos.
5. Exporta el PDF y completa en papel las observaciones y la firma del operario.

### Curvado

1. Elige el tipo de material y completa la sección.
2. Indica el diámetro y la cara por la que se mide, el ángulo total, las piezas y el margen recto de tu curvadora.
3. Comprueba el largo de corte, la cuerda y la flecha de la cara de referencia y el plano de la pieza.
4. Para tubos y chapa rolada, indica el material para cortar (largo de barra o chapa comercial) y el kerf, y revisa el plan de cortes.
5. Exporta el PDF y, si es chapa a láser, el DXF.

## Criterios de cálculo

### Cortes lineales

La longitud ocupada por una barra es:

```text
suma de las medidas de corte + (cantidad de cortes - 1) x kerf
```

El kerf se aplica entre cortes, pero no después del último corte de la barra.

### Placas y tableros

El algoritmo trabaja con espacios libres rectangulares y **cortes de guillotina** (de lado a lado, aptos para sierra, guillotina o disco). Considera el kerf al decidir si una pieza cabe en orientación normal o girada, y abre una chapa nueva cuando una pieza no cabe en ninguna de las abiertas.

- **Estrategias:** para cada pedido se prueban 10 estrategias. Cada una combina un orden de piezas (por área, intercalado, por lado mayor o por perímetro), una forma de elegir el hueco y la orientación, y una forma de partir el sobrante. Las dos primeras son las del algoritmo original, así que el resultado nunca usa más chapas que antes; las otras ocho se eligieron midiendo 3000 pedidos aleatorios.
- **Desempate:** gana el plan con menos chapas; si empatan, el de **menos cortes** (en guillotina, cortes = piezas + retazos − 1 en cada chapa), que es más sencillo de cortar; y si siguen empatados, el que deja el retazo más grande.
- **Resultado:** en torno a un 4,5 % menos de chapas. Por ejemplo, 3 piezas de 1200 x 800 con rotación caben en paralelo en una chapa de 3000 x 1500 en lugar de dos. El cálculo tarda unos milisegundos por pedido y menos de medio segundo con 800 piezas.

Igual que en barras, el kerf solo cuenta entre piezas y no en el borde de la chapa: una pieza del tamaño exacto de la chapa cabe, y dos piezas de 1498,5 mm con un kerf de 3 mm ocupan exactamente 3000 mm. Los retazos se muestran en medidas reales, ya descontado el kerf.

### Curvado

Todo se calcula sobre la **fibra neutra**, la línea que no se estira ni se comprime al curvar:

| Material | Radio neutro (Rn) |
|---|---|
| Tubo redondo | R interior + Ø / 2 |
| Tubo cuadrado | R interior + lado / 2 |
| Tubo rectangular | R interior + lado en el plano / 2 |
| Chapa rolada | R interior + espesor / 2 |

Para cada pieza, con N piezas y un ángulo total α:

```text
ángulo        θ = α / N
desarrollo    L = Rn · θ            (θ en radianes)
cuerda        c = 2 · R · sen(θ / 2)
flecha        h = R · (1 − cos(θ / 2))
largo de corte = L + 2 × margen recto, redondeado hacia arriba a 0,1 mm
```

La cuerda y la flecha se dan para la cara de referencia (la del diámetro introducido) y para las otras dos. En la pieza continua se cuentan N desarrollos, un kerf entre piezas y el margen solo en los dos extremos.

**Ejemplo verificado en las pruebas:** tubo cuadrado de 50 x 50 x 3, Ø interior 2000, 4 piezas y margen de 150 mm → Rn = 1025 mm, desarrollo 1610,1 mm, **largo de corte 1910,1 mm**, cuerda interior 1414,2 mm.

### Medidas, kerf y avisos

- Las medidas y el kerf admiten decimales con coma o punto (por ejemplo, 2,5 o 3,2 mm). Las cantidades son números enteros mayores que 0.
- Se rechazan las medidas negativas o iguales a 0 y las piezas que no caben en el material seleccionado.
- No se puede reducir la barra, cambiar la medida de la chapa ni desactivar la rotación si alguna pieza del pedido dejaría de caber.
- **Criterio estricto:** una pieza nunca se planifica más corta. Si el kerf obliga a usar más barras o chapas que un corte sin kerf, o si una pieza curvada no cabe en el material, la pantalla y el PDF lo avisan para que el planificador lo anote en Observaciones.

## Requisitos y compatibilidad

- Navegador actual de escritorio: Chrome, Edge o Firefox. Las versiones recientes de Safari deberían funcionar, pero no se prueban de forma sistemática.
- JavaScript, `localStorage`, CSS Grid y Flexbox activados.
- **Sin conexión:** todas las bibliotecas van incluidas en el repositorio. Solo la tipografía Inter se carga desde Google Fonts; sin conexión se usa la fuente del sistema.
- Para ejecutar la aplicación no hace falta Node.js, ni compilar, ni servidor de aplicaciones.

## Ejecución local

Sirve la carpeta del proyecto con cualquier servidor HTTP estático. Desde la raíz:

```bash
python3 -m http.server 8000
```

O, si tienes Ruby:

```bash
ruby -run -e httpd . -p 8000
```

Después abre `http://localhost:8000/`.

> Usa un servidor local en lugar de abrir los archivos con doble clic (`file://`): en ese modo el comportamiento de `localStorage` y de las descargas cambia según el navegador, y no se prueba.

### Demo publicada

La aplicación se publica automáticamente en **https://josemejias081.github.io/industrial-cuts-app/** con cada cambio que entra en `main`, mediante el workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

## Privacidad y datos

- **Los datos no salen del navegador.** No hay servidor, cuentas, cookies de seguimiento ni analítica.
- Los pedidos y la configuración se guardan en el `localStorage` del navegador y del dispositivo que se usa.
- Limpiar los datos del sitio borra los proyectos guardados, y estos no se sincronizan entre dispositivos. Conserva el PDF exportado como respaldo de cada trabajo.
- Los botones «Limpiar» (barras) y «Borrar todo» (placas) piden confirmación y borran solo el pedido de su herramienta: conservan la configuración, los datos de las otras herramientas y el tema. El curvado guarda sus datos automáticamente y no tiene botón de borrado.
- Si algún dato guardado está corrupto o no es válido, la aplicación lo descarta y usa los valores por defecto.

<details>
<summary>Claves de <code>localStorage</code></summary>

| Clave | Uso |
| --- | --- |
| `indcut-theme` | Modo claro u oscuro. |
| `wf_longitud` | Longitud de la barra base. |
| `wf_kerf` | Kerf de barras y perfiles. |
| `wf_kerf_configured` | Indica que el usuario ya configuró el kerf de barras. |
| `wf_cortes` | Pedido de cortes lineales. |
| `wf_tipo_chapa` | Medida comercial de chapa seleccionada. |
| `wf_espesor_chapa` | Espesor informativo de la chapa. |
| `wf_biz_2d` | Pedido de placas y tableros. |
| `wf_kerf_2d` | Kerf de placas y tableros. |
| `wf_precio_tablero` | Costo por chapa. |
| `wf_rotar_2d` | Permitir la rotación de piezas (`1` o `0`). |
| `wf_curvado` | Datos del curvado: tipo, medidas, barra o chapa y kerf. |

</details>

## Arquitectura

```text
Páginas (HTML + js/*.js)        leen el formulario, dibujan resultados y exportan
        │
        ▼
Núcleo (js/core/*.js)           cálculo puro, sin DOM ni localStorage, probado con node:test
  linear.js · packing.js        reparto en barras y empaquetado en guillotina
  bending.js                    geometría del curvado y plan de cortes
  input.js · storage.js         validación de entradas y lectura segura de datos guardados
        │
        ▼
Salidas
  report.js · plano-pdf.js      partes comunes del PDF y plano vectorial de chapas (jsPDF)
  plano-curvado.js              plano del curvado: primitivas comunes → SVG (pantalla) y PDF
  dxf.js                        DXF R12 de la pieza de chapa a láser
  logo.js                       logo: una geometría para el SVG y el encabezado del PDF
```

Cada módulo del núcleo se carga como script clásico en el navegador (expone `window.IndCutCore`) y con `require()` en Node para las pruebas. El plano del curvado se describe una sola vez como primitivas (arco, círculo, línea, cota, texto), y dos dibujantes las convierten en SVG y en PDF, así lo que se ve en pantalla y lo que se imprime es siempre lo mismo.

## Estructura del proyecto

```text
industrial-cuts-app/
├── index.html                inicio
├── tubular.html              barras y perfiles
├── plate.html                placas y tableros
├── bending.html              curvado
├── css/
│   ├── common.css            tema y estilos compartidos
│   ├── index.css
│   ├── tubular.css
│   ├── plate.css             también es el tema base de bending.html
│   ├── bending.css
│   └── tailwind.css          generado con npm run build:css
├── img/logo/              logo, favicon e icono para móviles
├── js/
│   ├── common.js             tema claro/oscuro e iconos
│   ├── tubular.js            página de barras y perfiles
│   ├── plate.js              página de placas y tableros
│   ├── bending.js            página de curvado
│   ├── core/                 lógica sin DOM (ver Arquitectura)
│   └── vendor/               bibliotecas de terceros con versión fijada
│       └── licencias/        licencias de esas bibliotecas
├── tests/                    pruebas automatizadas (npm test)
├── docs/                     diseño, auditorías y capturas (no se publica)
│   ├── curvado/
│   ├── marca/                logo completo en claro y oscuro, y propuestas
│   └── img/
├── .github/workflows/
│   ├── tests.yml             pruebas en cada pull request
│   └── pages.yml             pruebas y publicación en GitHub Pages
├── package.json              solo para desarrollo
├── tailwind.config.js        configuración de Tailwind (desarrollo)
├── tailwind.input.css        entrada de Tailwind (desarrollo)
├── CHANGELOG.md
├── LICENSE
├── README.md
└── README.en.md
```

## Dependencias

Las bibliotecas se sirven desde el propio repositorio, en `js/vendor/`, con la versión fijada en el nombre del archivo:

| Biblioteca | Versión | Archivo | Uso |
| --- | --- | --- | --- |
| [Lucide](https://lucide.dev) | 1.89.0 | `lucide-1.89.0.min.js` | Iconos de la interfaz. |
| [jsPDF](https://github.com/parallax/jsPDF) | 4.2.1 | `jspdf-4.2.1.umd.min.js` | Generación de PDF. |
| [jsPDF AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) | 5.0.9 | `jspdf-autotable-5.0.9.min.js` | Tablas en PDF. |

Sus licencias están en `js/vendor/licencias/`. Se descargaron del registro de npm y se comprobó su integridad. Para actualizar una, sustituye el archivo por el de la nueva versión, con el número nuevo en el nombre, y cambia la referencia en las páginas.

Los estilos de [Tailwind CSS](https://tailwindcss.com) 3.4.17 están compilados en `css/tailwind.css`, también incluido en el repositorio. La única dependencia externa en ejecución es la tipografía [Inter](https://fonts.google.com/specimen/Inter).

## Desarrollo

### Preparación

Node.js 18 o superior, solo para desarrollo:

```bash
npm install
```

### Comandos

| Comando | Qué hace | ¿Necesita `npm install`? |
| --- | --- | --- |
| `npm test` | Ejecuta las pruebas de `tests/` con el ejecutor integrado de Node. | No |
| `npm run check` | Comprueba la sintaxis de todos los scripts. | No |
| `npm run build:css` | Regenera `css/tailwind.css`. Hazlo al añadir o cambiar clases de Tailwind. | Sí |
| `npm run check:css` | Falla si `css/tailwind.css` no está al día. | Sí |

### Integración continua

GitHub Actions ejecuta `check`, `test` y `check:css` con Node 18 y 24 en cada pull request ([`tests.yml`](.github/workflows/tests.yml)), y otra vez antes de cada publicación en GitHub Pages ([`pages.yml`](.github/workflows/pages.yml)): si algo falla, no se publica. Solo se publican los HTML, `css/`, `js/` e `img/`; las pruebas, `docs/` y la configuración quedan fuera.

### Flujo de trabajo

1. Crea una rama por cambio desde `main`.
2. Añade o actualiza las pruebas del núcleo junto con el cambio.
3. Abre un pull request y espera a que las pruebas pasen.
4. Fusiona con un **merge commit** (no squash). Al entrar en `main`, la aplicación se publica.
5. Comprueba la página publicada.
6. Anota el cambio en [`CHANGELOG.md`](CHANGELOG.md).

### Revisión manual antes de publicar

1. Las cuatro páginas abren sin errores en la consola del navegador.
2. La navegación entre `index.html`, `tubular.html`, `plate.html` y `bending.html` funciona desde el logo y desde el menú de módulos, que resalta la página actual.
3. El modo claro y el oscuro se ven bien.
4. El kerf funciona con valor cero y con un valor positivo, y con decimales.
5. En placas: las dos medidas comerciales y las piezas giradas.
6. En curvado: los cinco tipos, un arco parcial y una pieza que no cabe en la barra o la chapa.
7. Una pieza que no cabe genera un mensaje claro.
8. Los tres tipos de PDF muestran bien tablas, planos, observaciones y firma, y el DXF abre en un programa de CAD.
9. El diseño funciona en escritorio y en una ventana estrecha.

## Solución de problemas

| Problema | Causa probable y solución |
| --- | --- |
| Desaparecieron los pedidos guardados | Se borraron los datos del sitio, o se usa otro navegador u otro dispositivo. Los datos son locales: conserva los PDF como respaldo. |
| El PDF o el DXF no se descargan | El navegador bloquea las descargas del sitio: permítelas en su configuración. Si abriste la página con `file://`, usa un servidor local. |
| La tipografía se ve distinta | No hay conexión con Google Fonts: se usa la fuente del sistema. No afecta a los cálculos. |
| La CI falla en «Comprobar CSS de Tailwind generado» | Se cambiaron clases sin regenerar el CSS. Ejecuta `npm run build:css` y haz commit de `css/tailwind.css`. |
| La publicación en Pages falla con «No artifacts named github-pages» | Es un fallo transitorio. Lanza una ejecución nueva del workflow (*Run workflow* sobre `main`). **No** uses «Re-run failed jobs»: sube un segundo artefacto con el mismo nombre y falla con «Multiple artifacts». |

## Limitaciones

- La persistencia es local: no hay colaboración, cuentas ni permisos.
- La colocación de placas usa heurísticas: no garantiza el óptimo matemático en todos los pedidos.
- Curvado:
  - no compensa la recuperación elástica (springback): el operario ajusta la curvadora hasta que la cuerda y la flecha coinciden con el plano;
  - no avisa del radio mínimo de curvado de cada perfil;
  - los sectores de láser no se anidan en la chapa dentro de la aplicación: eso lo hace el software del láser con el DXF;
  - el DXF todavía no se ha validado en un programa de CAD ni en el software del láser.
- Antes de fabricar, confirma las tolerancias, el sentido del corte, el material, la herramienta y el margen técnico.

## Hoja de ruta

- Validar el DXF y los resultados con talleres y operarios.
- Importación y exportación de pedidos en un formato estructurado.
- Historial de trabajos y copias de seguridad.
- Curvado: compensación de springback por material, librería de perfiles con radio mínimo y modo inverso (de cuerda y flecha a radio).
- Usuarios, permisos y almacenamiento remoto para una versión multiusuario.

## Glosario

| Término | Significado |
| --- | --- |
| **Kerf** | Material que se pierde en cada corte por el grosor de la herramienta (disco, sierra, láser). |
| **Sobrante / retazo** | Material que queda sin usar en una barra o una chapa. Un retazo recuperable es uno lo bastante grande para otro trabajo. |
| **Guillotina** | Corte recto de lado a lado de la pieza o del trozo de chapa, como el de una sierra o una cizalla. |
| **Fibra neutra** | Línea de la sección que no se estira ni se comprime al curvar. Su longitud es el desarrollo. |
| **Desarrollo** | Longitud del arco sobre la fibra neutra: la longitud recta de material que se convierte en la pieza curvada. |
| **Cuerda** | Distancia en línea recta entre los dos extremos de un arco. Sirve para verificar la pieza en el taller. |
| **Flecha (sagita)** | Distancia máxima entre la cuerda y el arco. |
| **Margen recto** | Tramo de cada extremo que la curvadora no puede curvar. Se corta y se desecha. |
| **Cara de referencia** | Cara (interior, eje o exterior) por la que se mide el diámetro y se verifican la cuerda y la flecha. |

## Licencia y titularidad

**IndCut Pro** es propiedad de **Mejias Group C.A.** Se ofrece como servicio independiente o integrado en la plataforma **Invertya**.

Software propietario. © 2026 Mejias Group C.A. Todos los derechos reservados. Consulta [`LICENSE`](LICENSE). El código es visible en este repositorio, pero eso no concede ningún derecho de uso, copia ni distribución.
