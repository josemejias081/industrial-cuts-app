// Pruebas del dibujo vectorial del plano en el PDF de placas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { dibujarPlanoChapa, ajustarTamano, recortarTexto, ESTILO_PLANO } = require('../js/core/plano-pdf.js');
const { calcularPlan2D } = require('../js/core/packing.js');

const MM_POR_PUNTO = 25.4 / 72;
const EPS = 1e-6;

// Documento jsPDF simulado. Ancho de texto aproximado al de Helvetica
// (0,55 em por carácter): suficiente para comprobar que los rótulos caben.
function documentoFalso() {
    const doc = {
        tam: 16,
        rects: [],
        lineas: [],
        textos: [],
        setFontSize(t) { this.tam = t; },
        getTextWidth(texto) { return texto.length * this.tam * MM_POR_PUNTO * 0.55; },
        rect(x, y, ancho, alto, estilo) { this.rects.push({ x, y, ancho, alto, estilo }); },
        line(x1, y1, x2, y2) { this.lineas.push({ x1, y1, x2, y2 }); },
        text(texto, x, y, opciones = {}) {
            this.textos.push({ texto, x, y, tam: this.tam, ancho: this.getTextWidth(texto), angulo: opciones.angle || 0, align: opciones.align });
        },
        setFont() {}, setTextColor() {}, setDrawColor() {}, setFillColor() {}, setLineWidth() {}
    };
    return doc;
}

// Caja que ocupa un texto en el PDF (mm), según su alineación y giro.
function cajaTexto(t) {
    const alto = t.tam * MM_POR_PUNTO * 0.72;
    if (t.angulo === 90) {
        // Girado 90°: el texto sube desde (x, y) y las letras quedan a la izquierda de x.
        return { x1: t.x - alto, x2: t.x, y1: t.y - t.ancho, y2: t.y };
    }
    const x1 = t.align === 'center' ? t.x - t.ancho / 2 : t.x;
    return { x1, x2: x1 + t.ancho, y1: t.y - alto, y2: t.y };
}

function dentro(caja, rect) {
    return caja.x1 >= rect.x - EPS && caja.x2 <= rect.x + rect.ancho + EPS &&
        caja.y1 >= rect.y - EPS && caja.y2 <= rect.y + rect.alto + EPS;
}

const AREA = { x: 20, y: 32, ancho: 170, alto: 85 };

test('la chapa se escala y centra en el área conservando la proporción', () => {
    const doc = documentoFalso();
    const chapa = dibujarPlanoChapa(doc, [], 2500, 1500, AREA);
    // 2500 x 1500 se limita por el alto: 85 mm de alto, 141,67 mm de ancho, centrada.
    assert.ok(Math.abs(chapa.alto - 85) < EPS);
    assert.ok(Math.abs(chapa.ancho - 2500 * 85 / 1500) < EPS);
    assert.ok(Math.abs(chapa.x - (AREA.x + (AREA.ancho - chapa.ancho) / 2)) < EPS);
    assert.equal(chapa.y, AREA.y);
    // Solo se dibuja el contorno de la chapa, sin relleno.
    assert.equal(doc.rects.length, 1);
    assert.equal(doc.rects[0].estilo, 'S');
});

test('cada pieza se dibuja en su posición y medida a escala', () => {
    const doc = documentoFalso();
    const piezas = [
        { n: 'Tapa', x: 0, y: 0, fw: 1000, fh: 1500 },
        { n: 'Lateral', x: 1003, y: 0, fw: 600, fh: 400 }
    ];
    dibujarPlanoChapa(doc, piezas, 3000, 1500, AREA);
    const escala = 170 / 3000;
    const [, tapa, lateral] = doc.rects;
    assert.deepEqual([tapa.x, tapa.y, tapa.ancho, tapa.alto], [20, 32, 1000 * escala, 1500 * escala]);
    assert.ok(Math.abs(lateral.x - (20 + 1003 * escala)) < EPS);
    assert.ok(Math.abs(lateral.ancho - 600 * escala) < EPS);
    assert.equal(tapa.estilo, 'FD');
});

test('una pieza grande lleva largo abajo, ancho en vertical y nombre', () => {
    const doc = documentoFalso();
    dibujarPlanoChapa(doc, [{ n: 'Tapa', x: 0, y: 0, fw: 1000, fh: 1500.5 }], 3000, 1500, AREA);
    const textos = Object.fromEntries(doc.textos.map(t => [t.texto, t]));
    assert.ok(textos['1000'], 'falta el largo');
    assert.equal(textos['1000'].angulo, 0);
    assert.ok(textos['1500.5'], 'falta el ancho');
    assert.equal(textos['1500.5'].angulo, 90);
    assert.ok(textos.TAPA, 'falta el nombre en mayúsculas');
    // Dos líneas de cota: la de la franja inferior y la de la derecha.
    assert.equal(doc.lineas.length, 2);
});

