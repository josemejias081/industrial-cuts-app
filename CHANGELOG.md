# Historial de cambios

Todos los cambios relevantes de IndCut Pro se anotan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [versionado semántico](https://semver.org/lang/es/).

## Sin publicar

### Añadido

- Logo propio de IndCut Pro: una «C» de sectores de aro con la «I» dentro. Aparece en el encabezado de las cuatro páginas, como favicon, como icono para móviles y en el encabezado de los tres PDF.
- `js/core/logo.js`: una sola geometría para el SVG y el PDF, con pruebas.
- Navegación entre módulos en el encabezado de todas las páginas (Barras, Placas y Curvado), con el módulo actual resaltado. En móvil se muestran solo los iconos.
- Título, categoría y descripción del módulo al inicio de cada herramienta.
- Logo completo en `docs/marca/` con el texto convertido en trazos (Inter Black), también en PNG.

### Cambiado

- El pie de los PDF dice solo «IndCutPro - Página X de Y», sin «by Invertya».

## 0.2.0 - 2026-12-13

### Añadido

- Módulo de **curvado de tubos y chapas** (`bending.html`), en el PR #9:
  - cinco tipos de material: tubo redondo, tubo cuadrado, tubo rectangular, chapa rolada y chapa a láser;
  - cálculo de la fibra neutra, el desarrollo, el largo de corte con el margen recto, y la cuerda, la flecha y el arco de cada cara;
  - plano acotado en pantalla (SVG) y en el PDF, generado con las mismas primitivas;
  - plan de cortes en barras o chapas dentro del módulo, y comparación con la pieza continua;
  - exportación DXF (R12, en mm) para chapa a láser.
- Tarjeta de curvado en la página de inicio.
- README en inglés (`README.en.md`), con capturas de pantalla, índice, glosario, arquitectura, guía de desarrollo y solución de problemas.
- Este historial de cambios.

### Cambiado

- README revisado según la auditoría de `docs/auditoria_readme.md`, con la titularidad aclarada: IndCut Pro es propiedad de Mejias Group C.A. y se ofrece de forma independiente o integrado en Invertya.
- En móvil, la aplicación se documenta como de consulta.

## 0.1.0 - 2026-12-10

Primera versión con número, que reúne el trabajo previo a la etapa de mantenimiento.

### Añadido

- Herramienta de **barras y perfiles**: reparto First Fit Decreasing, kerf entre cortes, sobrantes y reporte PDF.
- Herramienta de **placas y tableros**: empaquetado en guillotina, rotación opcional, retazos recuperables, costos y reporte PDF.
- Algoritmos extraídos a `js/core/` con pruebas de caracterización (PR #1).
- Validación de entradas, decimales y kerf solo entre piezas, sin contar el borde de la chapa (PR #2).
- Lectura segura de los datos guardados, borrado acotado a cada herramienta y firma del PDF dentro de la hoja (PR #3).
- Plano 2D adaptable al tamaño de la pantalla (PR #4).
- Bibliotecas incluidas en el repositorio, Tailwind compilado, CI con GitHub Actions y licencia propietaria (PR #5).
- jsPDF 4.2.1 y AutoTable 5.0.9, con un PDF de placas más ligero (PR #6).
- Plano de placas vectorial en el PDF (PR #7).
- Diez estrategias de empaquetado en guillotina, con unas 4,5 % menos de chapas (PR #8).

