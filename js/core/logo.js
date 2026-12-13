// Logo de IndCut Pro: una «C» formada por tres sectores de aro (como las piezas
// de curvado, separadas por el kerf) con una «I» ámbar dentro.
// Una sola geometría sirve para el SVG (páginas, favicon) y para el PDF (jsPDF),
// así el logo es idéntico en pantalla y en papel. Sin DOM: se carga como script
// clásico en el navegador (window.IndCutCore) y con require() en Node (pruebas).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.IndCutCore = Object.assign(root.IndCutCore || {}, api);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // Medidas en una cuadrícula de 64 x 64 unidades.
    const LOGO = {
        lado: 64,
        radioEsquina: 14,
        centro: 32,
        radioInterior: 13.5,
        radioExterior: 22.5,
        // La «C» va de 40° a 320° (ángulos matemáticos, 0° a la derecha, sentido antihorario).
        desde: 40,
        hasta: 320,
        piezas: 3,
        // Hueco entre sectores, en grados (3,6 unidades sobre el radio medio de 18).
        hueco: 11.5,
        barra: { x: 29.5, y: 23, ancho: 5, alto: 18, radio: 1 },
        azul: '#2563eb',
        ambar: '#f59e0b',
        blanco: '#ffffff',
    };

    function redondear(n) {
        return Math.round(n * 100) / 100;
    }

    // Sectores de la «C», en grados.
    function sectoresLogo() {
        const total = LOGO.hasta - LOGO.desde;
        const tramo = (total - LOGO.hueco * (LOGO.piezas - 1)) / LOGO.piezas;
        const sectores = [];
        for (let i = 0; i < LOGO.piezas; i++) {
            const a0 = LOGO.desde + i * (tramo + LOGO.hueco);
            sectores.push({ desde: a0, hasta: a0 + tramo });
        }
        return sectores;
    }

    function puntoPolar(radio, grados) {
        const a = (grados * Math.PI) / 180;
        return { x: LOGO.centro + radio * Math.cos(a), y: LOGO.centro - radio * Math.sin(a) };
    }

    // Contorno de un sector como polígono (para jsPDF): arco exterior y vuelta por el interior.
    function contornoSector(sector, pasos = 24) {
        const puntos = [];
        for (let i = 0; i <= pasos; i++) {
            puntos.push(puntoPolar(LOGO.radioExterior, sector.desde + ((sector.hasta - sector.desde) * i) / pasos));
        }
        for (let i = pasos; i >= 0; i--) {
            puntos.push(puntoPolar(LOGO.radioInterior, sector.desde + ((sector.hasta - sector.desde) * i) / pasos));
        }
        return puntos;
    }

    function pathSector(sector) {
        const e0 = puntoPolar(LOGO.radioExterior, sector.desde);
        const e1 = puntoPolar(LOGO.radioExterior, sector.hasta);
        const i1 = puntoPolar(LOGO.radioInterior, sector.hasta);
        const i0 = puntoPolar(LOGO.radioInterior, sector.desde);
        const n = redondear;
        return `M${n(e0.x)} ${n(e0.y)}A${LOGO.radioExterior} ${LOGO.radioExterior} 0 0 0 ${n(e1.x)} ${n(e1.y)}`
            + `L${n(i1.x)} ${n(i1.y)}A${LOGO.radioInterior} ${LOGO.radioInterior} 0 0 1 ${n(i0.x)} ${n(i0.y)}Z`;
    }

    // SVG del símbolo. conBarra: false quita la «I» (favicon a 16 px).
    function svgSimboloLogo({ conBarra = true } = {}) {
        const b = LOGO.barra;
        const sectores = sectoresLogo().map(pathSector).join('');
        const barra = conBarra
            ? `<rect x="${b.x}" y="${b.y}" width="${b.ancho}" height="${b.alto}" rx="${b.radio}" fill="${LOGO.ambar}"/>`
            : '';
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOGO.lado} ${LOGO.lado}">`
            + `<title>IndCut Pro</title>`
            + `<rect width="${LOGO.lado}" height="${LOGO.lado}" rx="${LOGO.radioEsquina}" fill="${LOGO.azul}"/>`
            + `<path d="${sectores}" fill="${LOGO.blanco}"/>`
            + barra
            + `</svg>\n`;
    }

    function hexARgb(hex) {
        const v = parseInt(hex.slice(1), 16);
        return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    }

    // Dibuja el símbolo en un documento jsPDF, con la esquina superior izquierda en (x, y) y lado en mm.
    function dibujarLogoPdf(doc, x, y, lado) {
        const k = lado / LOGO.lado;
        doc.setFillColor(...hexARgb(LOGO.azul));
        doc.roundedRect(x, y, lado, lado, LOGO.radioEsquina * k, LOGO.radioEsquina * k, 'F');
        doc.setFillColor(...hexARgb(LOGO.blanco));
        for (const sector of sectoresLogo()) {
            const p = contornoSector(sector);
            const tramos = [];
            for (let i = 1; i < p.length; i++) tramos.push([(p[i].x - p[i - 1].x) * k, (p[i].y - p[i - 1].y) * k]);
            doc.lines(tramos, x + p[0].x * k, y + p[0].y * k, [1, 1], 'F', true);
        }
        const b = LOGO.barra;
        doc.setFillColor(...hexARgb(LOGO.ambar));
        doc.roundedRect(x + b.x * k, y + b.y * k, b.ancho * k, b.alto * k, b.radio * k, b.radio * k, 'F');
    }

    // Encabezado común de los reportes: símbolo, «IndCut Pro» y el subtítulo.
    function dibujarEncabezadoPdf(doc, subtitulo) {
        dibujarLogoPdf(doc, 15, 12, 15);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(22);
        doc.setTextColor(30, 41, 59);
        doc.text('IndCut', 33, 20);
        doc.setTextColor(...hexARgb(LOGO.azul));
        doc.text('Pro', 33 + doc.getTextWidth('IndCut'), 20);
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139);
        doc.text(subtitulo, 33, 26);
    }

    return { LOGO, sectoresLogo, contornoSector, svgSimboloLogo, dibujarLogoPdf, dibujarEncabezadoPdf };
});
