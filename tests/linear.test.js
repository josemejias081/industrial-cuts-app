// Pruebas de caracterización del núcleo de cortes lineales.
// Fijan el comportamiento ACTUAL para poder refactorizar con seguridad.
// Las marcadas "comportamiento actual" documentan fallos conocidos de la
// auditoría y deben cambiarse a propósito cuando se corrijan.
const test = require('node:test');
const assert = require('node:assert/strict');
const { longitudOcupada, expandirCortes, distribuirBarras, barrasExtraPorKerf } = require('../js/core/linear.js');

test('longitudOcupada suma kerf solo entre cortes', () => {
    assert.equal(longitudOcupada([], 3), 0);
    assert.equal(longitudOcupada([1000], 3), 1000);
    assert.equal(longitudOcupada([1000, 1000, 1000], 3), 3006);
    assert.equal(longitudOcupada([1000, 500], 0), 1500);
});

test('expandirCortes genera una medida por unidad, de mayor a menor', () => {
    const lista = [{ medida: 500, cantidad: 2 }, { medida: 1200, cantidad: 1 }];
    assert.deepEqual(expandirCortes(lista), [1200, 500, 500]);
});

test('distribuirBarras usa First Fit Decreasing', () => {
    const lista = [{ medida: 4000, cantidad: 3 }, { medida: 2000, cantidad: 2 }];
    assert.deepEqual(distribuirBarras(lista, 12000, 0), [[4000, 4000, 4000], [2000, 2000]]);
});

test('el kerf entre cortes puede obligar a usar otra barra', () => {
    const lista = [{ medida: 1000, cantidad: 3 }];
    assert.deepEqual(distribuirBarras(lista, 3000, 0), [[1000, 1000, 1000]]);
    assert.deepEqual(distribuirBarras(lista, 3000, 3), [[1000, 1000], [1000]]);
    assert.deepEqual(distribuirBarras(lista, 3006, 3), [[1000, 1000, 1000]]);
});

test('ninguna barra supera la longitud base cuando todos los cortes caben', () => {
    const lista = [{ medida: 2350, cantidad: 7 }, { medida: 1180, cantidad: 9 }, { medida: 640, cantidad: 11 }];
    const barras = distribuirBarras(lista, 6000, 4);
    for (const b of barras) assert.ok(longitudOcupada(b, 4) <= 6000);
    assert.equal(barras.flat().length, 7 + 9 + 11);
});

test('comportamiento actual: un corte mayor que la barra se coloca solo y deja sobrante negativo', () => {
    const barras = distribuirBarras([{ medida: 5000, cantidad: 1 }], 4000, 0);
    assert.deepEqual(barras, [[5000]]);
    assert.equal(4000 - longitudOcupada(barras[0], 0), -1000);
});

test('admite kerf y medidas decimales sin errores de coma flotante', () => {
    // 1000 + 2,5 + 1000 + 2,5 + 1000 = 3005
    const lista = [{ medida: 1000, cantidad: 3 }];
    assert.deepEqual(distribuirBarras(lista, 3005, 2.5), [[1000, 1000, 1000]]);
    assert.deepEqual(distribuirBarras(lista, 3004.9, 2.5), [[1000, 1000], [1000]]);
    // 0,1 + 0,2 no debe dar 0,30000000000000004
    assert.equal(longitudOcupada([0.1, 0.2], 0), 0.3);
    assert.deepEqual(distribuirBarras([{ medida: 0.1, cantidad: 3 }], 0.3, 0), [[0.1, 0.1, 0.1]]);
});

test('barrasExtraPorKerf avisa cuando el kerf obliga a usar más barras', () => {
    const lista = [{ medida: 1000, cantidad: 3 }];
    assert.equal(barrasExtraPorKerf(lista, 3000, 3), 1);
    assert.equal(barrasExtraPorKerf(lista, 3000, 0), 0);
    assert.equal(barrasExtraPorKerf(lista, 3006, 3), 0);
});

test('el núcleo supone entradas validadas: no filtra medidas negativas', () => {
    // La validación vive en js/core/input.js y en las páginas.
    const barras = distribuirBarras([{ medida: 1500, cantidad: 1 }, { medida: -500, cantidad: 2 }], 6000, 3);
    assert.deepEqual(barras, [[1500, -500, -500]]);
});
