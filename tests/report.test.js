// Pruebas del bloque de observaciones y firma de los reportes PDF.
const test = require('node:test');
const assert = require('node:assert/strict');
const { ubicarBloqueFirma, dibujarObservacionesYFirma, dibujarPiePaginas, encajarProporcion, LIMITE_INFERIOR } = require('../js/core/report.js');

// Documento jsPDF simulado: registra páginas y la y de cada texto.
function documentoFalso() {
    const doc = {
        paginas: 1,
        textos: [],
        lineas: [],
        addPage() { this.paginas++; },
        setPage(n) { this.paginaActual = n; },
        text(texto, x, y, opciones) { this.textos.push({ texto, x, y, opciones, pagina: this.paginas }); },
        line(x1, y1, x2, y2) { this.lineas.push(Math.max(y1, y2)); },
        roundedRect() {}, setFont() {}, setFontSize() {}, setTextColor() {},
        setDrawColor() {}, setFillColor() {}, setLineWidth() {},
        internal: { getNumberOfPages: () => doc.paginas }
    };
    return doc;
}

test('el bloque se queda en la página si cabe', () => {
    assert.deepEqual(ubicarBloqueFirma(100), { nuevaPagina: false, y: 100 });
    assert.deepEqual(ubicarBloqueFirma(190), { nuevaPagina: false, y: 190 });
});

test('el bloque pasa a otra página si no cabe', () => {
    assert.deepEqual(ubicarBloqueFirma(191), { nuevaPagina: true, y: 20 });
});

test('la firma nunca invade el pie de página ni sale del A4 (fallo previo con y entre 199 y 235)', () => {
    for (let y = 30; y <= 290; y++) {
        const doc = documentoFalso();
        dibujarObservacionesYFirma(doc, y);
        const maxTexto = Math.max(...doc.textos.map(t => t.y));
        const maxLinea = Math.max(...doc.lineas);
        assert.ok(maxTexto <= LIMITE_INFERIOR && maxLinea <= LIMITE_INFERIOR, `y=${y}: termina en ${maxTexto}`);
        assert.equal(doc.paginas, y + 90 > LIMITE_INFERIOR ? 2 : 1);
    }
});

test('el pie numera todas las páginas', () => {
    const doc = documentoFalso();
    doc.addPage();
    doc.addPage();
    dibujarPiePaginas(doc);
    const pies = doc.textos.map(t => t.texto);
    assert.deepEqual(pies, [
        'IndCutPro by Invertya - Página 1 de 3',
        'IndCutPro by Invertya - Página 2 de 3',
        'IndCutPro by Invertya - Página 3 de 3'
    ]);
    // Centrado en la hoja A4 (210 mm) con la forma de opciones que entiende jsPDF 3+.
    for (const pie of doc.textos) {
        assert.equal(pie.x, 105);
        assert.deepEqual(pie.opciones, { align: 'center' });
    }
});

test('encajarProporcion conserva la proporción de la chapa', () => {
    assert.deepEqual(encajarProporcion(170, 85, 3000, 1500), { ancho: 170, alto: 85 });
    // Chapa más alta que 2:1 (2500 x 1500): se limita por el alto.
    const alta = encajarProporcion(170, 85, 2500, 1500);
    assert.equal(alta.alto, 85);
    assert.ok(Math.abs(alta.ancho / alta.alto - 2500 / 1500) < 1e-9);
    // Chapa más ancha que 2:1: se limita por el ancho.
    const ancha = encajarProporcion(170, 85, 3000, 1000);
    assert.equal(ancha.ancho, 170);
    assert.ok(ancha.alto < 85);
});
