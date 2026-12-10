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

    // Redondeo a micras para evitar errores de coma flotante con medidas decimales.
    function redondear(valor) {
        return Math.round(valor * 1e6) / 1e6;
    }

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
    // El kerf no cuenta en el borde: una pieza del tamaño exacto de la chapa cabe.
    function buscarPiezaInvalida(piezas, permiteRotar, chW, chH) {
        return piezas.find(p => {
            const cabeNormal = p.w <= chW && p.h <= chH;
            const cabeRotada = permiteRotar && p.h <= chW && p.w <= chH;
            return !cabeNormal && !cabeRotada;
        });
    }

    // Empaquetado por espacios libres con cortes de guillotina.
    //
    // Cada pieza reserva (w + kerf) x (h + kerf): su medida más el corte que la
    // separa de la siguiente. Para que el kerf no cuente en el borde, se empaqueta
    // sobre una chapa virtual de (chW + kerf) x (chH + kerf): la última pieza de una
    // fila puede llegar justo al borde real. Así, x + fw <= chW siempre.
    //
    // Devuelve [{ piezas, espacios }]; los espacios (retazos) en medidas reales.
    function empaquetarPiezas(piezas, kerf, permiteRotar, chW, chH) {
        const anchoVirtual = redondear(chW + kerf);
        const altoVirtual = redondear(chH + kerf);
        const chapas = [];
        piezas.forEach(p => {
            let puesto = false;
            const pw = redondear(p.w + kerf), ph = redondear(p.h + kerf);

            for (const ch of chapas) {
                for (let s = 0; s < ch.espacios.length; s++) {
                    const esp = ch.espacios[s];
                    const cabeN = (pw <= esp.w && ph <= esp.h);
                    const cabeR = permiteRotar && (ph <= esp.w && pw <= esp.h);
                    if (cabeN || cabeR) {
                        let fW = pw, fH = ph;
                        if (cabeR && (!cabeN || (esp.w - ph < esp.w - pw))) { fW = ph; fH = pw; }
                        ch.piezas.push({ ...p, x: esp.x, y: esp.y, fw: redondear(fW - kerf), fh: redondear(fH - kerf) });
                        const eD = { x: redondear(esp.x + fW), y: esp.y, w: redondear(esp.w - fW), h: esp.h };
                        const eA = { x: esp.x, y: redondear(esp.y + fH), w: fW, h: redondear(esp.h - fH) };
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
                const cabeNormal = p.w <= chW && p.h <= chH;
                const fW = cabeNormal ? pw : ph;
                const fH = cabeNormal ? ph : pw;
                chapas.push({
                    piezas: [{ ...p, x: 0, y: 0, fw: redondear(fW - kerf), fh: redondear(fH - kerf) }],
                    espacios: [
                        { x: fW, y: 0, w: redondear(anchoVirtual - fW), h: altoVirtual },
                        { x: 0, y: fH, w: fW, h: redondear(altoVirtual - fH) }
                    ].filter(espacio => espacio.w > 1 && espacio.h > 1)
                });
            }
        });

        // Cada espacio virtual incluye un kerf al final (un corte o el borde virtual):
        // la medida real aprovechable es la virtual menos el kerf.
        chapas.forEach(ch => {
            ch.espacios = ch.espacios
                .map(e => ({ x: e.x, y: e.y, w: redondear(e.w - kerf), h: redondear(e.h - kerf) }))
                .filter(e => e.w > 0 && e.h > 0);
        });
        return chapas;
    }

    // Plan completo: valida, prueba dos órdenes y se queda con el de menos chapas.
    // Devuelve { chapas, piezaInvalida, chapasExtraPorKerf }.
    // chapasExtraPorKerf: chapas de más respecto al mismo cálculo sin kerf, para
    // avisar al planificador (opción estricta: nunca se cortan piezas más cortas).
    function calcularPlan2D(pedido, { kerf, permiteRotar, chW, chH }) {
        const todas = expandirPedido(pedido);
        const piezaInvalida = buscarPiezaInvalida(todas, permiteRotar, chW, chH);
        if (piezaInvalida) return { piezaInvalida, chapas: [], chapasExtraPorKerf: 0 };

        const mejorPlan = k => [
            empaquetarPiezas(todas, k, permiteRotar, chW, chH),
            empaquetarPiezas(intercalarOrden(todas), k, permiteRotar, chW, chH)
        ].reduce((mejor, actual) => actual.length < mejor.length ? actual : mejor);

        const chapas = mejorPlan(kerf);
        const chapasExtraPorKerf = kerf > 0 ? Math.max(0, chapas.length - mejorPlan(0).length) : 0;
        return { chapas, piezaInvalida: null, chapasExtraPorKerf };
    }

    // Posición y tamaño de una pieza colocada, en % de la chapa, para dibujar el
    // plano con CSS. Al ser relativo, el plano se adapta a cualquier ancho de pantalla.
    function posicionRelativa(pieza, chW, chH) {
        const pct = (valor, total) => `${Math.round((valor / total) * 1e6) / 1e4}%`;
        return {
            left: pct(pieza.x, chW),
            top: pct(pieza.y, chH),
            width: pct(pieza.fw, chW),
            height: pct(pieza.fh, chH)
        };
    }

    return { expandirPedido, intercalarOrden, buscarPiezaInvalida, empaquetarPiezas, calcularPlan2D, posicionRelativa };
});
