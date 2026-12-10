// Partes comunes de los reportes PDF (jsPDF, A4 vertical, unidades en mm).
// No usan el DOM: reciben el documento jsPDF. Se cargan como script clásico en
// el navegador (window.IndCutCore) y con require() en Node (pruebas).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.IndCutCore = Object.assign(root.IndCutCore || {}, api);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // El bloque va desde el título "Observaciones" (y) hasta "Nombre y firma" (y + 86).
    const ALTO_BLOQUE_FIRMA = 90;
    // El pie de página se escribe en y = 290: el bloque debe terminar antes.
    const LIMITE_INFERIOR = 280;
    const Y_INICIO_PAGINA = 20;

    // Decide si el bloque de observaciones y firma cabe en la página actual.
    function ubicarBloqueFirma(yDeseada) {
        if (yDeseada + ALTO_BLOQUE_FIRMA > LIMITE_INFERIOR) {
            return { nuevaPagina: true, y: Y_INICIO_PAGINA };
        }
        return { nuevaPagina: false, y: yDeseada };
    }

    // Dibuja el recuadro de observaciones y las líneas de firma y fecha.
    // Añade una página si no cabe. Devuelve la y donde empezó el bloque.
    function dibujarObservacionesYFirma(doc, yDeseada) {
        const { nuevaPagina, y } = ubicarBloqueFirma(yDeseada);
        if (nuevaPagina) doc.addPage();

        // Grosor explícito: el reporte de placas deja 1,2 mm tras dibujar los tableros.
        doc.setLineWidth(0.2);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(30, 41, 59);
        doc.text('Observaciones', 15, y);
        doc.setDrawColor(203, 213, 225);
        doc.setFillColor(248, 249, 250);
        doc.roundedRect(15, y + 4, 180, 38, 3, 3, 'FD');

        const firmaY = y + 62;
        doc.setTextColor(30, 41, 59);
        doc.text('Firma del operario', 15, firmaY);
        doc.line(15, firmaY + 18, 95, firmaY + 18);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text('Nombre y firma', 15, firmaY + 24);
        doc.line(125, firmaY + 18, 195, firmaY + 18);
        doc.text('Fecha', 125, firmaY + 24);
        return y;
    }

    // Pie con marca y numeración en todas las páginas.
    function dibujarPiePaginas(doc) {
        const totalPaginas = doc.internal.getNumberOfPages();
        for (let pagina = 1; pagina <= totalPaginas; pagina++) {
            doc.setPage(pagina);
            doc.setFontSize(8);
            doc.setTextColor(150);
            // Forma de opciones: la antigua (x, y, null, null, 'center') ya no centra en jsPDF 3+.
            doc.text(`IndCutPro by Invertya - Página ${pagina} de ${totalPaginas}`, 105, 290, { align: 'center' });
        }
    }

    // Medidas máximas que caben en un hueco (anchoMax x altoMax) conservando la
    // proporción de la chapa, para que el plano no se deforme en el PDF.
    function encajarProporcion(anchoMax, altoMax, chW, chH) {
        const escala = Math.min(anchoMax / chW, altoMax / chH);
        return { ancho: chW * escala, alto: chH * escala };
    }

    return { ALTO_BLOQUE_FIRMA, LIMITE_INFERIOR, ubicarBloqueFirma, dibujarObservacionesYFirma, dibujarPiePaginas, encajarProporcion };
});
