// Pruebas del núcleo de curvado: geometría de arcos y plan de cortes.
// Los casos de referencia están calculados a mano (docs/curvado/diseno_modulo_curvado.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const {
    calcularCurvado, planBarrasCurvado, planChapasCurvado, formatoMm, redondearArriba, cajaSectorCorona
} = require('../js/core/bending.js');

function cerca(real, esperado, tolerancia = 0.01) {
    assert.ok(Math.abs(real - esperado) <= tolerancia, `esperaba ${esperado}, obtuve ${real}`);
}

test('círculo básico: Ø1000 en 4 piezas', () => {
    // Chapa a láser con la cara exterior en Ø1000: la cuerda y la flecha clásicas.
    const r = calcularCurvado({ tipo: 'chapa_laser', diametroInterior: 900, diametroExterior: 1000, anguloTotal: 360, piezas: 4 });
    assert.equal(r.error, undefined);
    cerca(r.theta, 90);
    cerca(r.caras.exterior.cuerda, 707.11);
    cerca(r.caras.exterior.flecha, 146.45);
    cerca(r.caras.exterior.arco, 785.40);
});

test('tubo cuadrado 50x50x3, Ø interior 2000, 4 piezas, margen 150', () => {
    const r = calcularCurvado({
        tipo: 'tubo_cuadrado', lado: 50, espesor: 3,
        diametro: 2000, cara: 'interior', anguloTotal: 360, piezas: 4, margen: 150
    });
    assert.equal(r.error, undefined);
    cerca(r.radios.interior, 1000);
    cerca(r.radios.eje, 1025);
    cerca(r.radios.exterior, 1050);
    cerca(r.desarrollo, 1610.07);
    cerca(r.largoCorte, 1910.1, 1e-9);
    cerca(r.caras.interior.cuerda, 1414.21);
    cerca(r.caras.eje.cuerda, 1449.57);
    cerca(r.caras.exterior.cuerda, 1484.92);
    cerca(r.caras.eje.flecha, 300.22);
    assert.equal(r.cara, 'interior');
});

test('chapa rolada 8 mm x 500, Ø interior 2000, 4 piezas, margen 100', () => {
    const r = calcularCurvado({
        tipo: 'chapa_rolada', espesor: 8, anchoChapa: 500,
        diametro: 2000, cara: 'interior', anguloTotal: 360, piezas: 4, margen: 100
    });
    assert.equal(r.error, undefined);
    cerca(r.radios.eje, 1004);
    cerca(r.desarrollo, 1577.08);
    cerca(r.largoCorte, 1777.1, 1e-9);
    cerca(r.caras.interior.cuerda, 1414.21);
    cerca(r.caras.exterior.cuerda, 1425.53);
    cerca(r.caras.interior.flecha, 292.89);
});

test('chapa a láser: Ø int 1000, Ø ext 1200, 6 piezas', () => {
    const r = calcularCurvado({ tipo: 'chapa_laser', diametroInterior: 1000, diametroExterior: 1200, espesor: 6, anguloTotal: 360, piezas: 6 });
    assert.equal(r.error, undefined);
    cerca(r.theta, 60);
    cerca(r.caras.exterior.cuerda, 600);
    cerca(r.caras.interior.cuerda, 500);
    cerca(r.caras.exterior.arco, 628.32);
    cerca(r.caras.interior.arco, 523.60);
    cerca(r.caja.ancho, 600);
    cerca(r.caja.alto, 166.99);
    // El láser no lleva margen recto ni largo de corte.
    assert.equal(r.largoCorte, null);
    assert.equal(r.margen, 0);
});

test('el diámetro se puede dar por la cara interior, el eje o la exterior', () => {
    const base = { tipo: 'tubo_redondo', diametroTubo: 40, espesor: 2, anguloTotal: 360, piezas: 2, margen: 0 };
    const interior = calcularCurvado({ ...base, diametro: 1000, cara: 'interior' });
    const eje = calcularCurvado({ ...base, diametro: 1040, cara: 'eje' });
    const exterior = calcularCurvado({ ...base, diametro: 1080, cara: 'exterior' });
    for (const r of [interior, eje, exterior]) {
        cerca(r.radios.interior, 500);
        cerca(r.radios.eje, 520);
        cerca(r.radios.exterior, 540);
    }
});

test('tubo rectangular: el radio neutro depende del lado que queda en el plano', () => {
    const base = { tipo: 'tubo_rectangular', alto: 80, ancho: 40, espesor: 3, diametro: 2000, cara: 'interior', anguloTotal: 360, piezas: 4, margen: 0 };
    cerca(calcularCurvado({ ...base, ladoEnPlano: 'alto' }).radios.eje, 1040);
    cerca(calcularCurvado({ ...base, ladoEnPlano: 'ancho' }).radios.eje, 1020);
});

test('arco parcial: 180° en 3 piezas', () => {
    const r = calcularCurvado({ tipo: 'tubo_redondo', diametroTubo: 50, espesor: 2, diametro: 1000, cara: 'eje', anguloTotal: 180, piezas: 3, margen: 0 });
    cerca(r.theta, 60);
    cerca(r.caras.eje.cuerda, 500);
    assert.equal(r.cerrado, false);
});

test('una sola pieza de 360°: no hay cuerda y se avisa', () => {
    const r = calcularCurvado({ tipo: 'tubo_redondo', diametroTubo: 50, espesor: 2, diametro: 1000, cara: 'eje', anguloTotal: 360, piezas: 1, margen: 100 });
    assert.equal(r.error, undefined);
    cerca(r.caras.eje.cuerda, 0, 1e-9);
    assert.equal(r.anilloCompleto, true);
    cerca(r.desarrollo, Math.PI * 1000);
});

