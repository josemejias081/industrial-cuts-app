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

    // Ordenes de prueba de las piezas (ya expandidas). Cada uno favorece pedidos distintos.
    const ORDENES = {
        area: piezas => piezas,
        intercalado: piezas => intercalarOrden(piezas),
        ladoMayor: piezas => [...piezas].sort((a, b) =>
            Math.max(b.w, b.h) - Math.max(a.w, a.h) || (b.w * b.h) - (a.w * a.h)),
        perimetro: piezas => [...piezas].sort((a, b) => (b.w + b.h) - (a.w + a.h))
    };

    // Reglas del algoritmo original: primer espacio libre (por posición) donde
    // cabe, gira solo si así la pieza queda más ancha, primera pieza de cada
    // chapa sin girar y corte vertical primero.
    const REGLAS_BASE = { eleccion: 'primero', corte: 'vertical' };

    // Puntuación de colocar (fW x fH) en el espacio: menor es mejor.
    const PUNTUACIONES = {
        area: (esp, fW, fH) => [esp.w * esp.h - fW * fH, Math.min(esp.w - fW, esp.h - fH)],
        ladoCorto: (esp, fW, fH) => [Math.min(esp.w - fW, esp.h - fH), Math.max(esp.w - fW, esp.h - fH)],
        ladoLargo: (esp, fW, fH) => [Math.max(esp.w - fW, esp.h - fH), Math.min(esp.w - fW, esp.h - fH)]
    };

    function compararPuntuacion(a, b) {
        return a[0] - b[0] || a[1] - b[1];
    }

    // Parte el espacio libre tras colocar una pieza de (fW x fH) en su esquina.
    // Las dos formas son cortes de guillotina:
    //  - vertical: primero un corte vertical a lo alto de todo el espacio; el
    //    hueco de la derecha ocupa todo el alto y el de abajo, el ancho de la pieza.
    //  - horizontal: primero un corte horizontal a lo ancho; el hueco de abajo
    //    ocupa todo el ancho y el de la derecha, el alto de la pieza.
    function partirEspacio(esp, fW, fH, corte) {
        const sobraW = redondear(esp.w - fW);
        const sobraH = redondear(esp.h - fH);
        let horizontal;
        if (corte === 'vertical') horizontal = false;
        else if (corte === 'horizontal') horizontal = true;
        else if (corte === 'sobranteCorto') horizontal = sobraW <= sobraH;
        else if (corte === 'sobranteLargo') horizontal = sobraW > sobraH;
        // maxArea: deja el hueco más grande posible, el más aprovechable como retazo.
        else horizontal = esp.w * sobraH >= sobraW * esp.h;

        const derecha = { x: redondear(esp.x + fW), y: esp.y, w: sobraW, h: horizontal ? fH : esp.h };
        const abajo = { x: esp.x, y: redondear(esp.y + fH), w: horizontal ? esp.w : fW, h: sobraH };
        // Huecos de 1 mm o menos (en la chapa virtual) no son aprovechables.
        return [derecha, abajo].filter(e => e.w > 1 && e.h > 1);
    }

    // Busca dónde colocar la pieza (pw x ph, ya con kerf) en los espacios de una chapa.
    // Devuelve { indice, fW, fH } o null.
    function elegirEspacio(espacios, pw, ph, permiteRotar, eleccion, nuevaChapa) {
        if (eleccion === 'primero') {
            for (let s = 0; s < espacios.length; s++) {
                const esp = espacios[s];
                const cabeN = pw <= esp.w && ph <= esp.h;
                const cabeR = permiteRotar && ph <= esp.w && pw <= esp.h;
                if (!cabeN && !cabeR) continue;
                // Regla original: en chapa nueva, sin girar si cabe; si no, gira
                // cuando así la pieza queda más ancha.
                const girar = cabeR && (!cabeN || (!nuevaChapa && ph > pw));
                return girar ? { indice: s, fW: ph, fH: pw } : { indice: s, fW: pw, fH: ph };
            }
            return null;
        }
        const puntuar = PUNTUACIONES[eleccion];
        const girar = permiteRotar && pw !== ph;
        let mejor = null;
        const probar = (esp, s, fW, fH) => {
            if (fW > esp.w || fH > esp.h) return;
            const puntos = puntuar(esp, fW, fH);
            if (!mejor || compararPuntuacion(puntos, mejor.puntos) < 0) mejor = { indice: s, fW, fH, puntos };
        };
        for (let s = 0; s < espacios.length; s++) {
            probar(espacios[s], s, pw, ph);
            if (girar) probar(espacios[s], s, ph, pw);
        }
        return mejor;
    }

    // Empaquetado por espacios libres con cortes de guillotina.
    //
    // Cada pieza reserva (w + kerf) x (h + kerf): su medida más el corte que la
    // separa de la siguiente. Para que el kerf no cuente en el borde, se empaqueta
    // sobre una chapa virtual de (chW + kerf) x (chH + kerf): la última pieza de una
    // fila puede llegar justo al borde real. Así, x + fw <= chW siempre.
    //
    // Las piezas se colocan en orden, en la primera chapa donde quepan (nunca se
    // vuelve a una chapa anterior para dejar hueco). Las reglas eligen el espacio,
    // la orientación y cómo partir el sobrante; por defecto, las del algoritmo
    // original.
    //
    // Devuelve [{ piezas, espacios }]; los espacios (retazos) en medidas reales.
    function empaquetarPiezas(piezas, kerf, permiteRotar, chW, chH, reglas = REGLAS_BASE) {
        const anchoVirtual = redondear(chW + kerf);
        const altoVirtual = redondear(chH + kerf);
        const ordenarEspacios = reglas.eleccion === 'primero';
        const chapas = [];
        // Medidas máximas de los huecos de cada chapa (mayor ancho, mayor alto y
        // mayor lado corto): si la pieza no cumple con ellas, no cabe en ningún
        // hueco y no hace falta recorrerlos.
        const maximos = [];
        // Chapas que aún pueden recibir piezas. Una chapa se cierra cuando su hueco
        // más ancho es más estrecho que el lado corto de todas las piezas que faltan.
        let abiertas = [];

        const medidas = piezas.map(p => ({ pw: redondear(p.w + kerf), ph: redondear(p.h + kerf) }));
        // menorLadoRestante[i]: lado corto más pequeño entre las piezas i, i+1, ...
        const menorLadoRestante = new Array(piezas.length + 1).fill(Infinity);
        for (let i = piezas.length - 1; i >= 0; i--) {
            menorLadoRestante[i] = Math.min(menorLadoRestante[i + 1], medidas[i].pw, medidas[i].ph);
        }

        const colocar = (indice, p, pw, ph, nuevaChapa) => {
            const ch = chapas[indice];
            const max = maximos[indice];
            if (max && (Math.min(pw, ph) > max.corto ||
                !((pw <= max.w && ph <= max.h) || (permiteRotar && ph <= max.w && pw <= max.h)))) return false;
            const sitio = elegirEspacio(ch.espacios, pw, ph, permiteRotar, reglas.eleccion, nuevaChapa);
            if (!sitio) return false;
            const esp = ch.espacios[sitio.indice];
            ch.piezas.push({ ...p, x: esp.x, y: esp.y, fw: redondear(sitio.fW - kerf), fh: redondear(sitio.fH - kerf) });
            ch.espacios.splice(sitio.indice, 1, ...partirEspacio(esp, sitio.fW, sitio.fH, reglas.corte));
            if (ordenarEspacios) ch.espacios.sort((a, b) => a.y - b.y || a.x - b.x);
            let w = 0, h = 0, corto = 0;
            for (const e of ch.espacios) {
                if (e.w > w) w = e.w;
                if (e.h > h) h = e.h;
                const lado = e.w < e.h ? e.w : e.h;
                if (lado > corto) corto = lado;
            }
            maximos[indice] = { w, h, corto };
            return true;
        };

        piezas.forEach((p, i) => {
            const { pw, ph } = medidas[i];
            let puesta = false;
            for (const indice of abiertas) {
                if (colocar(indice, p, pw, ph, false)) { puesta = true; break; }
            }
            if (!puesta) {
                chapas.push({ piezas: [], espacios: [{ x: 0, y: 0, w: anchoVirtual, h: altoVirtual }] });
                abiertas.push(chapas.length - 1);
                // buscarPiezaInvalida garantiza que cabe en una chapa vacía.
                if (!colocar(chapas.length - 1, p, pw, ph, true)) throw new Error(`La pieza ${p.w}x${p.h} no cabe en la chapa`);
            }
            const minimo = menorLadoRestante[i + 1];
            abiertas = abiertas.filter(indice => maximos[indice].corto >= minimo);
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

    // Combinaciones que se prueban. Primero las del algoritmo original, así el
    // plan nunca usa más chapas que antes. Las demás se eligieron midiendo con
    // 3000 pedidos aleatorios (mitad para elegir, mitad para validar) entre 60
    // combinaciones de orden, elección de espacio y forma de partir el sobrante:
    // estas 8 logran casi el mismo ahorro que probarlas todas (un 0,2 % de
    // chapas más) con una sexta parte del trabajo, para que el cálculo siga
    // siendo inmediato.
    const ESTRATEGIAS = [
        { orden: 'area', ...REGLAS_BASE },
        { orden: 'intercalado', ...REGLAS_BASE },
        { orden: 'area', eleccion: 'ladoCorto', corte: 'horizontal' },
        { orden: 'ladoMayor', eleccion: 'ladoCorto', corte: 'vertical' },
        { orden: 'perimetro', eleccion: 'area', corte: 'sobranteCorto' },
        { orden: 'area', eleccion: 'ladoLargo', corte: 'horizontal' },
        { orden: 'area', eleccion: 'ladoCorto', corte: 'sobranteLargo' },
        { orden: 'intercalado', eleccion: 'ladoCorto', corte: 'sobranteLargo' },
        { orden: 'intercalado', eleccion: 'area', corte: 'maxArea' },
        { orden: 'ladoMayor', eleccion: 'ladoCorto', corte: 'sobranteLargo' }
    ];

    // Número de cortes del plan. En guillotina cada corte parte un trozo en dos,
    // así que en cada chapa: cortes = piezas + retazos - 1. Menos cortes es un
    // plan más sencillo de cortar y con menos recortes sueltos (por ejemplo,
    // paneles iguales en paralelo en lugar de mezclar orientaciones).
    function contarCortes(chapas) {
        return chapas.reduce((total, ch) => total + ch.piezas.length + ch.espacios.length - 1, 0);
    }

    // Área del retazo más grande del plan (en medidas reales): el que más se
    // aprovecha después en el taller.
    function mayorRetazo(chapas) {
        let mayor = 0;
        for (const ch of chapas) for (const e of ch.espacios) if (e.w * e.h > mayor) mayor = e.w * e.h;
        return mayor;
    }

    // Orden de preferencia entre planos: menos chapas; si empatan, menos cortes;
    // si también, el retazo más grande; y si todo empata, el primero probado.
    function esMejorPlan(a, b) {
        if (a.chapas.length !== b.chapas.length) return a.chapas.length < b.chapas.length;
        if (a.cortes !== b.cortes) return a.cortes < b.cortes;
        return a.retazo > b.retazo + 1e-6;
    }

    // Prueba todas las estrategias y se queda con el mejor plan (ver esMejorPlan).
    function mejorEmpaquetado(todas, kerf, permiteRotar, chW, chH) {
        let mejor = null;
        for (const estrategia of ESTRATEGIAS) {
            const chapas = empaquetarPiezas(ORDENES[estrategia.orden](todas), kerf, permiteRotar, chW, chH, estrategia);
            const candidato = { chapas, cortes: contarCortes(chapas), retazo: mayorRetazo(chapas) };
            if (!mejor || esMejorPlan(candidato, mejor)) mejor = candidato;
        }
        return mejor.chapas;
    }

    // Plan completo: valida, prueba varias estrategias y se queda con la de menos chapas.
    // Devuelve { chapas, piezaInvalida, chapasExtraPorKerf }.
    // chapasExtraPorKerf: chapas de más respecto al mismo cálculo sin kerf, para
    // avisar al planificador (opción estricta: nunca se cortan piezas más cortas).
    function calcularPlan2D(pedido, { kerf, permiteRotar, chW, chH }) {
        const todas = expandirPedido(pedido);
        const piezaInvalida = buscarPiezaInvalida(todas, permiteRotar, chW, chH);
        if (piezaInvalida) return { piezaInvalida, chapas: [], chapasExtraPorKerf: 0 };

        const chapas = mejorEmpaquetado(todas, kerf, permiteRotar, chW, chH);
        const chapasExtraPorKerf = kerf > 0
            ? Math.max(0, chapas.length - mejorEmpaquetado(todas, 0, permiteRotar, chW, chH).length)
            : 0;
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

    return { expandirPedido, intercalarOrden, buscarPiezaInvalida, empaquetarPiezas, ESTRATEGIAS, calcularPlan2D, posicionRelativa };
});