test('un nombre largo se recorta con puntos suspensivos', () => {
    const doc = documentoFalso();
    const nombre = 'Puerta corredera del armario principal del dormitorio';
    dibujarPlanoChapa(doc, [{ n: nombre, x: 0, y: 0, fw: 400, fh: 600 }], 3000, 1500, AREA);
    const rotulo = doc.textos.find(t => t.texto.startsWith('PUERTA'));
    assert.ok(rotulo, 'el nombre no se dibujó');
    assert.ok(rotulo.texto.endsWith('…'));
    assert.ok(rotulo.texto.length < nombre.length);
});

test('una pieza muy pequeña no lleva franjas y sus textos no se salen', () => {
    const doc = documentoFalso();
    dibujarPlanoChapa(doc, [{ n: 'Taco', x: 0, y: 0, fw: 60, fh: 40 }], 3000, 1500, AREA);
    assert.equal(doc.lineas.length, 0);
    const pieza = doc.rects[1];
    for (const t of doc.textos) assert.ok(dentro(cajaTexto(t), pieza), `"${t.texto}" se sale de la pieza`);
});

test('una pieza estrecha y alta lleva sus medidas en vertical', () => {
    const doc = documentoFalso();
    // 90 x 800 en una chapa de 3000: unos 5 x 45 mm, sin sitio para las franjas.
    dibujarPlanoChapa(doc, [{ n: 'Zócalo', x: 0, y: 0, fw: 90, fh: 800 }], 3000, 1500, AREA);
    assert.equal(doc.lineas.length, 0);
    const rotulo = doc.textos.find(t => t.texto === '90 x 800');
    assert.ok(rotulo, 'faltan las medidas');
    assert.equal(rotulo.angulo, 90);
    assert.ok(dentro(cajaTexto(rotulo), doc.rects[1]));
});

test('ajustarTamano reduce la letra hasta que el texto cabe, o devuelve null', () => {
    const doc = documentoFalso();
    const ancho6 = '1000'.length * 6 * MM_POR_PUNTO * 0.55;
    assert.equal(ajustarTamano(doc, '1000', ancho6, 10, { max: 6, min: 3.5 }), 6);
    assert.equal(ajustarTamano(doc, '1000', ancho6 * 0.76, 10, { max: 6, min: 3.5 }), 4.5);
    assert.equal(ajustarTamano(doc, '1000', 1, 10, { max: 6, min: 3.5 }), null);
    // También limita por la altura disponible.
    assert.equal(ajustarTamano(doc, '1', 100, 0.5, { max: 6, min: 3.5 }), null);
});

test('recortarTexto devuelve null si ni la primera letra cabe', () => {
    const doc = documentoFalso();
    doc.setFontSize(4);
    assert.equal(recortarTexto(doc, 'TABLERO', 0.1), null);
    assert.equal(recortarTexto(doc, 'TAPA', 100), 'TAPA');
});

test('en pedidos aleatorios ningún rótulo se sale de su pieza ni de la chapa', () => {
    // Generador pseudoaleatorio con semilla (mulberry32): resultados reproducibles.
    let semilla = 20261210;
    const azar = () => {
        semilla |= 0; semilla = semilla + 0x6D2B79F5 | 0;
        let t = Math.imul(semilla ^ semilla >>> 15, 1 | semilla);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const nombres = ['Tapa', 'Lateral', 'Repisa', 'Fondo', 'Puerta corredera', 'Zócalo', 'Divisor central largo'];
    for (let caso = 0; caso < 150; caso++) {
        const [chW, chH] = azar() < 0.5 ? [3000, 1500] : [2000, 1000];
        const pedido = Array.from({ length: 1 + Math.floor(azar() * 6) }, (_, i) => ({
            id: i + 1,
            n: nombres[Math.floor(azar() * nombres.length)],
            w: Math.round(20 + azar() * (chW - 20)),
            h: Math.round(20 + azar() * (chH - 20)),
            c: 1 + Math.floor(azar() * 4)
        }));
        const plan = calcularPlan2D(pedido, { kerf: Math.round(azar() * 50) / 10, permiteRotar: azar() < 0.5, chW, chH });
        for (const chapaPlan of plan.chapas) {
            const doc = documentoFalso();
            const chapa = dibujarPlanoChapa(doc, chapaPlan.piezas, chW, chH, AREA);
            const piezas = doc.rects.slice(1);
            assert.equal(piezas.length, chapaPlan.piezas.length);
            for (const pieza of piezas) assert.ok(dentro({ x1: pieza.x, x2: pieza.x + pieza.ancho, y1: pieza.y, y2: pieza.y + pieza.alto }, chapa));
            for (const t of doc.textos) {
                const caja = cajaTexto(t);
                assert.ok(piezas.some(p => dentro(caja, p)), `caso ${caso}: "${t.texto}" no cabe en ninguna pieza`);
                assert.ok(t.tam >= Math.min(ESTILO_PLANO.tamCota.min, ESTILO_PLANO.tamNombre.min) - EPS, 'letra por debajo del mínimo');
            }
        }
    }
});
