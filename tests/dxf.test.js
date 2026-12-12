// Pruebas de la exportación DXF de la pieza de chapa a láser.
const test = require('node:test');
const assert = require('node:assert/strict');
const { dxfSectorCorona, numeroDxf } = require('../js/core/dxf.js');

// Lee el DXF como lista de entidades { tipo, grupos: { código: valor } }.
function leerEntidades(dxf) {
    const lineas = dxf.trimEnd().split('\n');
    const pares = [];
    for (let i = 0; i < lineas.length; i += 2) pares.push([Number(lineas[i]), lineas[i + 1]]);
    const inicio = pares.findIndex(([c, v]) => c === 2 && v === 'ENTITIES');
    const entidades = [];
    for (const [codigo, valor] of pares.slice(inicio + 1)) {
        if (codigo === 0) {
            if (valor === 'ENDSEC') break;
            entidades.push({ tipo: valor, grupos: {} });
        } else {
            entidades[entidades.length - 1].grupos[codigo] = valor;
        }
    }
    return { pares, entidades };
}

test('números del DXF: hasta 6 decimales, sin ceros sobrantes', () => {
    assert.equal(numeroDxf(600), '600');
    assert.equal(numeroDxf(519.6152422706632), '519.615242');
    assert.equal(numeroDxf(-0.0000001), '0');
    assert.equal(numeroDxf(60.5), '60.5');
});

test('sector de 60°: dos arcos y dos líneas radiales en la capa CORTE', () => {
    const dxf = dxfSectorCorona(500, 600, 60);
    const { pares, entidades } = leerEntidades(dxf);
    assert.deepEqual(pares[pares.length - 1], [0, 'EOF']);
    assert.deepEqual(entidades.map(e => e.tipo), ['ARC', 'ARC', 'LINE', 'LINE']);
    for (const e of entidades) assert.equal(e.grupos[8], 'CORTE');

    const [exterior, interior, l1, l2] = entidades;
    assert.equal(exterior.grupos[40], '600');
    assert.equal(interior.grupos[40], '500');
    assert.equal(exterior.grupos[50], '60');
    assert.equal(exterior.grupos[51], '120');

    // Las líneas unen los extremos de los dos arcos.
    const cerca = (a, b) => assert.ok(Math.abs(Number(a) - b) < 1e-5, `${a} != ${b}`);
    cerca(l1.grupos[10], 500 * Math.cos(Math.PI / 3));
    cerca(l1.grupos[20], 500 * Math.sin(Math.PI / 3));
    cerca(l1.grupos[11], 600 * Math.cos(Math.PI / 3));
    cerca(l2.grupos[10], -250);
    // Cuerda exterior: distancia entre los extremos exteriores = 600.
    const ancho = Number(l1.grupos[11]) - Number(l2.grupos[11]);
    cerca(ancho, 600);
});

test('anillo completo: dos círculos', () => {
    const { entidades } = leerEntidades(dxfSectorCorona(500, 600, 360));
    assert.deepEqual(entidades.map(e => e.tipo), ['CIRCLE', 'CIRCLE']);
    assert.deepEqual(entidades.map(e => e.grupos[40]), ['600', '500']);
});

test('la cabecera declara milímetros', () => {
    const dxf = dxfSectorCorona(500, 600, 90);
    assert.match(dxf, /\$INSUNITS\n70\n4\n/);
});
