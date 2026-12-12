// Página de curvado: lee el formulario, calcula en vivo y dibuja el plano,
// el plan de cortes y las salidas (PDF y, para el láser, DXF).
const { leerNumero, escaparHtml, formatoMm } = IndCutCore;

const CLAVE_ESTADO = 'wf_curvado';
const TIPOS_CHAPA = {
    '3000x1500': { ancho: 3000, alto: 1500, etiqueta: '3000 x 1500 mm' },
    '2000x1000': { ancho: 2000, alto: 1000, etiqueta: '2000 x 1000 mm' }
};
const NOMBRE_CARA = { interior: 'Interior', eje: 'Eje', exterior: 'Exterior' };

// Valores con los que arranca la página: el ejemplo del tubo cuadrado.
const ESTADO_INICIAL = {
    tipo: 'tubo_cuadrado',
    diametroTubo: '50', lado: '50', alto: '80', ancho: '40', ladoEnPlano: 'alto', espesor: '3', anchoChapa: '500',
    diametroInterior: '1000', diametroExterior: '1200',
    diametro: '2000', cara: 'interior', anguloTotal: '360', piezas: '4', margen: '150',
    longitudBarra: '6000', kerf: '0', tipoChapa: '3000x1500', permiteRotar: true, referencia: ''
};
const CAMPOS_TEXTO = ['diametroTubo', 'lado', 'alto', 'ancho', 'espesor', 'anchoChapa', 'diametroInterior', 'diametroExterior',
    'diametro', 'anguloTotal', 'piezas', 'margen', 'longitudBarra', 'kerf', 'referencia'];
const CAMPOS_OPCION = { ladoEnPlano: ['alto', 'ancho'], cara: ['interior', 'eje', 'exterior'], tipoChapa: Object.keys(TIPOS_CHAPA) };

let estado = cargarEstado();
// Último cálculo válido, para las exportaciones.
let actual = null;
let temporizador = null;

function cargarEstado() {
    const guardado = IndCutCore.leerJSON(localStorage, CLAVE_ESTADO, {});
    const limpio = { ...ESTADO_INICIAL };
    if (!guardado || typeof guardado !== 'object') return limpio;
    if (IndCutCore.TIPOS_CURVADO[guardado.tipo]) limpio.tipo = guardado.tipo;
    for (const c of CAMPOS_TEXTO) if (typeof guardado[c] === 'string') limpio[c] = guardado[c].slice(0, 80);
    for (const [c, permitidos] of Object.entries(CAMPOS_OPCION)) if (permitidos.includes(guardado[c])) limpio[c] = guardado[c];
    if (typeof guardado.permiteRotar === 'boolean') limpio.permiteRotar = guardado.permiteRotar;
    return limpio;
}

function guardarEstado() {
    localStorage.setItem(CLAVE_ESTADO, JSON.stringify(estado));
}

// --- Formulario ---------------------------------------------------------

function volcarEstado() {
    for (const c of [...CAMPOS_TEXTO, ...Object.keys(CAMPOS_OPCION)]) document.getElementById(c).value = estado[c];
    document.getElementById('permiteRotar').checked = estado.permiteRotar;
    marcarTipo();
}

function marcarTipo() {
    document.querySelectorAll('.boton-tipo').forEach(b => b.setAttribute('aria-checked', String(b.dataset.tipo === estado.tipo)));
    document.querySelectorAll('[data-tipos]').forEach(el => {
        el.dataset.oculto = String(!el.dataset.tipos.split(' ').includes(estado.tipo));
    });
    document.getElementById('etiquetaEspesor').textContent = estado.tipo === 'chapa_laser' ? 'Espesor (informativo, mm)' : 'Espesor (mm)';
}

function leerFormulario() {
    for (const c of [...CAMPOS_TEXTO, ...Object.keys(CAMPOS_OPCION)]) estado[c] = document.getElementById(c).value;
    estado.permiteRotar = document.getElementById('permiteRotar').checked;
}

