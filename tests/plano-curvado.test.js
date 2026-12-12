// Pruebas del plano acotado del módulo de curvado (primitivas, SVG y PDF).
const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularCurvado } = require('../js/core/bending.js');
const {
    primitivasAro, primitivasPieza, cajaPrimitivas, crearVista, arcoEnBezier, svgPlanoCurvado, dibujarPlanoCurvado
} = require('../js/core/plano-curvado.js');

const MM_POR_PUNTO = 25.4 / 72;
const EPS = 1e-6;

const TUBO = calcularCurvado({ tipo: 'tubo_cuadrado', lado: 50, espesor: 3, diametro: 2000, cara: 'interior', anguloTotal: 360, piezas: 4, margen: 150 });
const LASER = calcularCurvado({ tipo: 'chapa_laser', diametroInterior: 1000, diametroExterior: 1200, espesor: 6, anguloTotal: 360, piezas: 6 });
const PARCIAL = calcularCurvado({ tipo: 'tubo_redondo', diametroTubo: 50, espesor: 2, diametro: 1000, cara: 'eje', anguloTotal: 180, piezas: 3, margen: 80 });
const ANILLO = calcularCurvado({ tipo: 'tubo_redondo', diametroTubo: 50, espesor: 2, diametro: 1000, cara: 'eje', anguloTotal: 360, piezas: 1, margen: 80 });

const textosCota = elementos => elementos.filter(e => e.t === 'cota').map(e => e.texto);

// Documento jsPDF simulado: guarda lo dibujado para comprobar posiciones.
function documentoFalso() {
    return {
        tam: 16,
        puntos: [],
        textos: [],
        setFontSize(t) { this.tam = t; },
        getTextWidth(texto) { return texto.length * this.tam * MM_POR_PUNTO * 0.55; },
        line(x1, y1, x2, y2) { this.puntos.push([x1, y1], [x2, y2]); },
        lines(tramos, x, y) {
            let cx = x, cy = y;
            this.puntos.push([cx, cy]);
            for (const t of tramos) { cx += t[4]; cy += t[5]; this.puntos.push([cx, cy]); }
        },
        circle(x, y, r) { this.puntos.push([x - r, y - r], [x + r, y + r]); },
        triangle(x1, y1, x2, y2, x3, y3) { this.puntos.push([x1, y1], [x2, y2], [x3, y3]); },
        text(texto, x, y, opciones = {}) { this.textos.push({ texto, x, y, angulo: opciones.angle || 0 }); },
        setFont() {}, setTextColor() {}, setDrawColor() {}, setFillColor() {}, setLineWidth() {}, setLineDashPattern() {}
    };
}

test('las curvas Bézier siguen el arco (error menor de 0,03 %)', () => {
    const vista = crearVista({ minX: -1, maxX: 1, minY: -1, maxY: 1 }, { x: 0, y: 0, ancho: 2, alto: 2 }, 0);
    for (const [desde, hasta] of [[0, 90], [45, 135], [0, 360], [30, 200]]) {
        const { inicio, tramos } = arcoEnBezier({ cx: 0, cy: 0, r: 1, desde, hasta }, vista);
        let p0 = inicio;
        for (const t of tramos) {
            // Punto medio de la curva (t = 0,5) en coordenadas de salida; centro en (1, 1).
            const x = (p0.x + 3 * t.c1.x + 3 * t.c2.x + t.p.x) / 8;
            const y = (p0.y + 3 * t.c1.y + 3 * t.c2.y + t.p.y) / 8;
            assert.ok(Math.abs(Math.hypot(x - 1, y - 1) - 1) < 3e-4);
            p0 = t.p;
        }
        assert.ok(tramos.length >= Math.ceil((hasta - desde) / 90));
    }
});

test('aro: diámetros interior y exterior acotados y divisiones numeradas', () => {
    const elementos = primitivasAro(TUBO);
    assert.deepEqual(textosCota(elementos), ['Ø ext 2100,0', 'Ø int 2000,0']);
    assert.deepEqual(elementos.filter(e => e.t === 'texto').map(e => e.texto), ['1', '2', '3', '4']);
    assert.equal(elementos.filter(e => e.t === 'circulo').length, 2);
});

