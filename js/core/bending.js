// Núcleo de cálculo del módulo de curvado: geometría de arcos (cuerda, flecha,
// desarrollo sobre la fibra neutra) y plan de cortes de las piezas.
// Funciones puras: no leen el DOM ni localStorage. Se cargan como script
// clásico en el navegador (window.IndCutCore) y con require() en Node (pruebas).
// En el navegador, linear.js y packing.js deben cargarse antes que este archivo.
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./linear.js'), require('./packing.js'));
    } else {
        const core = root.IndCutCore || {};
        root.IndCutCore = Object.assign(core, factory(core, core));
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (lineal, placas) {
    'use strict';

    // Tipos de material. "lineal": se curva en la curvadora y lleva margen recto.
    const TIPOS_CURVADO = {
        tubo_redondo: { etiqueta: 'Tubo redondo', lineal: true, chapa: false },
        tubo_cuadrado: { etiqueta: 'Tubo cuadrado', lineal: true, chapa: false },
        tubo_rectangular: { etiqueta: 'Tubo rectangular', lineal: true, chapa: false },
        chapa_rolada: { etiqueta: 'Chapa rolada', lineal: true, chapa: true },
        chapa_laser: { etiqueta: 'Chapa a láser', lineal: false, chapa: true }
    };

    const CARAS = ['interior', 'eje', 'exterior'];

    // Redondeo a micras para evitar errores de coma flotante.
    function redondear(valor) {
        return Math.round(valor * 1e6) / 1e6;
    }

    // Redondea hacia arriba al paso indicado (0,1 mm): una pieza nunca se corta
    // más corta de lo calculado. La tolerancia evita subir un paso por ruido de coma flotante.
    function redondearArriba(valor, paso = 0.1) {
        return redondear(Math.ceil(redondear(valor / paso) - 1e-6) * paso);
    }

    // Medida para mostrar: 1 decimal con coma ("1414,2").
    function formatoMm(valor) {
        return (Math.round(valor * 10) / 10).toFixed(1).replace('.', ',');
    }

    const esPositivo = v => typeof v === 'number' && Number.isFinite(v) && v > 0;

    // Medida de la sección en dirección radial (la que se reparte a cada lado
    // de la fibra neutra) y su descripción. Devuelve { radial, texto } o { error }.
    function seccion(e) {
        switch (e.tipo) {
            case 'tubo_redondo':
                if (!esPositivo(e.diametroTubo)) return { error: 'El diámetro del tubo debe ser mayor que 0.' };
                if (!esPositivo(e.espesor) || e.espesor >= e.diametroTubo / 2) return { error: 'El espesor del tubo debe ser mayor que 0 y menor que la mitad de su diámetro.' };
                return { radial: e.diametroTubo, texto: `Tubo redondo Ø${e.diametroTubo} x ${e.espesor} mm` };
            case 'tubo_cuadrado':
                if (!esPositivo(e.lado)) return { error: 'El lado del tubo debe ser mayor que 0.' };
                if (!esPositivo(e.espesor) || e.espesor >= e.lado / 2) return { error: 'El espesor del tubo debe ser mayor que 0 y menor que la mitad de su lado.' };
                return { radial: e.lado, texto: `Tubo cuadrado ${e.lado}x${e.lado}x${e.espesor} mm` };
            case 'tubo_rectangular': {
                if (!esPositivo(e.alto) || !esPositivo(e.ancho)) return { error: 'El alto y el ancho del tubo deben ser mayores que 0.' };
                if (!esPositivo(e.espesor) || e.espesor >= Math.min(e.alto, e.ancho) / 2) return { error: 'El espesor del tubo debe ser mayor que 0 y menor que la mitad de su lado menor.' };
                if (e.ladoEnPlano !== 'alto' && e.ladoEnPlano !== 'ancho') return { error: 'Indica qué lado del tubo queda en el plano del círculo (alto o ancho).' };
                const radial = e.ladoEnPlano === 'alto' ? e.alto : e.ancho;
                return { radial, texto: `Tubo rectangular ${e.alto}x${e.ancho}x${e.espesor} mm (curvado por el lado de ${radial} mm)` };
            }
            case 'chapa_rolada':
                if (!esPositivo(e.espesor)) return { error: 'El espesor de la chapa debe ser mayor que 0.' };
                if (!esPositivo(e.anchoChapa)) return { error: 'El ancho de la chapa (altura de la pieza) debe ser mayor que 0.' };
                return { radial: e.espesor, texto: `Chapa rolada ${e.espesor} mm, ancho ${e.anchoChapa} mm` };
            default:
                return { error: 'Elige un tipo de material válido.' };
        }
    }

    // Cuerda, flecha y arco de una cara de radio r para un ángulo (radianes).
    function medidasCara(radio, thetaRad) {
        return {
            radio: redondear(radio),
            cuerda: redondear(2 * radio * Math.sin(thetaRad / 2)),
            flecha: redondear(radio * (1 - Math.cos(thetaRad / 2))),
            arco: redondear(radio * thetaRad)
        };
    }

    // Caja que ocupa un sector de corona de ángulo "angulo" (grados), simétrico
    // respecto al eje vertical. Los extremos están en las esquinas o en los
    // puntos de los arcos a 0°, 90°, 180° y 270°.
    function cajaSectorCorona(radioInterior, radioExterior, angulo) {
        const mitad = angulo / 2;
        const puntos = [];
        const anadir = (r, grados) => {
            const a = grados * Math.PI / 180;
            puntos.push([r * Math.sin(a), r * Math.cos(a)]);
        };
        for (const r of [radioInterior, radioExterior]) {
            anadir(r, -mitad);
            anadir(r, mitad);
            for (const g of [0, 90, -90, 180, -180]) if (Math.abs(g) <= mitad + 1e-9) anadir(r, g);
        }
        const xs = puntos.map(p => p[0]);
        const ys = puntos.map(p => p[1]);
        return {
            ancho: redondear(Math.max(...xs) - Math.min(...xs)),
            alto: redondear(Math.max(...ys) - Math.min(...ys))
        };
    }

    // Cálculo completo de una pieza curvada. Devuelve el resultado o { error }.
    //
    // Entrada (mm y grados):
    //   tipo: clave de TIPOS_CURVADO
    //   anguloTotal (0 < a <= 360), piezas (entero >= 1)
    //   Curvadora (tubos y chapa rolada): diametro, cara ('interior' | 'eje' |
    //     'exterior'), margen (>= 0, tramo recto por extremo) y la sección:
    //     tubo_redondo: diametroTubo, espesor · tubo_cuadrado: lado, espesor ·
    //     tubo_rectangular: alto, ancho, espesor, ladoEnPlano ('alto' | 'ancho') ·
    //     chapa_rolada: espesor (radial), anchoChapa (altura de la pieza)
    //   Láser: diametroInterior, diametroExterior, espesor (informativo)
    function calcularCurvado(e) {
        const tipo = TIPOS_CURVADO[e.tipo];
        if (!tipo) return { error: 'Elige un tipo de material válido.' };
        if (!(typeof e.anguloTotal === 'number' && e.anguloTotal > 0 && e.anguloTotal <= 360)) {
            return { error: 'El ángulo total debe ser mayor que 0° y como máximo 360°.' };
        }
        if (!(Number.isInteger(e.piezas) && e.piezas > 0)) return { error: 'La cantidad de piezas debe ser un número entero mayor que 0.' };

        let radios, radial, texto, cara, margen;
        if (tipo.lineal) {
            const s = seccion(e);
            if (s.error) return { error: s.error };
            ({ radial, texto } = s);
            if (!esPositivo(e.diametro)) return { error: 'El diámetro debe ser mayor que 0.' };
            if (!CARAS.includes(e.cara)) return { error: 'Indica si el diámetro es interior, del eje o exterior.' };
            if (!(typeof e.margen === 'number' && Number.isFinite(e.margen) && e.margen >= 0)) {
                return { error: 'El margen recto debe ser un número igual o mayor que 0.' };
            }
            const r = e.diametro / 2;
            const interior = e.cara === 'interior' ? r : e.cara === 'eje' ? r - radial / 2 : r - radial;
            if (!(interior > 0)) return { error: 'El diámetro es demasiado pequeño para esta sección: el radio interior quedaría en 0 o negativo.' };
            radios = { interior, eje: interior + radial / 2, exterior: interior + radial };
            cara = e.cara;
            margen = e.margen;
        } else {
            if (!esPositivo(e.diametroInterior) || !esPositivo(e.diametroExterior)) {
                return { error: 'El diámetro interior y el exterior deben ser mayores que 0.' };
            }
            if (e.diametroExterior <= e.diametroInterior) return { error: 'El diámetro exterior debe ser mayor que el interior.' };
            const interior = e.diametroInterior / 2;
            const exterior = e.diametroExterior / 2;
            radial = exterior - interior;
            radios = { interior, eje: (interior + exterior) / 2, exterior };
            texto = `Chapa a láser${esPositivo(e.espesor) ? ` ${e.espesor} mm` : ''}, Ø${e.diametroInterior} / Ø${e.diametroExterior} mm`;
            cara = 'exterior';
            margen = 0;
        }

        const theta = e.anguloTotal / e.piezas;
        const thetaRad = theta * Math.PI / 180;
        const caras = {};
        for (const c of CARAS) caras[c] = medidasCara(radios[c], thetaRad);
        const desarrollo = caras.eje.arco;
        const anilloCompleto = e.piezas === 1 && e.anguloTotal === 360;

        const avisos = [];
        if (anilloCompleto) avisos.push('Una sola pieza de 360°: es un anillo cerrado y no tiene cuerda. Se verifica con el diámetro.');

        return {
            tipo: e.tipo,
            etiqueta: tipo.etiqueta,
            lineal: tipo.lineal,
            seccion: texto,
            radial: redondear(radial),
            anchoChapa: e.tipo === 'chapa_rolada' ? e.anchoChapa : null,
            anguloTotal: e.anguloTotal,
            piezas: e.piezas,
            theta: redondear(theta),
            cerrado: e.anguloTotal === 360,
            anilloCompleto,
            radios: { interior: redondear(radios.interior), eje: redondear(radios.eje), exterior: redondear(radios.exterior) },
            caras,
            cara,
            margen,
            desarrollo,
            largoCorte: tipo.lineal ? redondearArriba(desarrollo + 2 * margen) : null,
            caja: tipo.lineal ? null : cajaSectorCorona(radios.interior, radios.exterior, theta),
            avisos
        };
    }

    // Largo de una sola pieza curvada en continuo y cortada después en N:
    // N desarrollos, un kerf entre piezas y el margen solo en los dos extremos.
    function largoContinuo(resultado, kerf) {
        const n = resultado.piezas;
        return redondearArriba(n * resultado.desarrollo + (n - 1) * kerf + 2 * resultado.margen);
    }

    function margenPerdido(resultado) {
        return {
            separadas: redondear(2 * resultado.piezas * resultado.margen),
            continua: redondear(2 * resultado.margen)
        };
    }

    // Plan de cortes en barras (tubos). Reutiliza el reparto de Barras y perfiles.
    // Devuelve { barras, piezaNoCabe, barrasExtraKerf, sobranteTotal, continua, margenPerdido }.
    // Si la pieza no cabe en la barra no se reparte (nunca se corta más corta).
    function planBarrasCurvado(resultado, { longitudBarra, kerf }) {
        if (!resultado.lineal || TIPOS_CURVADO[resultado.tipo].chapa) {
            throw new Error('El plan de barras es solo para tubos: la chapa a láser y la rolada van en chapa.');
        }
        const pedido = [{ medida: resultado.largoCorte, cantidad: resultado.piezas }];
        const piezaNoCabe = resultado.largoCorte > longitudBarra;
        const barras = piezaNoCabe ? [] : lineal.distribuirBarras(pedido, longitudBarra, kerf);
        const sobranteTotal = redondear(barras.reduce((t, b) => t + longitudBarra - lineal.longitudOcupada(b, kerf), 0));
        const largo = largoContinuo(resultado, kerf);
        return {
            barras,
            piezaNoCabe,
            barrasExtraKerf: piezaNoCabe ? 0 : lineal.barrasExtraPorKerf(pedido, longitudBarra, kerf, barras),
            sobranteTotal,
            continua: { largo, cabe: largo <= longitudBarra, sobrante: redondear(longitudBarra - largo) },
            margenPerdido: margenPerdido(resultado)
        };
    }

    // Plan de cortes en chapa (chapa rolada): N rectángulos de largo de corte x
    // ancho, con el empaquetado en guillotina de Placas y tableros.
    // Devuelve { chapas, piezaInvalida, chapasExtraPorKerf, pedido, continua, margenPerdido }.
    function planChapasCurvado(resultado, { kerf, permiteRotar, chW, chH }) {
        if (resultado.tipo !== 'chapa_rolada') throw new Error('El plan de chapas es solo para la chapa rolada.');
        const pedido = [{ w: resultado.largoCorte, h: resultado.anchoChapa, c: resultado.piezas, n: 'Pieza curvada', id: 1 }];
        const plan = placas.calcularPlan2D(pedido, { kerf, permiteRotar, chW, chH });
        const largo = largoContinuo(resultado, kerf);
        const cabe = !placas.buscarPiezaInvalida([{ w: largo, h: resultado.anchoChapa }], permiteRotar, chW, chH);
        return {
            ...plan,
            piezaInvalida: plan.piezaInvalida || null,
            pedido,
            continua: { largo, cabe },
            margenPerdido: margenPerdido(resultado)
        };
    }

    return {
        TIPOS_CURVADO, CARAS, calcularCurvado, cajaSectorCorona, planBarrasCurvado, planChapasCurvado,
        largoContinuo, redondearArriba, formatoMm
    };
});
