// Núcleo de cálculo para cortes 2D (placas y tableros), compatible con guillotina.
// Funciones puras: no leen el DOM ni localStorage. Se cargan como script
// clásico en el navegador (window.IndCutCore) y con require() en Node (pruebas).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.IndCutCore = Object.assign(root.IndCutCore || {}, api);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // Convierte el pedido [{ w, h, c, n, id }] en una pieza por unidad, de mayor a menor área.
    function expandirPedido(pedido) {
        const todas = [];
        pedido.forEach(p => { for (let i = 0; i < p.c; i++) todas.push({ ...p }); });
        return todas.sort((a, b) => (b.w * b.h) - (a.w * a.h));
    }

    // Intercala grande, pequeña, grande, pequeña... como orden alternativo de prueba.
    function intercalarOrden(piezas) {
        const orden = [];
        let inicio = 0;
        let fin = piezas.length - 1;
        while (inicio <= fin) {
            orden.push(piezas[inicio++]);
            if (inicio <= fin) orden.push(piezas[fin--]);
        }
        return orden;
    }

    // Primera pieza que no cabe en la chapa en ninguna orientación permitida.
    function buscarPiezaInvalida(piezas, kerf, permiteRotar, chW, chH) {
        return piezas.find(p => {
            const cabeNormal = p.w + kerf <= chW && p.h + kerf <= chH;
            const cabeRotada = permiteRotar && p.h + kerf <= chW && p.w + kerf <= chH;
            return !cabeNormal && !cabeRotada;
        });
    }

    // Empaquetado por espacios libres con cortes de guillotina.
    // Cada pieza ocupa (w + kerf) x (h + kerf). Devuelve [{ piezas, espacios }].
    function empaquetarPiezas(piezas, kerf, permiteRotar, chW, chH) {
        const chapas = [];
        piezas.forEach(p => {
            let puesto = false;
            const pw = p.w + kerf, ph = p.h + kerf;

            for (const ch of chapas) {
                for (let s = 0; s < ch.espacios.length; s++) {
                    const esp = ch.espacios[s];
                    const cabeN = (pw <= esp.w && ph <= esp.h);
                    const cabeR = permiteRotar && (ph <= esp.w && pw <= esp.h);
                    if (cabeN || cabeR) {
                        let fW = pw, fH = ph;
                        if (cabeR && (!cabeN || (esp.w - ph < esp.w - pw))) { fW = ph; fH = pw; }
                        ch.piezas.push({ ...p, x: esp.x, y: esp.y, fw: fW - kerf, fh: fH - kerf });
                        const eD = { x: esp.x + fW, y: esp.y, w: esp.w - fW, h: esp.h };
                        const eA = { x: esp.x, y: esp.y + fH, w: fW, h: esp.h - fH };
                        ch.espacios.splice(s, 1);
                        if (eD.w > 1) ch.espacios.push(eD);
                        if (eA.h > 1) ch.espacios.push(eA);
                        ch.espacios.sort((a, b) => a.y - b.y || a.x - b.x);
                        puesto = true;
                        break;
                    }
                }
                if (puesto) break;
            }
            if (!puesto) {
                const cabeNormal = p.w + kerf <= chW && p.h + kerf <= chH;
                const fW = cabeNormal ? p.w + kerf : p.h + kerf;
                const fH = cabeNormal ? p.h + kerf : p.w + kerf;
                chapas.push({
                    piezas: [{ ...p, x: 0, y: 0, fw: fW - kerf, fh: fH - kerf }],
                    espacios: [
                        { x: fW, y: 0, w: chW - fW, h: chH },
                        { x: 0, y: fH, w: fW, h: chH - fH }
                    ].filter(espacio => espacio.w > 1 && espacio.h > 1)
                });
            }
        });
        return chapas;
    }

    // Plan completo: valida, prueba dos órdenes y se queda con el de menos chapas.
    // Devuelve { chapas } o { piezaInvalida } si alguna pieza no cabe.
    function calcularPlan2D(pedido, { kerf, permiteRotar, chW, chH }) {
        const todas = expandirPedido(pedido);
        const piezaInvalida = buscarPiezaInvalida(todas, kerf, permiteRotar, chW, chH);
        if (piezaInvalida) return { piezaInvalida, chapas: [] };

        const resultados = [
            empaquetarPiezas(todas, kerf, permiteRotar, chW, chH),
            empaquetarPiezas(intercalarOrden(todas), kerf, permiteRotar, chW, chH)
        ];
        const chapas = resultados.reduce((mejor, actual) => actual.length < mejor.length ? actual : mejor);
        return { chapas, piezaInvalida: null };
    }

    return { expandirPedido, intercalarOrden, buscarPiezaInvalida, empaquetarPiezas, calcularPlan2D };
});