test('aro de un arco parcial: arcos en lugar de círculos', () => {
    const elementos = primitivasAro(PARCIAL);
    assert.equal(elementos.filter(e => e.t === 'circulo').length, 0);
    const arcos = elementos.filter(e => e.t === 'arco');
    assert.equal(arcos.length, 2);
    assert.equal(arcos[0].hasta - arcos[0].desde, 180);
    // Radios acotados desde el centro, dentro del arco.
    assert.deepEqual(textosCota(elementos), ['R ext 525,0', 'R int 475,0']);
    assert.deepEqual(elementos.filter(e => e.t === 'texto').map(e => e.texto), ['1', '2', '3']);
});

test('pieza de tubo: cuerda de la cara de referencia, flecha, rectas y largo de corte', () => {
    const elementos = primitivasPieza(TUBO);
    assert.deepEqual(textosCota(elementos), ['recta 150,0', 'recta 150,0', 'Cuerda int 1414,2', 'Flecha 292,9']);
    assert.equal(elementos.filter(e => e.estilo === 'margen').length, 6);
    const nota = elementos.find(e => e.t === 'texto');
    assert.equal(nota.texto, 'Desarrollo (eje) 1610,1 · Largo de corte 1910,1');
});

test('pieza de láser: cuerdas interior y exterior, flecha y alto que ocupa; sin rectas', () => {
    const elementos = primitivasPieza(LASER);
    assert.deepEqual(textosCota(elementos), ['Cuerda int 500,0', 'Cuerda ext 600,0', '167,0', 'Flecha 80,4']);
    assert.equal(elementos.filter(e => e.estilo === 'margen').length, 0);
});

test('la cuerda se acota con su largo real', () => {
    const cota = primitivasPieza(LASER).find(e => e.t === 'cota' && e.texto.startsWith('Cuerda ext'));
    assert.ok(Math.abs(Math.hypot(cota.x2 - cota.x1, cota.y2 - cota.y1) - 600) < 1e-6);
});

test('anillo de una pieza: la pieza se dibuja como el aro', () => {
    assert.deepEqual(primitivasPieza(ANILLO), primitivasAro(ANILLO));
});

test('SVG: viewBox válido, un trazo por primitiva y textos escapados', () => {
    const svg = svgPlanoCurvado(primitivasPieza(TUBO), { titulo: 'Pieza <1>' });
    assert.match(svg, /^<svg class="plano-curvado" viewBox="0 0 1000 [\d.]+"/);
    assert.match(svg, /aria-label="Pieza &lt;1&gt;"/);
    assert.match(svg, />Cuerda int 1414,2</);
    assert.equal((svg.match(/<path /g) || []).length, 3);
    assert.ok(!/NaN|undefined|Infinity/.test(svg));
});

test('PDF: todo el plano queda dentro del área', () => {
    const area = { x: 15, y: 60, ancho: 180, alto: 85 };
    for (const res of [TUBO, LASER, PARCIAL, ANILLO]) {
        for (const elementos of [primitivasAro(res), primitivasPieza(res)]) {
            const doc = documentoFalso();
            dibujarPlanoCurvado(doc, elementos, area);
            assert.ok(doc.puntos.length > 0);
            for (const [x, y] of doc.puntos) {
                assert.ok(x >= area.x - EPS && x <= area.x + area.ancho + EPS, `x ${x} fuera`);
                assert.ok(y >= area.y - EPS && y <= area.y + area.alto + EPS, `y ${y} fuera`);
            }
            for (const t of doc.textos) {
                assert.ok(t.x >= area.x && t.x <= area.x + area.ancho && t.y >= area.y && t.y <= area.y + area.alto, `texto ${t.texto} fuera`);
            }
        }
    }
});

test('la caja de las primitivas incluye las cotas desplazadas', () => {
    const elementos = primitivasAro(TUBO);
    const caja = cajaPrimitivas(elementos);
    // La cota del Ø exterior va a 1,22 radios por encima del centro.
    assert.ok(Math.abs(caja.maxY - 1050 * 1.22) < 1e-6);
});