test('validaciones de entrada', () => {
    const ok = { tipo: 'tubo_redondo', diametroTubo: 50, espesor: 2, diametro: 1000, cara: 'interior', anguloTotal: 360, piezas: 4, margen: 100 };
    assert.equal(calcularCurvado(ok).error, undefined);
    assert.match(calcularCurvado({ ...ok, tipo: 'nada' }).error, /tipo/i);
    assert.match(calcularCurvado({ ...ok, diametro: 0 }).error, /diámetro/i);
    assert.match(calcularCurvado({ ...ok, piezas: 2.5 }).error, /piezas/i);
    assert.match(calcularCurvado({ ...ok, piezas: 0 }).error, /piezas/i);
    assert.match(calcularCurvado({ ...ok, anguloTotal: 0 }).error, /ángulo/i);
    assert.match(calcularCurvado({ ...ok, anguloTotal: 361 }).error, /ángulo/i);
    assert.match(calcularCurvado({ ...ok, margen: -1 }).error, /margen/i);
    assert.match(calcularCurvado({ ...ok, espesor: 25 }).error, /espesor/i);
    // Ø por la cara exterior más pequeño que la sección: el radio interior no existe.
    assert.match(calcularCurvado({ ...ok, diametro: 80, cara: 'exterior' }).error, /diámetro/i);
    assert.match(calcularCurvado({ tipo: 'chapa_laser', diametroInterior: 1200, diametroExterior: 1000, anguloTotal: 360, piezas: 4 }).error, /exterior/i);
    assert.match(calcularCurvado({ ...ok, tipo: 'tubo_rectangular', alto: 80, ancho: 40, ladoEnPlano: 'otro' }).error, /lado/i);
});

test('caja del sector de corona en arcos mayores de 180°', () => {
    // 240°: la caja la marcan los puntos a 0° y 180° del arco exterior.
    const caja = cajaSectorCorona(100, 200, 240);
    cerca(caja.ancho, 400);
    cerca(caja.alto, 200 + 200 * Math.cos(Math.PI / 3));
    // Anillo completo: un cuadrado del diámetro exterior.
    const anillo = cajaSectorCorona(100, 200, 360);
    cerca(anillo.ancho, 400);
    cerca(anillo.alto, 400);
});

test('redondeo y formato', () => {
    assert.equal(redondearArriba(1910.07, 0.1), 1910.1);
    assert.equal(redondearArriba(1910.1, 0.1), 1910.1);
    assert.equal(redondearArriba(1910.0000001, 0.1), 1910);
    assert.equal(formatoMm(1414.2135), '1414,2');
    assert.equal(formatoMm(500), '500,0');
});

test('plan de barras: piezas separadas y barra continua', () => {
    const r = calcularCurvado({ tipo: 'tubo_cuadrado', lado: 50, espesor: 3, diametro: 2000, cara: 'interior', anguloTotal: 360, piezas: 4, margen: 150 });
    const plan = planBarrasCurvado(r, { longitudBarra: 6000, kerf: 3 });
    // 1910,1 x 4 con kerf 3: caben 3 por barra (5736,3), así que 2 barras.
    assert.equal(plan.piezaNoCabe, false);
    assert.equal(plan.barras.length, 2);
    assert.deepEqual(plan.barras[0], [1910.1, 1910.1, 1910.1]);
    // Continua: 4 x 1610,07 + 3 x 3 + 2 x 150 = 6749,3 > 6000: no cabe en una barra.
    cerca(plan.continua.largo, 6749.3, 1e-9);
    assert.equal(plan.continua.cabe, false);

    const larga = planBarrasCurvado(r, { longitudBarra: 12000, kerf: 3 });
    assert.equal(larga.barras.length, 1);
    assert.equal(larga.continua.cabe, true);
    cerca(larga.continua.sobrante, 12000 - 6749.3, 1e-9);
    // Margen perdido: 2 x 4 x 150 por separado, 2 x 150 en continua.
    assert.equal(larga.margenPerdido.separadas, 1200);
    assert.equal(larga.margenPerdido.continua, 300);
});

test('plan de barras: una pieza más larga que la barra no se corta más corta', () => {
    const r = calcularCurvado({ tipo: 'tubo_redondo', diametroTubo: 50, espesor: 2, diametro: 4000, cara: 'interior', anguloTotal: 360, piezas: 2, margen: 200 });
    const plan = planBarrasCurvado(r, { longitudBarra: 6000, kerf: 0 });
    assert.equal(plan.piezaNoCabe, true);
    assert.deepEqual(plan.barras, []);
});

test('plan de chapas: los rectángulos de la chapa rolada van al empaquetado en guillotina', () => {
    const r = calcularCurvado({ tipo: 'chapa_rolada', espesor: 8, anchoChapa: 500, diametro: 2000, cara: 'interior', anguloTotal: 360, piezas: 4, margen: 100 });
    const plan = planChapasCurvado(r, { kerf: 3, permiteRotar: true, chW: 3000, chH: 1500 });
    assert.equal(plan.piezaInvalida, null);
    const piezas = plan.chapas.flatMap(ch => ch.piezas);
    assert.equal(piezas.length, 4);
    for (const p of piezas) assert.deepEqual([p.w, p.h], [1777.1, 500]);
    // Tira continua: 4 x 1577,08 + 3 x 3 + 200 = 6517,3 > 3000: no cabe.
    assert.equal(plan.continua.cabe, false);
});

test('el láser no tiene plan de cortes lineal', () => {
    const r = calcularCurvado({ tipo: 'chapa_laser', diametroInterior: 1000, diametroExterior: 1200, anguloTotal: 360, piezas: 6 });
    assert.throws(() => planBarrasCurvado(r, { longitudBarra: 6000, kerf: 0 }), /láser/i);
});