function entradaCalculo() {
    const n = c => leerNumero(estado[c]);
    return {
        tipo: estado.tipo,
        diametroTubo: n('diametroTubo'), lado: n('lado'), alto: n('alto'), ancho: n('ancho'), ladoEnPlano: estado.ladoEnPlano,
        espesor: n('espesor'), anchoChapa: n('anchoChapa'),
        diametroInterior: n('diametroInterior'), diametroExterior: n('diametroExterior'),
        diametro: n('diametro'), cara: estado.cara, anguloTotal: n('anguloTotal'), piezas: n('piezas'), margen: n('margen')
    };
}

function programarCalculo() {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { leerFormulario(); guardarEstado(); calcular(); }, 120);
}

// --- Cálculo ------------------------------------------------------------

function calcular() {
    const res = IndCutCore.calcularCurvado(entradaCalculo());
    if (res.error) {
        actual = null;
        mostrarMensajes([{ tipo: 'error', texto: res.error }]);
        document.getElementById('resultados').classList.add('hidden');
        return;
    }
    const corte = calcularPlanCortes(res);
    actual = { res, corte, referencia: estado.referencia.trim() };
    const mensajes = res.avisos.map(texto => ({ tipo: 'aviso', texto }));
    if (corte.error) mensajes.push({ tipo: 'error', texto: corte.error });
    mensajes.push(...corte.avisos.map(texto => ({ tipo: 'aviso', texto })));
    mostrarMensajes(mensajes);
    renderResultados(res, corte);
}

// Plan de cortes del material: barras para tubos, chapas para la chapa rolada.
function calcularPlanCortes(res) {
    if (res.tipo === 'chapa_laser') return { tipo: 'ninguno', avisos: [] };
    const kerf = leerNumero(estado.kerf);
    if (!(Number.isFinite(kerf) && kerf >= 0)) return { tipo: 'ninguno', error: 'El kerf debe ser un número igual o mayor que 0 (admite decimales, por ejemplo 2,5).', avisos: [] };

    if (res.tipo === 'chapa_rolada') {
        const chapa = TIPOS_CHAPA[estado.tipoChapa];
        const plan = IndCutCore.planChapasCurvado(res, { kerf, permiteRotar: estado.permiteRotar, chW: chapa.ancho, chH: chapa.alto });
        const avisos = [];
        if (plan.piezaInvalida) {
            avisos.push(`La pieza de ${formatoMm(res.largoCorte)} x ${formatoMm(res.anchoChapa)} mm no cabe en la chapa de ${chapa.etiqueta}${estado.permiteRotar ? '' : ' sin rotarla'}. No se corta más corta: hay que empalmar o usar una chapa mayor. Anótalo en Observaciones.`);
        } else if (plan.chapasExtraPorKerf > 0) {
            avisos.push(`El kerf de ${formatoMm(kerf)} mm obliga a usar ${plan.chapasExtraPorKerf} chapa(s) más que un corte sin kerf. Ninguna pieza se corta más corta.`);
        }
        return { tipo: 'chapas', plan, chapa, kerf, avisos };
    }

    const longitudBarra = leerNumero(estado.longitudBarra);
    if (!(Number.isFinite(longitudBarra) && longitudBarra > 0)) return { tipo: 'ninguno', error: 'El largo de la barra debe ser un número mayor que 0.', avisos: [] };
    const plan = IndCutCore.planBarrasCurvado(res, { longitudBarra, kerf });
    const avisos = [];
    if (plan.piezaNoCabe) {
        avisos.push(`La pieza de ${formatoMm(res.largoCorte)} mm no cabe en la barra de ${formatoMm(longitudBarra)} mm. No se corta más corta: hay que empalmar o usar una barra más larga. Anótalo en Observaciones.`);
    } else if (plan.barrasExtraKerf > 0) {
        avisos.push(`El kerf de ${formatoMm(kerf)} mm obliga a usar ${plan.barrasExtraKerf} barra(s) más que un corte sin kerf. Ninguna pieza se corta más corta.`);
    }
    return { tipo: 'barras', plan, longitudBarra, kerf, avisos };
}

// --- Pantalla -----------------------------------------------------------

