# IndCut Pro

IndCut Pro es una herramienta web para planificar cortes industriales sobre barras, perfiles, placas y tableros. Permite distribuir piezas, considerar el kerf de corte, visualizar los planos de trabajo y exportar reportes PDF para producción.

La aplicación está diseñada como una interfaz estática, ligera y orientada al uso diario en computadoras de escritorio y laptops.

## Estado actual

El proyecto se encuentra en fase de MVP funcional. Las herramientas principales, la persistencia local, la visualización de cortes y la exportación PDF están implementadas. Todavía no es una plataforma multiusuario ni utiliza un servidor o una base de datos.

## Funcionalidades

### Inicio

- Acceso centralizado a las herramientas de corte lineal y corte 2D.
- Navegación consistente entre las páginas de la aplicación.
- Interfaz responsive para escritorio, laptop, tablet y móvil.

### Barras y perfiles

Disponible en [`tubular.html`](tubular.html).

- Configuración de la longitud de la barra base.
- Carga de medidas y cantidades de cortes.
- Distribución automática de cortes sobre las barras disponibles.
- Cálculo del kerf entre cortes.
- Visualización proporcional de cortes y espacios de kerf.
- Cálculo del sobrante por barra y del sobrante total.
- Persistencia local del proyecto.
- Exportación de un reporte PDF con:
  - Encabezado del proyecto.
  - Kerf y longitud de barra.
  - Tabla de barras, cantidades, medidas y sobrantes.
  - Recuadro para observaciones.
  - Espacio para firma del operario y fecha.

### Placas y tableros

Disponible en [`plate.html`](plate.html).

- Selección de medidas comerciales:
  - `3000 x 1500 mm`.
  - `2000 x 1000 mm`.
- Configuración de costo y kerf.
- Opción para permitir o impedir la rotación de piezas.
- Carga de descripción, largo, ancho y cantidad de piezas.
- Distribución automática sobre una o varias chapas.
- Validación de piezas que no caben en la medida seleccionada.
- Visualización de planos rectangulares proporcionales.
- Identificación de retazos recuperables.
- Persistencia local del pedido, el tipo y espesor de chapa, el kerf, el costo y la opción de rotación.
- Exportación de reportes PDF con:
  - Encabezado consistente con el reporte de perfiles.
  - Tabla superior de cantidad, descripción, largo y ancho.
  - Plano de corte vectorial por tablero: nítido a cualquier zoom, con el texto seleccionable y cada rótulo ajustado al tamaño de su pieza.
  - Recuadro para observaciones.
  - Firma del operario y fecha.

### Curvado de tubos y chapas

Disponible en [`bending.html`](bending.html). Diseño completo en [`docs/curvado/diseno_modulo_curvado.md`](docs/curvado/diseno_modulo_curvado.md).

- Tipos de material: tubo redondo, cuadrado y rectangular (indicando qué lado queda en el plano del círculo), chapa rolada (curvada por el espesor y colocada de perfil) y chapa a láser (segmentos de aro cortados planos).
- Diámetro medido por la cara interior, el eje o la exterior; ángulo total (arcos parciales) y número de piezas iguales.
- Cálculo sobre la fibra neutra: ángulo, desarrollo, cuerda, flecha y arco de cada cara.
- Margen recto por extremo (el tramo que la curvadora deja sin curvar): el largo de corte es el desarrollo más dos márgenes, redondeado hacia arriba a 0,1 mm.
- Cálculo en vivo, sin botones: el plano y los resultados se actualizan al escribir.
- Plano acotado en pantalla (SVG) y en el PDF: el aro completo con sus divisiones y diámetros, y la pieza aparte con la cuerda, la flecha y los tramos rectos.
- Plan de cortes en el propio módulo: las piezas de tubo se reparten en barras (como en Barras y perfiles) y las de chapa rolada en chapas comerciales (como en Placas y tableros), con kerf.
- Comparación con curvar una sola pieza continua y cortarla después, que pierde el margen recto solo dos veces.
- Salidas: PDF con el plano, las tablas y el plan de cortes; en chapa a láser, además, DXF de la pieza a escala 1:1 en mm.

