// Pruebas de lectura y validación de entradas del usuario.
const test = require('node:test');
const assert = require('node:assert/strict');
const { leerNumero, esMedidaValida, esKerfValido, esCantidadValida, escaparHtml } = require('../js/core/input.js');

test('leerNumero admite coma o punto decimal', () => {
    assert.equal(leerNumero('2,5'), 2.5);
    assert.equal(leerNumero('3.2'), 3.2);
    assert.equal(leerNumero(' 1500 '), 1500);
    assert.equal(leerNumero('.5'), 0.5);
    assert.equal(leerNumero(7), 7);
});

test('leerNumero rechaza textos vacíos o incompletos', () => {
    for (const valor of ['', '   ', null, undefined, 'abc', '12abc', '1,2,3', '2e3']) {
        assert.ok(Number.isNaN(leerNumero(valor)), `debería rechazar ${JSON.stringify(valor)}`);
    }
});

test('esMedidaValida exige un número mayor que 0', () => {
    assert.ok(esMedidaValida(0.5));
    assert.ok(esMedidaValida(1500));
    for (const v of [0, -500, NaN, Infinity]) assert.ok(!esMedidaValida(v));
});

test('esKerfValido admite 0 y decimales, no negativos', () => {
    assert.ok(esKerfValido(0));
    assert.ok(esKerfValido(3.2));
    for (const v of [-1, NaN, Infinity]) assert.ok(!esKerfValido(v));
});

test('esCantidadValida exige un entero mayor que 0', () => {
    assert.ok(esCantidadValida(1));
    for (const v of [0, -2, 2.5, NaN]) assert.ok(!esCantidadValida(v));
});

test('escaparHtml neutraliza etiquetas y comillas', () => {
    assert.equal(escaparHtml('<b>X</b> & "y" \'z\''), '&lt;b&gt;X&lt;/b&gt; &amp; &quot;y&quot; &#39;z&#39;');
    assert.equal(escaparHtml('Lateral 1200'), 'Lateral 1200');
});