function mostrarMensajes(mensajes) {
    document.getElementById('mensajes').innerHTML = mensajes.map(m => `
        <div class="${m.tipo === 'error' ? 'aviso-error' : 'aviso-kerf'} flex items-start gap-3 rounded-2xl p-4 text-sm font-semibold" role="${m.tipo === 'error' ? 'alert' : 'status'}">
            <i data-lucide="${m.tipo === 'error' ? 'circle-alert' : 'alert-triangle'}" class="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true"></i>
            <p>${escaparHtml(m.texto)}</p>
        </div>`).join('');
    lucide.createIcons();
}

function tarjeta(titulo, valor, detalle = '', destacada = false) {
    return `
        <div class="${destacada ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-slate-800'} p-5 rounded-[2rem]">
            <p class="text-[9px] font-bold uppercase italic ${destacada ? 'opacity-70' : 'text-slate-500'}">${titulo}</p>
            <p class="text-2xl font-black ${destacada ? '' : 'text-white'}">${valor}</p>
            ${detalle ? `<p class="text-[10px] font-bold ${destacada ? 'opacity-70' : 'text-slate-500'}">${detalle}</p>` : ''}
        </div>`;
}

function renderResultados(res, corte) {
    document.getElementById('resultados').classList.remove('hidden');
    const ref = res.caras[res.cara];
    const stats = [tarjeta('Piezas', `${res.piezas} x ${formatoMm(res.theta).replace(',0', '')}°`, `de ${formatoMm(res.anguloTotal).replace(',0', '')}° en total`)];
    if (res.lineal) {
        stats.push(tarjeta('Largo de corte', `${formatoMm(res.largoCorte)} mm`, `desarrollo ${formatoMm(res.desarrollo)} + 2 x ${formatoMm(res.margen)}`, true));
        stats.push(tarjeta(`Cuerda ${NOMBRE_CARA[res.cara].toLowerCase()}`, res.anilloCompleto ? '—' : `${formatoMm(ref.cuerda)} mm`, `flecha ${formatoMm(ref.flecha)} mm`));
        stats.push(tarjeta('Radio neutro', `${formatoMm(res.radios.eje)} mm`, res.seccion));
    } else {
        stats.push(tarjeta('Cuerda exterior', `${formatoMm(res.caras.exterior.cuerda)} mm`, `interior ${formatoMm(res.caras.interior.cuerda)} mm`, true));
        stats.push(tarjeta('Ocupa (caja)', `${formatoMm(res.caja.ancho)} x ${formatoMm(res.caja.alto)}`, 'mm por pieza'));
        stats.push(tarjeta('Ancho de la corona', `${formatoMm(res.radial)} mm`, res.seccion));
    }
    document.getElementById('stats').innerHTML = stats.join('');

    document.getElementById('svgAro').innerHTML = IndCutCore.svgPlanoCurvado(IndCutCore.primitivasAro(res), { titulo: 'Aro completo acotado' });
    document.getElementById('svgPieza').innerHTML = IndCutCore.svgPlanoCurvado(IndCutCore.primitivasPieza(res), { titulo: 'Pieza acotada' });

    document.getElementById('tablaCaras').innerHTML = IndCutCore.CARAS.map(c => {
        const m = res.caras[c];
        const esRef = res.lineal ? c === res.cara : c !== 'eje';
        return `<tr class="${esRef ? 'cara-referencia' : ''}"><td>${NOMBRE_CARA[c]}${res.lineal && c === res.cara ? ' (referencia)' : ''}</td><td>${formatoMm(m.radio)}</td><td>${formatoMm(m.cuerda)}</td><td>${formatoMm(m.flecha)}</td><td>${formatoMm(m.arco)}</td></tr>`;
    }).join('');

    document.getElementById('planCortes').innerHTML = corte.tipo === 'barras' ? htmlBarras(res, corte)
        : corte.tipo === 'chapas' ? htmlChapas(res, corte) : '';
    document.getElementById('btnDXF').classList.toggle('hidden', res.tipo !== 'chapa_laser');
    lucide.createIcons();
}