### Sistema visual

- Modo claro y modo oscuro.
- Preferencia inicial basada en `prefers-color-scheme`.
- Preferencia elegida por el usuario persistida en `localStorage`.
- Contraste de color cuidado para facilitar la lectura de los textos principales.
- Navegación por teclado y estados de foco visibles.
- Iconos de Lucide para acciones y estados.

## Requisitos

- Navegador moderno con soporte para:
  - JavaScript ES6+.
  - `localStorage`.
  - CSS Grid y Flexbox.
  - `window.matchMedia`.
- No necesita conexión a internet: todas las bibliotecas van incluidas (solo la tipografía Inter se carga desde Google Fonts).
- No se requiere Node.js, Ruby, Rails ni un proceso de compilación para ejecutar la aplicación actual.

## Ejecución local

La aplicación puede abrirse directamente desde el sistema de archivos. Para una experiencia más consistente, se recomienda usar un servidor HTTP local.

### Opción 1: servidor con Python

Desde la raíz del proyecto:

```bash
python3 -m http.server 8000
```

Después abre:

```text
http://localhost:8000/
```

## Demo online

La aplicación está preparada para publicarse automáticamente mediante GitHub Pages:

```text
https://josemejias081.github.io/industrial-cuts-app/
```

Cada cambio enviado a la rama `main` dispara el workflow de publicación definido en [`.github/workflows/pages.yml`](.github/workflows/pages.yml).

### Opción 2: servidor con Ruby

Si Ruby está disponible:

```bash
ruby -run -e httpd . -p 8000
```

Después abre:

```text
http://localhost:8000/
```

## Estructura del proyecto

```text
industrial-cuts-app/
├── index.html
├── tubular.html
├── plate.html
├── bending.html
├── css/
│   ├── common.css
│   ├── tailwind.css       # generado con npm run build:css
│   ├── index.css
│   ├── plate.css
│   ├── bending.css
│   └── tubular.css
├── js/
│   ├── common.js          # tema claro/oscuro e iconos
│   ├── tubular.js         # página de barras y perfiles
│   ├── plate.js           # página de placas y tableros
│   ├── bending.js         # página de curvado
│   ├── vendor/            # bibliotecas de terceros con versión fijada
│   └── core/              # lógica sin DOM, probada con node:test
│       ├── linear.js      # distribución de cortes lineales
│       ├── packing.js     # empaquetado 2D en guillotina
│       ├── input.js       # lectura y validación de entradas
│       ├── storage.js     # lectura segura de localStorage
│       ├── report.js      # partes comunes de los PDF
│       ├── plano-pdf.js   # plano vectorial de cada chapa en el PDF
│       ├── bending.js     # geometría del curvado y plan de cortes
│       ├── plano-curvado.js # plano acotado del curvado (SVG y PDF)
│       └── dxf.js         # DXF de la pieza de chapa a láser
├── docs/                  # documentación de diseño (no se publica)
├── tests/                 # pruebas automatizadas (npm test)
├── package.json           # solo para desarrollo: no hace falta para ejecutar la app
├── tailwind.config.js     # configuración de Tailwind (desarrollo)
├── tailwind.input.css     # entrada de Tailwind (desarrollo)
├── LICENSE
└── .github/workflows/     # pruebas en cada PR y publicación en GitHub Pages
```

## Dependencias

Las bibliotecas se sirven desde el propio repositorio, con la versión fijada en el nombre del archivo, en `js/vendor/`:

