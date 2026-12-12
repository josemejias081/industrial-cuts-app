// Exportación DXF (texto ASCII, formato R12) de la pieza de chapa a láser:
// un sector de corona con el centro del círculo en el origen y el eje de
// simetría vertical. Unidades: mm a escala 1:1. Sin librerías externas.
// Se carga como script clásico en el navegador (window.IndCutCore) y con
// require() en Node (pruebas).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.IndCutCore = Object.assign(root.IndCutCore || {}, api);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    const CAPA = 'CORTE';

    // Número con hasta 6 decimales, sin ceros sobrantes ni "-0".
    function numeroDxf(valor) {
        const texto = (Math.round(valor * 1e6) / 1e6).toFixed(6).replace(/\.?0+$/, '');
        return texto === '-0' ? '0' : texto;
    }

    // Cada par del DXF: código de grupo y valor, en líneas separadas.
    function pares(lista) {
        return lista.map(([codigo, valor]) => `${codigo}\n${valor}`).join('\n');
    }

    function arco(r, inicio, fin) {
        return pares([[0, 'ARC'], [8, CAPA], [10, 0], [20, 0], [30, 0], [40, numeroDxf(r)], [50, numeroDxf(inicio)], [51, numeroDxf(fin)]]);
    }

    function circulo(r) {
        return pares([[0, 'CIRCLE'], [8, CAPA], [10, 0], [20, 0], [30, 0], [40, numeroDxf(r)]]);
    }

    function linea(x1, y1, x2, y2) {
        return pares([[0, 'LINE'], [8, CAPA], [10, numeroDxf(x1)], [20, numeroDxf(y1)], [30, 0], [11, numeroDxf(x2)], [21, numeroDxf(y2)], [31, 0]]);
    }

    // Entidades del contorno: dos arcos y dos líneas radiales, o dos círculos
    // si la pieza es un anillo completo. Los arcos del DXF van en sentido
    // antihorario, del ángulo inicial al final.
    function entidadesSectorCorona(radioInterior, radioExterior, angulo) {
        if (angulo >= 360) return [circulo(radioExterior), circulo(radioInterior)];
        const inicio = 90 - angulo / 2;
        const fin = 90 + angulo / 2;
        const punto = (r, grados) => [r * Math.cos(grados * Math.PI / 180), r * Math.sin(grados * Math.PI / 180)];
        const [xi0, yi0] = punto(radioInterior, inicio);
        const [xe0, ye0] = punto(radioExterior, inicio);
        const [xi1, yi1] = punto(radioInterior, fin);
        const [xe1, ye1] = punto(radioExterior, fin);
        return [
            arco(radioExterior, inicio, fin),
            arco(radioInterior, inicio, fin),
            linea(xi0, yi0, xe0, ye0),
            linea(xi1, yi1, xe1, ye1)
        ];
    }

    // Documento DXF completo de la pieza.
    function dxfSectorCorona(radioInterior, radioExterior, angulo) {
        const cabecera = pares([
            [0, 'SECTION'], [2, 'HEADER'],
            [9, '$ACADVER'], [1, 'AC1009'],
            // 4 = milímetros.
            [9, '$INSUNITS'], [70, 4],
            [0, 'ENDSEC']
        ]);
        const entidades = [pares([[0, 'SECTION'], [2, 'ENTITIES']]), ...entidadesSectorCorona(radioInterior, radioExterior, angulo), pares([[0, 'ENDSEC'], [0, 'EOF']])];
        return [cabecera, ...entidades].join('\n') + '\n';
    }

    return { dxfSectorCorona, numeroDxf };
});
