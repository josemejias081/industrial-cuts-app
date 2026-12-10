// Pruebas de lectura segura de datos guardados.
const test = require('node:test');
const assert = require('node:assert/strict');
const { leerJSON, leerOpcion, sanearCortes, sanearPedido2D } = require('../js/core/storage.js');

function almacenamiento(datos = {}) {
    return { getItem: clave => (clave in datos ? datos[clave] : null) };
}

test('leerJSON devuelve el valor guardado', () => {
    const storage = almacenamiento({ lista: '[1,2]' });
    assert.deepEqual(leerJSON(storage, 'lista', []), [1, 2]);
});

test('leerJSON usa el valor por defecto si falta, es null o está corrupto', () => {
    const storage = almacenamiento({ corrupto: '{rota', nulo: 'null' });
    assert.deepEqual(leerJSON(storage, 'falta', []), []);
    assert.deepEqual(leerJSON(storage, 'corrupto', []), []);
    assert.deepEqual(leerJSON(storage, 'nulo', []), []);
});

test('leerOpcion solo acepta valores permitidos', () => {
    const storage = almacenamiento({ chapa: '2500x1250', buena: '2000x1000' });
    const tipos = ['3000x1500', '2000x1000'];
    assert.equal(leerOpcion(storage, 'chapa', tipos, '3000x1500'), '3000x1500');
    assert.equal(leerOpcion(storage, 'buena', tipos, '3000x1500'), '2000x1000');
    assert.equal(leerOpcion(storage, 'falta', tipos, '3000x1500'), '3000x1500');
});

test('sanearCortes descarta entradas inválidas y conserva las válidas', () => {
    const guardado = [
        { medida: 1000, cantidad: 2, id: 11 },
        { medida: -500, cantidad: 2, id: 12 },
        { medida: 800, cantidad: 1.5, id: 13 },
        { medida: '900', cantidad: 1, id: 14 },
        null,
        { medida: 2.5, cantidad: 3 }
    ];
    assert.deepEqual(sanearCortes(guardado), [
        { medida: 1000, cantidad: 2, id: 11 },
        { medida: 2.5, cantidad: 3, id: 2 }
    ]);
    assert.deepEqual(sanearCortes({ no: 'es lista' }), []);
});

test('sanearPedido2D descarta piezas inválidas y normaliza el nombre', () => {
    const guardado = [
        { w: 1000, h: 500, c: 2, n: 'Tapa', id: 1 },
        { w: 0, h: 500, c: 1, n: 'Cero', id: 2 },
        { w: 300, h: 200, c: 1, id: 3 },
        { w: 300, h: 200, c: -1, n: 'Neg', id: 4 }
    ];
    assert.deepEqual(sanearPedido2D(guardado), [
        { w: 1000, h: 500, c: 2, n: 'Tapa', id: 1 },
        { w: 300, h: 200, c: 1, n: 'Pieza', id: 3 }
    ]);
    assert.deepEqual(sanearPedido2D('texto'), []);
});
