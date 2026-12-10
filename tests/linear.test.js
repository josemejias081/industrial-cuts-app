// Pruebas de caracterización del núcleo de cortes lineales.
// Fijan el comportamiento ACTUAL para poder refactorizar con seguridad.
// Las marcadas "comportamiento actual" documentan fallos conocidos de la
// auditoría y deben cambiarse a propósito cuando se corrijan.
const test = require('node:test');
const assert = require('node:assert/strict');
const { longitudOcupada, expandirCortes, distribuirBarras } = require('../js/core/linear.js');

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

test('comportamiento actual: no se filtran medidas negativas', () => {
    const barras = distribuirBarras([{ medida: 1500, cantidad: 1 }, { medida: -500, cantidad: 2 }], 6000, 3);
    assert.deepEqual(barras, [[1500, -500, -500]]);
});