function htmlContinua(res, corte) {
    const c = corte.plan.continua;
    if (res.piezas < 2 || res.margen === 0) return '';
    const donde = corte.tipo === 'barras' ? `una barra de ${formatoMm(corte.longitudBarra)} mm` : `la chapa de ${corte.chapa.etiqueta}`;
    const texto = c.cabe
        ? `Si curvas una sola pieza continua de ${formatoMm(c.largo)} mm y la cortas después en ${res.piezas}, cabe en ${donde}${corte.tipo === 'barras' ? ` (sobran ${formatoMm(c.sobrante)} mm)` : ''} y el margen recto se pierde 2 veces en lugar de ${2 * res.piezas}: ${formatoMm(corte.plan.margenPerdido.continua)} mm frente a ${formatoMm(corte.plan.margenPerdido.separadas)} mm.`
        : `Curvar todo en una sola pieza continua (${formatoMm(c.largo)} mm) no cabe en ${donde}.`;
    return `
        <div class="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-900/10 p-4 text-sm font-semibold text-emerald-400">
            <i data-lucide="lightbulb" class="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true"></i>
            <p>${texto}</p>
        </div>`;
}

function htmlBarras(res, corte) {
    const { plan, longitudBarra, kerf } = corte;
    let html = `<h3 class="text-xs font-black text-blue-500 uppercase tracking-widest italic">Corte de barras</h3>`;
    if (!plan.piezaNoCabe) {
        html += `
        <div class="grid grid-cols-2 gap-4">
            ${tarjeta(`Barras de ${formatoMm(longitudBarra)} mm`, plan.barras.length, `kerf ${formatoMm(kerf)} mm`, true)}
            ${tarjeta('Sobrante total', `${formatoMm(plan.sobranteTotal)} mm`)}
        </div>`;
        html += plan.barras.map((b, i) => {
            const sobrante = longitudBarra - IndCutCore.longitudOcupada(b, kerf);
            const partes = b.map((corteMm, j) => {
                let s = `<div class="barra-corte" style="width:${(corteMm / longitudBarra) * 100}%">${formatoMm(corteMm)}</div>`;
                if (j < b.length - 1 && kerf > 0) s += `<div class="barra-kerf" style="width:${(kerf / longitudBarra) * 100}%" title="Kerf: ${formatoMm(kerf)} mm"></div>`;
                return s;
            }).join('');
            return `
            <div class="bg-slate-900 p-5 rounded-[2rem] border border-slate-800">
                <div class="flex justify-between items-center mb-3 px-2 text-[10px] font-bold uppercase">
                    <span class="text-white">Barra #${i + 1} · ${b.length} pieza(s)</span>
                    <span class="text-orange-400">Sobra: ${formatoMm(sobrante)} mm</span>
                </div>
                <div class="barra-visual">${partes}</div>
            </div>`;
        }).join('');
    }
    return html + htmlContinua(res, corte);
}

function htmlChapas(res, corte) {
    const { plan, chapa } = corte;
    let html = `<h3 class="text-xs font-black text-blue-500 uppercase tracking-widest italic">Corte de chapas</h3>`;
    if (!plan.piezaInvalida) {
        html += `
        <div class="grid grid-cols-2 gap-4">
            ${tarjeta(`Chapas de ${chapa.etiqueta}`, plan.chapas.length, `kerf ${formatoMm(corte.kerf)} mm`, true)}
            ${tarjeta('Pieza a cortar', `${formatoMm(res.largoCorte)} x ${formatoMm(res.anchoChapa)}`, `${res.piezas} unidad(es)`)}
        </div>`;
        html += plan.chapas.map((ch, i) => `
            <div class="bg-slate-900 p-4 sm:p-8 rounded-[2rem] sm:rounded-[3rem] border border-slate-800">
                <div class="flex flex-wrap justify-between items-center gap-2 mb-4 italic text-[10px] font-bold">
                    <span class="text-blue-500 uppercase">Chapa #${i + 1}</span>
                    <span class="text-slate-500 uppercase font-mono">${chapa.etiqueta} · ${formatoMm(leerNumero(estado.espesor))} mm</span>
                </div>
                <div class="chapa-canvas" style="aspect-ratio:${chapa.ancho} / ${chapa.alto}">
                    ${ch.piezas.map(p => {
                        const { left, top, width, height } = IndCutCore.posicionRelativa(p, chapa.ancho, chapa.alto);
                        return `<div class="pieza-item" style="left:${left};top:${top};width:${width};height:${height}">
                            <div class="cota-h"><span class="cota-h-text">${formatoMm(p.fw)}</span></div>
                            <div class="cota-v"><span class="cota-v-text">${formatoMm(p.fh)}</span></div>
                        </div>`;
                    }).join('')}
                </div>
            </div>`).join('');
    }
    return html + htmlContinua(res, corte);
}