| Biblioteca | Versión | Archivo | Uso |
| --- | --- | --- | --- |
| [Lucide](https://lucide.dev) | 1.89.0 | `lucide-1.89.0.min.js` | Iconos de interfaz. |
| [jsPDF](https://github.com/parallax/jsPDF) | 4.2.1 | `jspdf-4.2.1.umd.min.js` | Generación de PDF. |
| [jsPDF AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) | 5.0.9 | `jspdf-autotable-5.0.9.min.js` | Tablas en PDF. |

Las licencias de estas bibliotecas están en `js/vendor/licencias/`. Se descargaron del registro de npm y se comprobó su integridad. Para actualizar una, sustituye el archivo por el de la nueva versión con el nuevo número en el nombre y cambia la referencia en las páginas.

Los estilos de [Tailwind CSS](https://tailwindcss.com) 3.4.17 están compilados en `css/tailwind.css`, también incluido en el repositorio. La aplicación no necesita compilación para ejecutarse: el archivo solo hay que regenerarlo al añadir o cambiar clases de Tailwind en el HTML o el JS.

```bash
npm install
```

```bash
npm run build:css
```

Si `css/tailwind.css` no está al día, las comprobaciones de GitHub Actions fallan.

La única dependencia externa que queda es la tipografía [Inter](https://fonts.google.com/specimen/Inter), cargada desde Google Fonts. Si no está disponible, se usa la fuente del sistema.

## Persistencia local

La aplicación no utiliza una base de datos. Los datos se guardan en el navegador mediante `localStorage`.

Claves principales:

| Clave | Uso |
| --- | --- |
| `indcut-theme` | Preferencia de modo claro u oscuro. |
| `wf_longitud` | Longitud de barra base. |
| `wf_kerf` | Kerf utilizado para barras y perfiles. |
| `wf_kerf_configured` | Indica que el usuario ya configuró el kerf de barras. |
| `wf_cortes` | Pedido de cortes lineales. |
| `wf_tipo_chapa` | Medida comercial de chapa seleccionada. |
| `wf_espesor_chapa` | Espesor informativo de la chapa. |
| `wf_biz_2d` | Pedido de piezas para placas y tableros. |
| `wf_kerf_2d` | Kerf utilizado para placas y tableros. |
| `wf_precio_tablero` | Costo por tablero. |
| `wf_rotar_2d` | Permitir rotación de piezas (`1` o `0`). |
| `wf_curvado` | Datos del módulo de curvado (tipo, medidas, barra o chapa y kerf). |

La información es específica del navegador y del dispositivo. Limpiar los datos del sitio elimina los proyectos almacenados localmente.

Los botones "Limpiar" (barras) y "Borrar todo" (placas) piden confirmación y borran solo el pedido de su herramienta: conservan la configuración, el pedido de la otra herramienta y el tema. Si algún dato guardado está corrupto o no es válido, la aplicación lo descarta y usa los valores por defecto.

Los proyectos no se sincronizan entre dispositivos y no se recuperan automáticamente después de borrar los datos del navegador. Antes de una operación de producción conviene conservar el PDF exportado o implementar una estrategia de respaldo.

## Criterios de cálculo

### Cortes lineales

La longitud ocupada por una barra se calcula como:

```text
suma de las medidas de corte + (cantidad de cortes - 1) x kerf
```

El kerf se aplica entre cortes, pero no se suma después del último corte de la barra.

### Placas y tableros

El algoritmo utiliza espacios libres rectangulares con cortes de guillotina (de lado a lado, aptos para sierra, guillotina o disco). Considera el kerf al determinar si una pieza cabe en orientación normal o rotada. Cuando una pieza no cabe en ninguna chapa abierta, se crea una nueva.

Para cada pedido se prueban 10 estrategias y se elige la que usa menos chapas. Cada estrategia combina un orden de piezas (por área, intercalado, por lado mayor o por perímetro), una forma de elegir el hueco y la orientación de cada pieza, y una forma de partir el sobrante. Las dos primeras son las del algoritmo original, así que el resultado nunca usa más chapas que antes. Si varias estrategias empatan en chapas, se elige la que necesita menos cortes (en guillotina, cortes = piezas + retazos − 1 en cada chapa): es más sencilla de cortar y deja menos recortes sueltos, por ejemplo paneles iguales en paralelo en lugar de orientaciones mezcladas. Si también empatan, se elige la que deja el retazo más grande. Las otras ocho se eligieron midiendo 3000 pedidos aleatorios. Con ellas se ahorra en torno a un 4,5 % de chapas, por ejemplo 3 piezas de 1200 x 800 con rotación caben en paralelo en una chapa de 3000 x 1500 en lugar de dos (sin rotación siguen haciendo falta dos: solo cabe una fila de 800 y dos piezas de 1200 por fila), y el cálculo sigue siendo inmediato (unos milisegundos por pedido y menos de medio segundo con 800 piezas).

Igual que en barras, el kerf se aplica solo entre piezas y no en el borde de la chapa: una pieza del tamaño exacto de la chapa cabe, y dos piezas de 1498,5 mm con un kerf de 3 mm ocupan exactamente 3000 mm. Los retazos se muestran en medidas reales, ya descontado el kerf.

### Medidas, kerf y aviso de kerf

- Las medidas y el kerf admiten decimales (por ejemplo, 2,5 o 3,2 mm). La cantidad debe ser un número entero mayor que 0.
- Se rechazan medidas negativas o iguales a 0, y piezas que no caben en el material seleccionado.
- No se permite reducir la barra, cambiar la medida de chapa ni desactivar la rotación si alguna pieza del pedido dejaría de caber.
- Criterio estricto: una pieza nunca se planifica más corta por culpa del kerf. Si el kerf obliga a usar más barras o tableros que un corte sin kerf, la pantalla y el PDF muestran un aviso para que el planificador lo revise y, si procede, lo anote en Observaciones.

## Flujo recomendado

1. Abre `index.html`.
2. Selecciona barras y perfiles o placas y tableros.
3. Define las medidas de material y el kerf antes de cargar el pedido.
4. Agrega las piezas y revisa el plano generado.
5. Comprueba sobrantes, retazos y distribución.
6. Exporta el PDF para producción.
7. Completa las observaciones y la firma del operario en el reporte.

## Validación y mantenimiento

### Pruebas automatizadas

La lógica de cálculo, validación, almacenamiento y reportes vive en `js/core/` y se prueba con el ejecutor de pruebas integrado en Node.js (versión 18 o superior). No hay dependencias que instalar.

```bash
npm test
```

```bash
npm run check
```

`npm test` ejecuta las pruebas de `tests/` y `npm run check` comprueba la sintaxis de todos los scripts. GitHub Actions ejecuta ambos en cada pull request y antes de cada publicación en GitHub Pages: si fallan, no se publica.

### Revisión manual

Antes de entregar cambios:

1. Comprueba que las tres páginas se abren sin errores en la consola del navegador.
2. Prueba el cambio de tema en modo claro y oscuro.
3. Verifica la navegación entre `index.html`, `tubular.html` y `plate.html`.
4. Prueba el kerf con valor cero y con un valor positivo.
5. En placas, valida ambas medidas comerciales y piezas rotadas.
6. Comprueba que una pieza que no cabe genere un mensaje claro.
7. Genera los dos tipos de PDF y revisa tablas, planos, observaciones y firma.
8. Prueba el layout en una pantalla de escritorio y una ventana reducida.

## Limitaciones actuales

- La persistencia es local y no permite colaboración entre usuarios.
- No existe autenticación ni control de permisos.
- La distribución utiliza heurísticas de empaquetado; no garantiza una solución matemáticamente óptima para todos los pedidos.
- Las validaciones de producción deben confirmar tolerancias, sentido del corte, material, herramienta y margen técnico antes de fabricar.

## Próximos pasos

- Añadir importación y exportación de pedidos en un formato estructurado.
- Incorporar historial de trabajos y copias de seguridad.
- Validar los resultados con talleres y operadores de producción.
- Evaluar usuarios, permisos y almacenamiento remoto para una futura versión multiusuario.

## Licencia

Software propietario. © Mejias Group C.A. Todos los derechos reservados. Consulta [`LICENSE`](LICENSE).
