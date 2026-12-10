// Pruebas de caracterización del núcleo de cortes 2D.
// Fijan el comportamiento ACTUAL para poder refactorizar con seguridad.
// Las marcadas "comportamiento actual" documentan fallos conocidos de la
// auditoría y deben cambiarse a propósito cuando se corrijan.
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    expandirPedido, intercalarOrden, buscarPiezaInvalida, empaquetarPiezas, calcularPlan2D, posicionRelativa
} = require('../js/core/packing.js');

const CHAPA_GRANDE = { chW: 3000, chH: 1500 };
const pieza = (w, h, c = 1, n = 'P') => ({ w, h, c, n, id: `${n}-${w}x${h}` });

// Generador pseudoaleatorio determinista (mulberry32) para pruebas reproducibles.
function prng(semilla) {
    return () => {
        semilla |= 0; semilla = (semilla + 0x6D2B79F5) | 0;
        let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Comprueba que cada pieza está dentro de la chapa y que no se solapa con otra
// (al menos un kerf entre piezas; en el borde de la chapa no hace falta kerf).
// Tolerancia de 1 nm para las sumas en coma flotante del propio verificador.
const EPS = 1e-6;
function verificarPlan(chapas, kerf, chW, chH) {
    for (const ch of chapas) {
        for (const a of ch.piezas) {
            assert.ok(a.x >= 0 && a.y >= 0, 'coordenadas negativas');
            assert.ok(a.x + a.fw <= chW + EPS && a.y + a.fh <= chH + EPS, 'pieza fuera de la chapa');
            for (const b of ch.piezas) {
                if (a === b) continue;
                const separadas = a.x + a.fw + kerf <= b.x + EPS || b.x + b.fw + kerf <= a.x + EPS
                    || a.y + a.fh + kerf <= b.y + EPS || b.y + b.fh + kerf <= a.y + EPS;
                assert.ok(separadas, 'piezas solapadas');
            }
        }
    }
}

test('expandirPedido genera una pieza por unidad, de mayor a menor área', () => {
    const todas = expandirPedido([pieza(100, 100, 2, 'A'), pieza(500, 400, 1, 'B')]);
    assert.deepEqual(todas.map(p => p.n), ['B', 'A', 'A']);
});

test('intercalarOrden alterna extremos', () => {
    assert.deepEqual(intercalarOrden([1, 2, 3, 4, 5]), [1, 5, 2, 4, 3]);
    assert.deepEqual(intercalarOrden([]), []);
});

test('buscarPiezaInvalida respeta la rotación permitida', () => {
    const alta = pieza(1000, 2000);
    assert.equal(buscarPiezaInvalida([alta], true, 3000, 1500), undefined);
    assert.equal(buscarPiezaInvalida([alta], false, 3000, 1500), alta);
});

test('calcularPlan2D devuelve la pieza inválida sin chapas', () => {
    const plan = calcularPlan2D([pieza(3500, 100)], { kerf: 0, permiteRotar: true, ...CHAPA_GRANDE });
    assert.equal(plan.piezaInvalida.w, 3500);
    assert.deepEqual(plan.chapas, []);
});

test('pedido vacío produce cero chapas', () => {
    const plan = calcularPlan2D([], { kerf: 3, permiteRotar: true, ...CHAPA_GRANDE });
    assert.equal(plan.piezaInvalida, null);
    assert.deepEqual(plan.chapas, []);
});

test('cuatro piezas de un cuarto de chapa caben en una sola chapa sin kerf', () => {
    const plan = calcularPlan2D([pieza(1500, 750, 4)], { kerf: 0, permiteRotar: false, ...CHAPA_GRANDE });
    assert.equal(plan.chapas.length, 1);
    assert.equal(plan.chapas[0].piezas.length, 4);
    verificarPlan(plan.chapas, 0, 3000, 1500);
});

test('las piezas colocadas conservan sus medidas reales (sin kerf)', () => {
    const plan = calcularPlan2D([pieza(1000, 600, 2)], { kerf: 4, permiteRotar: false, ...CHAPA_GRANDE });
    for (const p of plan.chapas.flatMap(c => c.piezas)) {
        assert.deepEqual([p.fw, p.fh], [1000, 600]);
    }
});

test('sin solapes ni piezas fuera de la chapa en 300 pedidos aleatorios', () => {
    const azar = prng(20261210);
    for (let r = 0; r < 300; r++) {
        const n = 1 + Math.floor(azar() * 12);
        const pedido = Array.from({ length: n }, (_, i) =>
            pieza(50 + Math.floor(azar() * 1400), 50 + Math.floor(azar() * 1400), 1, `p${i}`));
        const kerf = Math.round(azar() * 50) / 10;
        const permiteRotar = azar() < 0.7;
        const plan = calcularPlan2D(pedido, { kerf, permiteRotar, ...CHAPA_GRANDE });
        assert.equal(plan.chapas.flatMap(c => c.piezas).length, n, 'faltan piezas');
        verificarPlan(plan.chapas, kerf, 3000, 1500);
    }
});

test('empaquetarPiezas no modifica las piezas de entrada', () => {
    const entrada = [pieza(800, 400)];
    const copia = JSON.parse(JSON.stringify(entrada));
    empaquetarPiezas(entrada, 3, true, 3000, 1500);
    assert.deepEqual(entrada, copia);
});

test('el kerf no cuenta en el borde: una pieza del tamaño de la chapa cabe', () => {
    const plan = calcularPlan2D([pieza(3000, 1500)], { kerf: 3, permiteRotar: true, ...CHAPA_GRANDE });
    assert.equal(plan.piezaInvalida, null);
    assert.equal(plan.chapas.length, 1);
    assert.deepEqual(plan.chapas[0].espacios, []);
});

test('el kerf no cuenta en el borde: dos piezas + un corte llenan la chapa exacta', () => {
    // 1498,5 + 3 + 1498,5 = 3000
    const plan = calcularPlan2D([pieza(1498.5, 1500, 2)], { kerf: 3, permiteRotar: false, ...CHAPA_GRANDE });
    assert.equal(plan.chapas.length, 1);
    assert.deepEqual(plan.chapas[0].piezas.map(p => p.x), [0, 1501.5]);
    assert.equal(plan.chapasExtraPorKerf, 0);
});

test('opción estricta: 3 x 1000 con kerf 3 en 3000 no caben juntas y se avisa', () => {
    // Ejemplo del taller: 1000 + 3 + 1000 + 3 + 1000 = 3006 > 3000.
    const plan = calcularPlan2D([pieza(1000, 1500, 3)], { kerf: 3, permiteRotar: false, ...CHAPA_GRANDE });
    assert.equal(plan.chapas.length, 2);
    assert.equal(plan.chapasExtraPorKerf, 1);
    for (const p of plan.chapas.flatMap(c => c.piezas)) assert.deepEqual([p.fw, p.fh], [1000, 1500]);
    verificarPlan(plan.chapas, 3, 3000, 1500);
});

test('sin kerf no hay aviso', () => {
    const plan = calcularPlan2D([pieza(1000, 1500, 3)], { kerf: 0, permiteRotar: false, ...CHAPA_GRANDE });
    assert.equal(plan.chapas.length, 1);
    assert.equal(plan.chapasExtraPorKerf, 0);
});

test('admite medidas y kerf decimales sin errores de coma flotante', () => {
    // 10 piezas de 299,7 con kerf 0,3: 10 x 299,7 + 9 x 0,3 = 2999,7 <= 3000
    const plan = calcularPlan2D([pieza(299.7, 1500, 10)], { kerf: 0.3, permiteRotar: false, ...CHAPA_GRANDE });
    assert.equal(plan.chapas.length, 1);
    verificarPlan(plan.chapas, 0.3, 3000, 1500);
    const xs = plan.chapas[0].piezas.map(p => p.x);
    assert.equal(xs[xs.length - 1], 2700);
});

test('los retazos se devuelven en medidas reales (sin el kerf del borde)', () => {
    // Pieza 1000x1500, kerf 4: queda un retazo a la derecha de 3000 - 1000 - 4 = 1996.
    const plan = calcularPlan2D([pieza(1000, 1500)], { kerf: 4, permiteRotar: false, ...CHAPA_GRANDE });
    assert.deepEqual(plan.chapas[0].espacios, [{ x: 1004, y: 0, w: 1996, h: 1500 }]);
});

test('comportamiento actual: 3 piezas de 1200x800 usan 2 chapas aunque giradas caben en 1', () => {
    // 3 x 800 = 2400 <= 3000 y 1200 <= 1500: el óptimo es 1 chapa. Mejora pendiente.
    const plan = calcularPlan2D([pieza(1200, 800, 3)], { kerf: 0, permiteRotar: true, ...CHAPA_GRANDE });
    assert.equal(plan.chapas.length, 2);
});

test('posicionRelativa expresa la pieza en % de la chapa', () => {
    const p = { x: 1500, y: 750, fw: 1000, fh: 375 };
    assert.deepEqual(posicionRelativa(p, 3000, 1500), { left: '50%', top: '50%', width: '33.3333%', height: '25%' });
});

test('posicionRelativa: una pieza que llena la chapa ocupa el 100 %', () => {
    const p = { x: 0, y: 0, fw: 2000, fh: 1000 };
    assert.deepEqual(posicionRelativa(p, 2000, 1000), { left: '0%', top: '0%', width: '100%', height: '100%' });
});

test('posicionRelativa: ninguna pieza de un plan supera el 100 %', () => {
    const plan = calcularPlan2D([pieza(1498.5, 700, 6), pieza(300, 200, 5)], { kerf: 3, permiteRotar: true, ...CHAPA_GRANDE });
    for (const p of plan.chapas.flatMap(c => c.piezas)) {
        const r = posicionRelativa(p, 3000, 1500);
        assert.ok(parseFloat(r.left) + parseFloat(r.width) <= 100.0001);
        assert.ok(parseFloat(r.top) + parseFloat(r.height) <= 100.0001);
    }
});