// --- Exportaciones ------------------------------------------------------

function nombreArchivo(extension) {
    return `IndCutPro_Curvado_${Date.now()}.${extension}`;
}

function exportarDXF() {
    if (!actual || actual.res.tipo !== 'chapa_laser') return;
    const { res } = actual;
    const dxf = IndCutCore.dxfSectorCorona(res.radios.interior, res.radios.exterior, res.theta);
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([dxf], { type: 'application/dxf' }));
    enlace.download = nombreArchivo('dxf');
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

function textoDiametro(res) {
    if (!res.lineal) return `Ø interior ${formatoMm(2 * res.radios.interior)} mm · Ø exterior ${formatoMm(2 * res.radios.exterior)} mm`;
    return `Ø ${formatoMm(2 * res.radios[res.cara])} mm por la cara ${NOMBRE_CARA[res.cara].toLowerCase()} (radio neutro ${formatoMm(res.radios.eje)} mm)`;
}

function exportarPDF() {
    if (!actual) return;
    const { res, corte, referencia } = actual;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59);
    doc.text('IndCutPro', 15, 20);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Plano de curvado', 15, 26);

    doc.setTextColor(51, 65, 85);
    const lineas = [];
    if (referencia) lineas.push(`Referencia: ${referencia}`);
    lineas.push(`Material: ${res.seccion}`);
    lineas.push(`Diámetro: ${textoDiametro(res)}`);
    lineas.push(`Ángulo: ${formatoMm(res.anguloTotal).replace(',0', '')}° en ${res.piezas} pieza(s) de ${formatoMm(res.theta).replace(',0', '')}°`);
    if (res.lineal) lineas.push(`Margen recto por extremo: ${formatoMm(res.margen)} mm`);
    lineas.push(`Fecha y hora: ${new Date().toLocaleString()}`);
    let y = 36;
    for (const l of lineas) {
        const partes = doc.splitTextToSize(l, 180);
        doc.text(partes, 15, y);
        y += partes.length * 5;
    }
    const notas = [...res.avisos, ...corte.avisos];
    if (notas.length) {
        doc.setTextColor(146, 64, 14);
        for (const n of notas) {
            const partes = doc.splitTextToSize(`Nota: ${n}`, 180);
            doc.text(partes, 15, y + 1);
            y += partes.length * 5;
        }
    }

    // Los dos recuadros del plano.
    const recuadro = (titulo, elementos, yTitulo, alto) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(30, 41, 59);
        doc.text(titulo, 15, yTitulo);
        doc.setDrawColor(30, 41, 59);
        doc.setFillColor(248, 249, 250);
        doc.setLineWidth(0.6);
        doc.setLineDashPattern([], 0);
        doc.roundedRect(15, yTitulo + 3, 180, alto, 2, 2, 'FD');
        IndCutCore.dibujarPlanoCurvado(doc, elementos, { x: 15, y: yTitulo + 3, ancho: 180, alto });
        return yTitulo + 3 + alto;
    };
    // Recuadros de 70 mm: así la tabla de caras cabe en la primera página.
    const altoRecuadro = Math.min(70, (265 - (y + 6)) / 2 - 8);
    let fin = recuadro('ARO COMPLETO', IndCutCore.primitivasAro(res), y + 6, altoRecuadro);
    fin = recuadro('PIEZA', IndCutCore.primitivasPieza(res), fin + 9, altoRecuadro);

    const estiloTabla = {
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        bodyStyles: { textColor: [31, 41, 55] },
        margin: { left: 15, right: 15 }
    };
    // Inicio de una tabla: si no queda sitio para el encabezado y una fila, empieza en otra página.
    const inicioTabla = yDeseada => {
        if (yDeseada + 22 <= IndCutCore.LIMITE_INFERIOR) return yDeseada;
        doc.addPage();
        return 20;
    };
    doc.autoTable({
        ...estiloTabla,
        startY: fin + 8,
        head: [['Cara', 'Radio (mm)', 'Cuerda (mm)', 'Flecha (mm)', 'Arco (mm)']],
        body: IndCutCore.CARAS.map(c => [
            NOMBRE_CARA[c] + (res.lineal && c === res.cara ? ' (referencia)' : ''),
            formatoMm(res.caras[c].radio), formatoMm(res.caras[c].cuerda), formatoMm(res.caras[c].flecha), formatoMm(res.caras[c].arco)
        ]),
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } }
    });

    const resumen = res.lineal
        ? { head: [['Cantidad', 'Material', 'Desarrollo (mm)', 'Margen x 2 (mm)', 'Largo de corte (mm)']],
            body: [[res.piezas, res.seccion, formatoMm(res.desarrollo), formatoMm(2 * res.margen), formatoMm(res.largoCorte)]] }
        : { head: [['Cantidad', 'Material', 'Arco ext (mm)', 'Arco int (mm)', 'Ocupa (mm)']],
            body: [[res.piezas, res.seccion, formatoMm(res.caras.exterior.arco), formatoMm(res.caras.interior.arco), `${formatoMm(res.caja.ancho)} x ${formatoMm(res.caja.alto)}`]] };
    doc.autoTable({
        ...estiloTabla,
        startY: inicioTabla(doc.lastAutoTable.finalY + 6),
        ...resumen,
        columnStyles: { 0: { halign: 'center', cellWidth: 22 }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } }
    });
    let yFinal = doc.lastAutoTable.finalY;

    if (corte.tipo === 'barras' && !corte.plan.piezaNoCabe) {
        doc.autoTable({
            ...estiloTabla,
            startY: inicioTabla(yFinal + 6),
            head: [[`Barra (${formatoMm(corte.longitudBarra)} mm, kerf ${formatoMm(corte.kerf)} mm)`, 'Piezas', 'Medida de corte', 'Sobrante']],
            body: corte.plan.barras.map((b, i) => [
                `Barra #${i + 1}`, b.length, b.map(formatoMm).join(' + ') + ' mm',
                `${formatoMm(corte.longitudBarra - IndCutCore.longitudOcupada(b, corte.kerf))} mm`
            ]),
            columnStyles: { 1: { halign: 'center' }, 3: { halign: 'right' } }
        });
        yFinal = doc.lastAutoTable.finalY;
    } else if (corte.tipo === 'chapas' && !corte.plan.piezaInvalida) {
        const { chapa } = corte;
        corte.plan.chapas.forEach((ch, i) => {
            if (i % 2 === 0) doc.addPage();
            const base = 15 + (i % 2) * 130;
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(30, 41, 59);
            doc.text(`CHAPA DE CORTE #${i + 1} · ${chapa.etiqueta}`, 15, base);
            doc.setDrawColor(30, 41, 59);
            doc.setFillColor(248, 249, 250);
            doc.setLineWidth(1.2);
            doc.roundedRect(15, base + 7, 180, 105, 2, 2, 'FD');
            IndCutCore.dibujarPlanoChapa(doc, ch.piezas, chapa.ancho, chapa.alto, { x: 20, y: base + 17, ancho: 170, alto: 85 });
            yFinal = base + 7 + 105;
        });
    }

    IndCutCore.dibujarObservacionesYFirma(doc, yFinal + 12);
    IndCutCore.dibujarPiePaginas(doc);
    doc.save(nombreArchivo('pdf'));
}

// --- Inicio -------------------------------------------------------------

document.querySelectorAll('.boton-tipo').forEach(boton => {
    boton.addEventListener('click', () => {
        estado.tipo = boton.dataset.tipo;
        marcarTipo();
        guardarEstado();
        calcular();
    });
});
document.getElementById('formCurvado').addEventListener('input', programarCalculo);
document.getElementById('formCurvado').addEventListener('change', programarCalculo);

volcarEstado();
calcular();
