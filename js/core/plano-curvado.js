// Plano acotado del módulo de curvado: el aro completo y la pieza aparte.
//
// El dibujo se describe una sola vez como una lista de primitivas en mm del
// modelo (centro del círculo en el origen, eje Y hacia arriba): arcos,
// círculos, líneas, cotas y textos. Dos dibujantes las convierten: uno a SVG
// para la pantalla y otro a jsPDF para el reporte. Así lo que se ve y lo que se
// imprime es siempre lo mismo.
//
// No usa el DOM. Se carga como script clásico en el navegador
// (window.IndCutCore, después de bending.js) y con require() en Node (pruebas).
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory(require('./bending.js'));
    } else {
        const core = root.IndCutCore || {};
        root.IndCutCore = Object.assign(core, factory(core));
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (curvado) {
    'use strict';

    const RAD = Math.PI / 180;
    const f = valor => curvado.formatoMm(valor);
    const polar = (r, grados) => ({ x: r * Math.cos(grados * RAD), y: r * Math.sin(grados * RAD) });
    const NOMBRE_CARA = { interior: 'int', eje: 'eje', exterior: 'ext' };

    // --- Primitivas -------------------------------------------------------

    const arco = (r, desde, hasta, estilo = 'pieza') => ({ t: 'arco', cx: 0, cy: 0, r, desde, hasta, estilo });
    const circulo = (r, estilo = 'pieza') => ({ t: 'circulo', cx: 0, cy: 0, r, estilo });
    const linea = (p1, p2, estilo = 'pieza') => ({ t: 'linea', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, estilo });
    // Cota entre p1 y p2. La línea de cota se desplaza "d" (mm del modelo) hacia
    // la normal izquierda de p1 -> p2; con d = 0 se dibuja sobre los puntos.
    const cota = (p1, p2, d, texto) => ({ t: 'cota', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, d, texto });
    const texto = (p, contenido, estilo = 'nota') => ({ t: 'texto', x: p.x, y: p.y, texto: contenido, estilo });

    // Puntos extremos de un arco: sus extremos y los puntos a 0°, 90°, 180° y 270° que contiene.
    function puntosArco(cx, cy, r, desde, hasta) {
        const puntos = [polar(r, desde), polar(r, hasta)];
        for (let g = Math.ceil(desde / 90) * 90; g <= hasta; g += 90) puntos.push(polar(r, g));
        return puntos.map(p => ({ x: p.x + cx, y: p.y + cy }));
    }

    function puntosCota(c) {
        const largo = Math.hypot(c.x2 - c.x1, c.y2 - c.y1) || 1;
        const nx = -(c.y2 - c.y1) / largo;
        const ny = (c.x2 - c.x1) / largo;
        return [
            { x: c.x1, y: c.y1 }, { x: c.x2, y: c.y2 },
            { x: c.x1 + nx * c.d, y: c.y1 + ny * c.d }, { x: c.x2 + nx * c.d, y: c.y2 + ny * c.d }
        ];
    }

    // Caja de las primitivas en mm del modelo: { minX, maxX, minY, maxY }.
    function cajaPrimitivas(elementos) {
        const puntos = [];
        for (const e of elementos) {
            if (e.t === 'arco') puntos.push(...puntosArco(e.cx, e.cy, e.r, e.desde, e.hasta));
            else if (e.t === 'circulo') puntos.push({ x: e.cx - e.r, y: e.cy - e.r }, { x: e.cx + e.r, y: e.cy + e.r });
            else if (e.t === 'linea') puntos.push({ x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 });
            else if (e.t === 'cota') puntos.push(...puntosCota(e));
            else if (e.t === 'texto') puntos.push({ x: e.x, y: e.y });
        }
        const xs = puntos.map(p => p.x);
        const ys = puntos.map(p => p.y);
        return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
    }

    // Recuadro 1: el aro completo (o el arco total), con sus divisiones
    // numeradas, los ejes y las cotas del diámetro interior y exterior.
    function primitivasAro(res) {
        const ri = res.radios.interior;
        const re = res.radios.exterior;
        const n = res.piezas;
        const inicio = res.cerrado ? 90 : 90 - res.anguloTotal / 2;
        const elementos = [];

        // Ejes de centro. En un arco parcial no se prolongan por la zona sin pieza.
        const ejeLargo = re * 1.1;
        const ejeAbajo = res.cerrado || res.anguloTotal > 180 ? ejeLargo : re * 0.1;
        elementos.push(linea({ x: -ejeLargo, y: 0 }, { x: ejeLargo, y: 0 }, 'eje'));
        elementos.push(linea({ x: 0, y: -ejeAbajo }, { x: 0, y: ejeLargo }, 'eje'));

        if (res.cerrado) {
            elementos.push(circulo(re), circulo(ri));
        } else {
            const fin = inicio + res.anguloTotal;
            elementos.push(arco(re, inicio, fin), arco(ri, inicio, fin));
            elementos.push(linea(polar(ri, inicio), polar(re, inicio)), linea(polar(ri, fin), polar(re, fin)));
        }
        // Juntas entre piezas (en un aro cerrado, también la de la pieza 1 con la última).
        for (let k = res.cerrado ? 0 : 1; k < n; k++) {
            const g = inicio + k * res.theta;
            elementos.push(linea(polar(ri, g), polar(re, g)));
        }
        // Numeración en sentido horario, desde arriba (aro) o desde la izquierda (arco).
        if (n <= 24) {
            const fin = inicio + res.anguloTotal;
            for (let i = 0; i < n; i++) {
                elementos.push(texto(polar(re * 1.07, fin - (i + 0.5) * res.theta), String(i + 1), 'numero'));
            }
        }
        if (res.cerrado) {
            elementos.push(cota({ x: -re, y: 0 }, { x: re, y: 0 }, re * 1.22, `Ø ext ${f(2 * re)}`));
            elementos.push(cota(polar(ri, 225), polar(ri, 45), 0, `Ø int ${f(2 * ri)}`));
        } else {
            // Arco parcial: un diámetro cruzaría la zona sin pieza; se acotan los radios
            // desde el centro, dentro del arco.
            const centro = { x: 0, y: 0 };
            elementos.push(cota(centro, polar(re, 90 - res.anguloTotal / 3), 0, `R ext ${f(re)}`));
            elementos.push(cota(centro, polar(ri, 90 + res.anguloTotal / 3), 0, `R int ${f(ri)}`));
        }
        return elementos;
    }

    // Recuadro 2: una pieza, con la cuerda, la flecha, los tramos rectos del
    // margen (tubos y chapa rolada) o el rectángulo que ocupa (láser).
    function primitivasPieza(res) {
        if (res.anilloCompleto) return primitivasAro(res);
        const ri = res.radios.interior;
        const re = res.radios.exterior;
        const a0 = 90 - res.theta / 2;
        const a1 = 90 + res.theta / 2;
        const elementos = [
            arco(re, a0, a1), arco(ri, a0, a1),
            linea(polar(ri, a0), polar(re, a0)), linea(polar(ri, a1), polar(re, a1))
        ];
        if (res.lineal) elementos.push(arco(res.radios.eje, a0, a1, 'eje'));

        let caja = cajaPrimitivas(elementos);
        const separacion = Math.max(caja.maxX - caja.minX, caja.maxY - caja.minY) * 0.12;

        // Tramos rectos: siguen la tangente en cada extremo de la pieza.
        if (res.lineal && res.margen > 0) {
            const m = res.margen;
            const extremos = [
                { g: a1, t: { x: -Math.sin(a1 * RAD), y: Math.cos(a1 * RAD) }, lado: -1 },
                { g: a0, t: { x: Math.sin(a0 * RAD), y: -Math.cos(a0 * RAD) }, lado: 1 }
            ];
            for (const { g, t, lado } of extremos) {
                const pi = polar(ri, g);
                const pe = polar(re, g);
                const fi = { x: pi.x + t.x * m, y: pi.y + t.y * m };
                const fe = { x: pe.x + t.x * m, y: pe.y + t.y * m };
                elementos.push(linea(pi, fi, 'margen'), linea(pe, fe, 'margen'), linea(fi, fe, 'margen'));
                elementos.push(cota(pe, fe, lado * separacion * 0.6, `recta ${f(m)}`));
            }
            caja = cajaPrimitivas(elementos);
        }

        const caraRef = res.cara;
        const rRef = res.radios[caraRef];
        const medidasRef = res.caras[caraRef];
        const izquierda = r => polar(r, a1);
        const derecha = r => polar(r, a0);

        // Cuerda de la cara de referencia, debajo de todo.
        const pCuerda = izquierda(res.lineal ? rRef : ri);
        const yAbajo = caja.minY - separacion;
        const caraAbajo = res.lineal ? caraRef : 'interior';
        elementos.push(cota(pCuerda, derecha(res.lineal ? rRef : ri), yAbajo - pCuerda.y,
            `Cuerda ${NOMBRE_CARA[caraAbajo]} ${f(res.caras[caraAbajo].cuerda)}`));
        if (!res.lineal) {
            // Láser: la cuerda exterior arriba y el alto del rectángulo que ocupa a la derecha.
            const pExt = izquierda(re);
            elementos.push(cota(pExt, derecha(re), caja.maxY + separacion - pExt.y, `Cuerda ext ${f(res.caras.exterior.cuerda)}`));
            elementos.push(cota({ x: caja.maxX, y: caja.minY }, { x: caja.maxX, y: caja.maxY }, -separacion, f(res.caja.alto)));
        }
        // Flecha de la cara de referencia, sobre el eje de simetría.
        elementos.push(cota({ x: 0, y: rRef * Math.cos(res.theta / 2 * RAD) }, { x: 0, y: rRef }, 0, `Flecha ${f(medidasRef.flecha)}`));

        if (res.lineal) {
            elementos.push(texto({ x: 0, y: yAbajo - separacion * 0.9 },
                `Desarrollo (eje) ${f(res.desarrollo)} · Largo de corte ${f(res.largoCorte)}`));
        }
        return elementos;
    }

    // --- Conversión a coordenadas de salida -------------------------------

    // Ajusta la caja del modelo al área de salida (unidades de salida, eje Y
    // hacia abajo), centrada y con un relleno para los textos.
    function crearVista(caja, area, relleno) {
        const ancho = Math.max(caja.maxX - caja.minX, 1e-9);
        const alto = Math.max(caja.maxY - caja.minY, 1e-9);
        const escala = Math.min((area.ancho - 2 * relleno) / ancho, (area.alto - 2 * relleno) / alto);
        const izquierda = area.x + (area.ancho - ancho * escala) / 2;
        const arriba = area.y + (area.alto - alto * escala) / 2;
        return {
            escala,
            punto: (x, y) => ({ x: izquierda + (x - caja.minX) * escala, y: arriba + (caja.maxY - y) * escala })
        };
    }

    // Arco en curvas Bézier cúbicas (tramos de 90° como máximo), ya en
    // coordenadas de salida. Devuelve { inicio, tramos: [{ c1, c2, p }] }.
    function arcoEnBezier(e, vista) {
        const pasos = Math.max(1, Math.ceil((e.hasta - e.desde) / 90 - 1e-9));
        const delta = (e.hasta - e.desde) / pasos;
        const k = 4 / 3 * Math.tan(delta * RAD / 4);
        const tramos = [];
        for (let i = 0; i < pasos; i++) {
            const a = (e.desde + i * delta) * RAD;
            const b = (e.desde + (i + 1) * delta) * RAD;
            const p0 = { x: e.cx + e.r * Math.cos(a), y: e.cy + e.r * Math.sin(a) };
            const p3 = { x: e.cx + e.r * Math.cos(b), y: e.cy + e.r * Math.sin(b) };
            const c1 = { x: p0.x - k * e.r * Math.sin(a), y: p0.y + k * e.r * Math.cos(a) };
            const c2 = { x: p3.x + k * e.r * Math.sin(b), y: p3.y - k * e.r * Math.cos(b) };
            tramos.push({ c1: vista.punto(c1.x, c1.y), c2: vista.punto(c2.x, c2.y), p: vista.punto(p3.x, p3.y) });
        }
        const a = e.desde * RAD;
        return { inicio: vista.punto(e.cx + e.r * Math.cos(a), e.cy + e.r * Math.sin(a)), tramos };
    }

    // Geometría de una cota en coordenadas de salida: líneas, puntas de flecha
    // y posición del texto (siempre legible: de izquierda a derecha o hacia arriba).
    function resolverCota(c, vista, medidas) {
        const s = vista.escala;
        const largo = Math.hypot(c.x2 - c.x1, c.y2 - c.y1) || 1;
        const n = { x: -(c.y2 - c.y1) / largo, y: (c.x2 - c.x1) / largo };
        const desplazar = (x, y, d) => vista.punto(x + n.x * d, y + n.y * d);
        const a = desplazar(c.x1, c.y1, c.d);
        const b = desplazar(c.x2, c.y2, c.d);
        const lineas = [{ x1: a.x, y1: a.y, x2: b.x, y2: b.y }];
        if (c.d !== 0) {
            const signo = Math.sign(c.d);
            const hueco = signo * medidas.hueco / s;
            const exceso = signo * medidas.exceso / s;
            for (const [x, y] of [[c.x1, c.y1], [c.x2, c.y2]]) {
                const p1 = desplazar(x, y, hueco);
                const p2 = desplazar(x, y, c.d + exceso);
                lineas.push({ x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
            }
        }
        const lx = b.x - a.x;
        const ly = b.y - a.y;
        const l = Math.hypot(lx, ly) || 1;
        let u = { x: lx / l, y: ly / l };
        const flechas = [
            { punta: a, dir: { x: -u.x, y: -u.y } },
            { punta: b, dir: { x: u.x, y: u.y } }
        ];
        if (u.x < -1e-9 || (Math.abs(u.x) <= 1e-9 && u.y > 0)) u = { x: -u.x, y: -u.y };
        // v: hacia "arriba" del texto.
        const v = { x: u.y, y: -u.x };
        const centro = {
            x: (a.x + b.x) / 2 + v.x * (medidas.separacionTexto + medidas.altoTexto / 2),
            y: (a.y + b.y) / 2 + v.y * (medidas.separacionTexto + medidas.altoTexto / 2)
        };
        return { lineas, flechas, texto: { centro, u, v, angulo: Math.atan2(u.y, u.x) / RAD, contenido: c.texto } };
    }

    function triangulo(flecha, largo) {
        const { punta, dir } = flecha;
        const base = { x: punta.x - dir.x * largo, y: punta.y - dir.y * largo };
        const perp = { x: -dir.y * largo * 0.32, y: dir.x * largo * 0.32 };
        return [punta, { x: base.x + perp.x, y: base.y + perp.y }, { x: base.x - perp.x, y: base.y - perp.y }];
    }

    // --- SVG (pantalla) ---------------------------------------------------

    const MEDIDAS_SVG = { ancho: 1000, relleno: 70, altoTexto: 22, flecha: 16, hueco: 6, exceso: 10, separacionTexto: 6 };

    const n2 = v => (Math.round(v * 100) / 100).toString();
    const escapar = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    // Devuelve el SVG del plano como texto. Los estilos (colores, grosores) los
    // da la hoja de estilos con las clases pc-*; así se adaptan al tema.
    function svgPlanoCurvado(elementos, { titulo = 'Plano de curvado' } = {}) {
        const m = MEDIDAS_SVG;
        const caja = cajaPrimitivas(elementos);
        const anchoModelo = Math.max(caja.maxX - caja.minX, 1e-9);
        const altoModelo = Math.max(caja.maxY - caja.minY, 1e-9);
        const escala = (m.ancho - 2 * m.relleno) / anchoModelo;
        // Piezas muy altas: se limita el alto para que el plano no se salga de la pantalla.
        const alto = Math.min(altoModelo * escala + 2 * m.relleno, m.ancho * 1.1);
        const vista = crearVista(caja, { x: 0, y: 0, ancho: m.ancho, alto }, m.relleno);
        const partes = [];
        for (const e of elementos) {
            if (e.t === 'arco') {
                const { inicio, tramos } = arcoEnBezier(e, vista);
                const d = `M${n2(inicio.x)} ${n2(inicio.y)}` + tramos.map(t => ` C${n2(t.c1.x)} ${n2(t.c1.y)} ${n2(t.c2.x)} ${n2(t.c2.y)} ${n2(t.p.x)} ${n2(t.p.y)}`).join('');
                partes.push(`<path class="pc-${e.estilo}" d="${d}"/>`);
            } else if (e.t === 'circulo') {
                const c = vista.punto(e.cx, e.cy);
                partes.push(`<circle class="pc-${e.estilo}" cx="${n2(c.x)}" cy="${n2(c.y)}" r="${n2(e.r * vista.escala)}"/>`);
            } else if (e.t === 'linea') {
                const p1 = vista.punto(e.x1, e.y1);
                const p2 = vista.punto(e.x2, e.y2);
                partes.push(`<line class="pc-${e.estilo}" x1="${n2(p1.x)}" y1="${n2(p1.y)}" x2="${n2(p2.x)}" y2="${n2(p2.y)}"/>`);
            } else if (e.t === 'cota') {
                const r = resolverCota(e, vista, m);
                for (const l of r.lineas) partes.push(`<line class="pc-cota" x1="${n2(l.x1)}" y1="${n2(l.y1)}" x2="${n2(l.x2)}" y2="${n2(l.y2)}"/>`);
                for (const fl of r.flechas) {
                    partes.push(`<polygon class="pc-flecha" points="${triangulo(fl, m.flecha).map(p => `${n2(p.x)},${n2(p.y)}`).join(' ')}"/>`);
                }
                const t = r.texto;
                partes.push(`<text class="pc-cota-texto" x="${n2(t.centro.x)}" y="${n2(t.centro.y)}" font-size="${m.altoTexto}" text-anchor="middle" dominant-baseline="central" transform="rotate(${n2(t.angulo)} ${n2(t.centro.x)} ${n2(t.centro.y)})">${escapar(t.contenido)}</text>`);
            } else if (e.t === 'texto') {
                const p = vista.punto(e.x, e.y);
                partes.push(`<text class="pc-${e.estilo}" x="${n2(p.x)}" y="${n2(p.y)}" font-size="${m.altoTexto}" text-anchor="middle" dominant-baseline="central">${escapar(e.texto)}</text>`);
            }
        }
        return `<svg class="plano-curvado" viewBox="0 0 ${m.ancho} ${n2(alto)}" role="img" aria-label="${escapar(titulo)}" xmlns="http://www.w3.org/2000/svg">${partes.join('')}</svg>`;
    }

    // --- PDF (jsPDF, mm) --------------------------------------------------

    const MM_POR_PUNTO = 25.4 / 72;
    const ESTILO_PDF = {
        relleno: 8,
        tamTexto: 7,
        flecha: 1.8,
        hueco: 0.8,
        exceso: 1.5,
        separacionTexto: 0.7,
        trazos: {
            pieza: { color: [17, 24, 39], grosor: 0.35 },
            eje: { color: [148, 163, 184], grosor: 0.15, guiones: [3, 1, 0.6, 1] },
            margen: { color: [217, 119, 6], grosor: 0.35 },
            cota: { color: [37, 99, 235], grosor: 0.15 }
        },
        colorTexto: { numero: [55, 65, 81], nota: [55, 65, 81], cota: [30, 64, 175] }
    };

    function aplicarTrazo(doc, trazo) {
        doc.setDrawColor(...trazo.color);
        doc.setLineWidth(trazo.grosor);
        doc.setLineDashPattern(trazo.guiones || [], 0);
    }

    // Dibuja las primitivas dentro del área { x, y, ancho, alto } (mm),
    // conservando la proporción y centradas. Devuelve la escala usada.
    function dibujarPlanoCurvado(doc, elementos, area, estilo = ESTILO_PDF) {
        const altoTexto = estilo.tamTexto * MM_POR_PUNTO * 0.72;
        const medidas = { hueco: estilo.hueco, exceso: estilo.exceso, separacionTexto: estilo.separacionTexto, altoTexto };
        const vista = crearVista(cajaPrimitivas(elementos), area, estilo.relleno);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(estilo.tamTexto);

        for (const e of elementos) {
            if (e.t === 'arco') {
                aplicarTrazo(doc, estilo.trazos[e.estilo]);
                const { inicio, tramos } = arcoEnBezier(e, vista);
                let actual = inicio;
                const relativos = tramos.map(t => {
                    const tramo = [t.c1.x - actual.x, t.c1.y - actual.y, t.c2.x - actual.x, t.c2.y - actual.y, t.p.x - actual.x, t.p.y - actual.y];
                    actual = t.p;
                    return tramo;
                });
                doc.lines(relativos, inicio.x, inicio.y, [1, 1], 'S', false);
            } else if (e.t === 'circulo') {
                aplicarTrazo(doc, estilo.trazos[e.estilo]);
                const c = vista.punto(e.cx, e.cy);
                doc.circle(c.x, c.y, e.r * vista.escala, 'S');
            } else if (e.t === 'linea') {
                aplicarTrazo(doc, estilo.trazos[e.estilo]);
                const p1 = vista.punto(e.x1, e.y1);
                const p2 = vista.punto(e.x2, e.y2);
                doc.line(p1.x, p1.y, p2.x, p2.y);
            } else if (e.t === 'cota') {
                const trazo = estilo.trazos.cota;
                aplicarTrazo(doc, trazo);
                const r = resolverCota(e, vista, medidas);
                for (const l of r.lineas) doc.line(l.x1, l.y1, l.x2, l.y2);
                doc.setFillColor(...trazo.color);
                for (const fl of r.flechas) {
                    const [p1, p2, p3] = triangulo(fl, estilo.flecha);
                    doc.triangle(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y, 'F');
                }
                const t = r.texto;
                const anchoTexto = doc.getTextWidth(t.contenido);
                // Punto de inicio de la línea base: centro menos medio texto y medio alto.
                const x = t.centro.x - t.u.x * anchoTexto / 2 - t.v.x * altoTexto / 2;
                const y = t.centro.y - t.u.y * anchoTexto / 2 - t.v.y * altoTexto / 2;
                doc.setTextColor(...estilo.colorTexto.cota);
                doc.text(t.contenido, x, y, { angle: -t.angulo });
            } else if (e.t === 'texto') {
                const p = vista.punto(e.x, e.y);
                const anchoTexto = doc.getTextWidth(e.texto);
                doc.setTextColor(...(estilo.colorTexto[e.estilo] || estilo.colorTexto.nota));
                doc.text(e.texto, p.x - anchoTexto / 2, p.y + altoTexto / 2);
            }
        }
        doc.setLineDashPattern([], 0);
        return vista.escala;
    }

    return {
        primitivasAro, primitivasPieza, cajaPrimitivas, crearVista, arcoEnBezier, resolverCota,
        svgPlanoCurvado, dibujarPlanoCurvado, ESTILO_PDF
    };
});
