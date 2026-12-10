// Pruebas de caracterización del núcleo de cortes 2D.
// Fijan el comportamiento ACTUAL para poder refactorizar con seguridad.
// Las marcadas "comportamiento actual" documentan fallos conocidos de la
// auditoría y deben cambiarse a propósito cuando se corrijan.
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    expandirPedido, intercalarOrden, buscarPiezaInvalida, empaquetarPiezas, calcularPlan2D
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
// (contando el kerf a la derecha y debajo de cada pieza, como hace el algoritmo).
function verificarPlan(chapas, kerf, chW, chH) {
    for (const ch of chapas) {
        for (const a of ch.piezas) {
            assert.ok(a.x >= 0 && a.y >= 0, 'coordenadas negativas');
            assert.ok(a.x + a.fw <= chW && a.y + a.fh <= chH, 'pieza fuera de la chapa');
            for (const b of ch.piezas) {
                if (a === b) continue;
                const separadas = a.x + a.fw + kerf <= b.x || b.x + b.fw + kerf <= a.x
                    || a.y + a.fh + kerf <= b.y || b.y + b.fh + kerf <= a.y;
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
    assert.equal(buscarPiezaInvalida([alta], 0, true, 3000, 1500), undefined);
    assert.equal(buscarPiezaInvalida([alta], 0, false, 3000, 1500), alta);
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
        const kerf = Math.floor(azar() * 5);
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

test('comportamiento actual: el kerf cuenta también en el borde de la chapa', () => {
    // Decisión del usuario: el kerf NO debe contar en el borde. Cambiará.
    const plan = calcularPlan2D([pieza(3000, 1500)], { kerf: 3, permiteRotar: true, ...CHAPA_GRANDE });
    assert.equal(plan.piezaInvalida.w, 3000);
});

test('comportamiento actual: 3 piezas de 1200x800 usan 2 chapas aunque giradas caben en 1', () => {
    // 3 x 800 = 2400 <= 3000 y 1200 <= 1500: el óptimo es 1 chapa. Mejora pendiente.
    const plan = calcularPlan2D([pieza(1200, 800, 3)], { kerf: 0, permiteRotar: true, ...CHAPA_GRANDE });
    assert.equal(plan.chapas.length, 2);
});
