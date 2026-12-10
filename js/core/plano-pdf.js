// Dibujo vectorial del plano de una chapa en el PDF (jsPDF, unidades en mm).
// Usa rectángulos, líneas y texto en lugar de una captura de pantalla: el plano
// queda nítido a cualquier zoom, el texto se puede seleccionar y buscar, y cada
// rótulo se ajusta al tamaño de su pieza. No usa el DOM: recibe el documento
// jsPDF. Se carga como script clásico en el navegador (window.IndCutCore) y con
// require() en Node (pruebas).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.IndCutCore = Object.assign(root.IndCutCore || {}, api);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const MM_POR_PUNTO = 25.4 / 72;
    // Proporción de la altura de las mayúsculas respecto al tamaño de letra (Helvetica).
    const ALTURA_MAYUSCULAS = 0.72;

    const ESTILO_PLANO = {
        colorChapa: [148, 163, 184],
        grosorChapa: 0.3,
        colorPieza: [17, 24, 39],
        rellenoPieza: [248, 249, 250],
        grosorPieza: 0.2,
        colorCota: [17, 24, 39],
        colorNombre: [107, 114, 128],
        grosorTira: 0.1,
        // Franjas de cota dentro de cada pieza (mm): inferior para el largo,
        // derecha para el ancho.
        altoTira: 2.8,
        anchoTira: 3.2,
        tamCota: { max: 6, min: 3.5 },
        tamNombre: { max: 5.5, min: 3.5 },
        margenTexto: 0.6,
        // Margen menor en piezas sin franjas, para aprovechar las piezas estrechas.
        margenCompacto: 0.3
    };

    function alturaMayusculasMm(tamPuntos) {
        return tamPuntos * MM_POR_PUNTO * ALTURA_MAYUSCULAS;
    }

    // Mayor tamaño de letra (de max a min, en pasos de 0,5 pt) con el que el
    // texto cabe en anchoMax y en altoMax. null si no cabe ni con el mínimo.
    function ajustarTamano(doc, texto, anchoMax, altoMax, tam) {
        for (let t = tam.max; t >= tam.min - 1e-9; t -= 0.5) {
            doc.setFontSize(t);
            if (doc.getTextWidth(texto) <= anchoMax && alturaMayusculasMm(t) <= altoMax) return t;
        }
        return null;
    }

    // Recorta el texto con "…" hasta que quepa en anchoMax con el tamaño ya fijado.
    function recortarTexto(doc, texto, anchoMax) {
        if (doc.getTextWidth(texto) <= anchoMax) return texto;
        for (let n = texto.length - 1; n > 0; n--) {
            const corto = texto.slice(0, n).trimEnd() + '…';
            if (doc.getTextWidth(corto) <= anchoMax) return corto;
        }
        return null;
    }

    function formatoCota(valor) {
        return String(valor);
    }

    // Dibuja una pieza ya convertida a mm: { x, y, ancho, alto } y sus rótulos.
    function dibujarPieza(doc, caja, pieza, estilo) {
        const { x, y, ancho, alto } = caja;
        doc.setDrawColor(...estilo.colorPieza);
        doc.setFillColor(...estilo.rellenoPieza);
        doc.setLineWidth(estilo.grosorPieza);
        doc.rect(x, y, ancho, alto, 'FD');

        const margen = estilo.margenTexto;
        const conTiras = ancho >= 2 * estilo.anchoTira && alto >= 2 * estilo.altoTira;
        const anchoUtil = conTiras ? ancho - estilo.anchoTira : ancho;
        const altoUtil = conTiras ? alto - estilo.altoTira : alto;

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...estilo.colorCota);
        const largo = formatoCota(pieza.fw);
        const anchoPieza = formatoCota(pieza.fh);

        if (conTiras) {
            doc.setDrawColor(...estilo.colorCota);
            doc.setLineWidth(estilo.grosorTira);
            doc.line(x, y + altoUtil, x + ancho, y + altoUtil);
            doc.line(x + anchoUtil, y, x + anchoUtil, y + alto);

            // Largo: centrado en la franja inferior.
            const tLargo = ajustarTamano(doc, largo, anchoUtil - 2 * margen, estilo.altoTira - margen, estilo.tamCota);
            if (tLargo !== null) {
                doc.setFontSize(tLargo);
                const base = y + alto - (estilo.altoTira - alturaMayusculasMm(tLargo)) / 2;
                doc.text(largo, x + anchoUtil / 2, base, { align: 'center' });
            }
            // Ancho: vertical (90°), centrado en la franja derecha.
            const tAncho = ajustarTamano(doc, anchoPieza, altoUtil - 2 * margen, estilo.anchoTira - margen, estilo.tamCota);
            if (tAncho !== null) {
                doc.setFontSize(tAncho);
                const largoTexto = doc.getTextWidth(anchoPieza);
                const baseX = x + anchoUtil + (estilo.anchoTira + alturaMayusculasMm(tAncho)) / 2;
                doc.text(anchoPieza, baseX, y + altoUtil / 2 + largoTexto / 2, { angle: 90 });
            }
        } else {
            // Pieza demasiado pequeña para las franjas: "largo x ancho" centrado,
            // en horizontal o, en piezas estrechas y altas, en vertical. Si no
            // cabe de ninguna forma, la medida queda en la tabla del reporte.
            const medidas = `${largo} x ${anchoPieza}`;
            const m = estilo.margenCompacto;
            const t = ajustarTamano(doc, medidas, ancho - 2 * m, alto - 2 * m, estilo.tamCota);
            if (t !== null) {
                doc.setFontSize(t);
                doc.text(medidas, x + ancho / 2, y + (alto + alturaMayusculasMm(t)) / 2, { align: 'center' });
            } else if (alto > ancho) {
                const tv = ajustarTamano(doc, medidas, alto - 2 * m, ancho - 2 * m, estilo.tamCota);
                if (tv !== null) {
                    doc.setFontSize(tv);
                    const largoTexto = doc.getTextWidth(medidas);
                    doc.text(medidas, x + (ancho + alturaMayusculasMm(tv)) / 2, y + (alto + largoTexto) / 2, { angle: 90 });
                }
            }
            return;
        }

        // Nombre de la pieza: centrado en el área libre, recortado si no cabe.
        const nombre = String(pieza.n || '').toUpperCase().trim();
        if (!nombre) return;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...estilo.colorNombre);
        const anchoNombre = anchoUtil - 2 * margen;
        const altoNombre = altoUtil - 2 * margen;
        let tNombre = ajustarTamano(doc, nombre, anchoNombre, altoNombre, estilo.tamNombre);
        let rotulo = nombre;
        if (tNombre === null && alturaMayusculasMm(estilo.tamNombre.min) <= altoNombre) {
            tNombre = estilo.tamNombre.min;
            doc.setFontSize(tNombre);
            rotulo = recortarTexto(doc, nombre, anchoNombre);
        }
        if (tNombre === null || rotulo === null) return;
        doc.setFontSize(tNombre);
        doc.text(rotulo, x + anchoUtil / 2, y + (altoUtil + alturaMayusculasMm(tNombre)) / 2, { align: 'center' });
    }

    // Dibuja la chapa y sus piezas dentro del área { x, y, ancho, alto } (mm),
    // conservando la proporción de la chapa y centrando el plano en el área.
    // Devuelve la caja de la chapa en mm.
    function dibujarPlanoChapa(doc, piezas, chW, chH, area, estilo = ESTILO_PLANO) {
        const escala = Math.min(area.ancho / chW, area.alto / chH);
        const chapa = {
            x: area.x + (area.ancho - chW * escala) / 2,
            y: area.y + (area.alto - chH * escala) / 2,
            ancho: chW * escala,
            alto: chH * escala
        };
        // Contorno de la chapa primero: las piezas pegadas al canto lo tapan con su borde.
        doc.setDrawColor(...estilo.colorChapa);
        doc.setLineWidth(estilo.grosorChapa);
        doc.rect(chapa.x, chapa.y, chapa.ancho, chapa.alto, 'S');
        for (const pieza of piezas) {
            const caja = {
                x: chapa.x + pieza.x * escala,
                y: chapa.y + pieza.y * escala,
                ancho: pieza.fw * escala,
                alto: pieza.fh * escala
            };
            dibujarPieza(doc, caja, pieza, estilo);
        }
        return { ...chapa, escala };
    }

    return { ESTILO_PLANO, ajustarTamano, recortarTexto, dibujarPlanoChapa };
});
