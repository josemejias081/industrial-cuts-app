const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('../js/core/logo.js');

const raiz = path.join(__dirname, '..');

test('los SVG publicados coinciden con la geometría del núcleo', () => {
    assert.equal(fs.readFileSync(path.join(raiz, 'img/logo/simbolo.svg'), 'utf8'), L.svgSimboloLogo());
    assert.equal(fs.readFileSync(path.join(raiz, 'img/logo/favicon.svg'), 'utf8'), L.svgSimboloLogo({ conBarra: false }));
});

test('la «C» tiene tres sectores iguales separados por el mismo hueco y abierta a la derecha', () => {
    const s = L.sectoresLogo();
    assert.equal(s.length, 3);
    const tramo = s[0].hasta - s[0].desde;
    for (const x of s) assert.ok(Math.abs(x.hasta - x.desde - tramo) < 1e-9);
    assert.ok(Math.abs(s[1].desde - s[0].hasta - L.LOGO.hueco) < 1e-9);
    assert.equal(s[0].desde, 40);
    assert.ok(Math.abs(s[2].hasta - 320) < 1e-9);
});

test('el favicon no lleva la «I»', () => {
    assert.match(L.svgSimboloLogo(), /#f59e0b/);
    assert.doesNotMatch(L.svgSimboloLogo({ conBarra: false }), /#f59e0b/);
});

test('el logo del PDF queda dentro de su recuadro', () => {
    const llamadas = [];
    const doc = new Proxy({}, { get: (_, n) => (...a) => { llamadas.push([n, a]); } });
    L.dibujarLogoPdf(doc, 15, 12, 16);
    const lineas = llamadas.filter(([n]) => n === 'lines');
    assert.equal(lineas.length, 3);
    for (const [, [tramos, x0, y0, , estilo, cerrado]] of lineas) {
        assert.equal(estilo, 'F');
        assert.equal(cerrado, true);
        let x = x0, y = y0;
        for (const [dx, dy] of tramos) {
            x += dx; y += dy;
            assert.ok(x >= 15 && x <= 31 && y >= 12 && y <= 28);
        }
    }
});
