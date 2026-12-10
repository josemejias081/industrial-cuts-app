const { leerNumero, esMedidaValida, esKerfValido, esCantidadValida, escaparHtml } = IndCutCore;
// El costo sigue la misma regla que el kerf: número igual o mayor que 0.
const esCostoValido = esKerfValido;

const TIPOS_CHAPA = {
    '3000x1500': { ancho: 3000, alto: 1500, etiqueta: '3000 x 1500 mm' },
    '2000x1000': { ancho: 2000, alto: 1000, etiqueta: '2000 x 1000 mm' }
};
const ESPESORES = [...document.getElementById('espesorChapa').options].map(o => o.value);
let tipoChapa = IndCutCore.leerOpcion(localStorage, 'wf_tipo_chapa', Object.keys(TIPOS_CHAPA), '3000x1500');
let CH_W = TIPOS_CHAPA[tipoChapa].ancho;
let CH_H = TIPOS_CHAPA[tipoChapa].alto;
let espesorChapa = IndCutCore.leerOpcion(localStorage, 'wf_espesor_chapa', ESPESORES, '1.5');
const ANCHO_PLANO_PDF_PX = 732;
let pedido = IndCutCore.sanearPedido2D(IndCutCore.leerJSON(localStorage, 'wf_biz_2d', []));
let resultado = [];
let chapasExtraKerf = 0;
const kerfGuardado = leerNumero(localStorage.getItem('wf_kerf_2d'));
let kerfActual = esKerfValido(kerfGuardado) ? kerfGuardado : 0;
const precioGuardado = leerNumero(localStorage.getItem('wf_precio_tablero'));
let precioTablero = esCostoValido(precioGuardado) ? precioGuardado : 50;

function formatoEspesor() { return espesorChapa.replace('.', ','); }

document.getElementById('tipoChapa').value = tipoChapa;
document.getElementById('espesorChapa').value = espesorChapa;
document.getElementById('kerf').value = kerfActual;
document.getElementById('precioTablero').value = precioTablero;
document.getElementById('permiteRotar').checked = localStorage.getItem('wf_rotar_2d') !== '0';

window.onload = () => { renderLista(); if (pedido.length > 0) calcular2D(); };

function agregarPieza() {
    const w = leerNumero(document.getElementById('anchoP').value);
    const h = leerNumero(document.getElementById('altoP').value);
    const c = leerNumero(document.getElementById('cantP').value);
    const n = document.getElementById('nombreP').value.trim() || "Pieza";
    if (!esMedidaValida(w) || !esMedidaValida(h)) return alert('El largo y el ancho deben ser números mayores que 0.');
    if (!esCantidadValida(c)) return alert('La cantidad debe ser un número entero mayor que 0.');
    const permiteRotar = document.getElementById('permiteRotar').checked;
    if (IndCutCore.buscarPiezaInvalida([{ w, h }], permiteRotar, CH_W, CH_H)) {
        return alert(`La pieza ${n} (${w} x ${h} mm) no cabe en la chapa ${TIPOS_CHAPA[tipoChapa].etiqueta}${permiteRotar ? '' : ' sin rotarla'}.`);
    }
    pedido.push({ w, h, c, n, id: Date.now() });
    save();
    renderLista();
    calcular2D();
    document.getElementById('nombreP').value = '';
    document.getElementById('anchoP').value = '';
    document.getElementById('altoP').value = '';
    document.getElementById('cantP').value = '1';
}

function save() { localStorage.setItem('wf_biz_2d', JSON.stringify(pedido)); }
function eliminar(id) {
    pedido = pedido.filter(p => p.id !== id);
    save();
    renderLista();
    calcular2D();
}

// Borra solo el pedido de placas. Conserva la configuración (chapa, espesor,
// kerf, costo, rotación), el pedido de barras y el tema.
function limpiarTodo() {
    if (!confirm('¿Borrar todas las piezas del pedido de placas?')) return;
    pedido = [];
    localStorage.removeItem('wf_biz_2d');
    renderLista();
    limpiarResultados();
}

function cambiarTipoChapa() {
    const select = document.getElementById('tipoChapa');
    const nuevoTipo = TIPOS_CHAPA[select.value];
    const permiteRotar = document.getElementById('permiteRotar').checked;
    const invalida = IndCutCore.buscarPiezaInvalida(pedido, permiteRotar, nuevoTipo.ancho, nuevoTipo.alto);
    if (invalida) {
        alert(`La pieza ${invalida.n} (${invalida.w} x ${invalida.h} mm) no cabe en la chapa ${nuevoTipo.etiqueta}. Elimínala antes de cambiar la medida.`);
        select.value = tipoChapa;
        return;
    }
    tipoChapa = select.value;
    CH_W = TIPOS_CHAPA[tipoChapa].ancho;
    CH_H = TIPOS_CHAPA[tipoChapa].alto;
    localStorage.setItem('wf_tipo_chapa', tipoChapa);
    if (pedido.length > 0) calcular2D();
}

function cambiarEspesorChapa(nuevoEspesor) {
    espesorChapa = nuevoEspesor;
    localStorage.setItem('wf_espesor_chapa', espesorChapa);
    document.querySelectorAll('.espesor-label').forEach(label => {
        label.textContent = `${formatoEspesor()} mm`;
    });
}

function cambiarRotacion() {
    const checkbox = document.getElementById('permiteRotar');
    if (!checkbox.checked) {
        const invalida = IndCutCore.buscarPiezaInvalida(pedido, false, CH_W, CH_H);
        if (invalida) {
            alert(`La pieza ${invalida.n} (${invalida.w} x ${invalida.h} mm) solo cabe rotada en esta chapa.`);
            checkbox.checked = true;
            return;
        }
    }
    localStorage.setItem('wf_rotar_2d', checkbox.checked ? '1' : '0');
    calcular2D();
}

function cambiarPrecio() {
    const input = document.getElementById('precioTablero');
    const nuevoPrecio = leerNumero(input.value);
    if (!esCostoValido(nuevoPrecio)) {
        alert('El costo debe ser un número igual o mayor que 0.');
        input.value = precioTablero;
        return;
    }
    precioTablero = nuevoPrecio;
    localStorage.setItem('wf_precio_tablero', precioTablero);
    calcular2D();
}

function cambiarKerf() {
    const input = document.getElementById('kerf');
    const nuevoKerf = leerNumero(input.value);
    if (!esKerfValido(nuevoKerf)) {
        alert('El kerf debe ser un número igual o mayor que 0 (admite decimales, por ejemplo 2,5).');
        input.value = kerfActual;
        return;
    }
    kerfActual = nuevoKerf;
    localStorage.setItem('wf_kerf_2d', kerfActual);
    calcular2D();
}

function textoAvisoKerf() {
    return `El kerf de ${kerfActual} mm obliga a usar ${chapasExtraKerf} tablero(s) más que un corte sin kerf. Ninguna pieza se corta más corta: revisa el plan y, si procede, anótalo en Observaciones.`;
}

function limpiarResultados() {
    resultado = [];
    chapasExtraKerf = 0;
    document.getElementById('planosCorte').innerHTML = '';
    document.getElementById('stats').classList.add('hidden');
    document.getElementById('contenedorRetazos').classList.add('hidden');
    document.getElementById('btnPDF').classList.add('hidden');
}

// Atributo style de una pieza: posición y tamaño en % de la chapa.
function estiloPieza(pieza) {
    const { left, top, width, height } = IndCutCore.posicionRelativa(pieza, CH_W, CH_H);
    return `left:${left};top:${top};width:${width};height:${height}`;
}

function renderLista() {
    const cont = document.getElementById('listaPiezas');
    cont.innerHTML = pedido.map(p => `
        <div class="flex justify-between items-center p-4 bg-slate-900 rounded-2xl border border-slate-800">
            <div><p class="font-black italic">${p.c}x ${escaparHtml(p.n)}</p><p class="text-[10px] text-slate-500">${p.w}x${p.h}mm</p></div>
            <button onclick="eliminar(${p.id})" class="text-slate-700 hover:text-red-500 transition"><i data-lucide="trash-2"></i></button>
        </div>`).join('');
    lucide.createIcons();
}

function calcular2D() {
    if (pedido.length === 0) return limpiarResultados();
    const permiteRotar = document.getElementById('permiteRotar').checked;
    const plan = IndCutCore.calcularPlan2D(pedido, { kerf: kerfActual, permiteRotar, chW: CH_W, chH: CH_H });
    if (plan.piezaInvalida) {
        const piezaInvalida = plan.piezaInvalida;
        limpiarResultados();
        alert(`La pieza ${piezaInvalida.n} (${piezaInvalida.w} x ${piezaInvalida.h} mm) no cabe en la chapa seleccionada.`);
        return;
    }
    resultado = plan.chapas;
    chapasExtraKerf = plan.chapasExtraPorKerf;
    renderFinal();
}

function renderFinal() {
    const cont = document.getElementById('planosCorte');
    const stats = document.getElementById('stats');
    const lRetazos = document.getElementById('listaRetazos');
    const contRetazos = document.getElementById('contenedorRetazos');
    const precio = precioTablero;
    cont.innerHTML = chapasExtraKerf > 0 ? `
        <div class="aviso-kerf flex items-start gap-3 rounded-2xl p-4 text-sm font-semibold" role="status">
            <i data-lucide="alert-triangle" class="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true"></i>
            <p>${textoAvisoKerf()}</p>
        </div>` : '';
    stats.classList.remove('hidden');
    contRetazos.classList.add('hidden');
    lRetazos.innerHTML = '';
    let areaU = 0, retazos = [];

    resultado.forEach((ch, i) => {
        let html = `
        <div class="bg-slate-900 p-4 sm:p-8 rounded-[2rem] sm:rounded-[3rem] border border-slate-800" id="canvas-tablero-${i}">
            <div class="flex flex-wrap justify-between items-center gap-2 mb-4 sm:mb-6 italic text-[10px] font-bold">
                <span class="text-blue-500 uppercase">Tablero #${i + 1}</span>
                <span class="text-slate-500 uppercase font-mono">${TIPOS_CHAPA[tipoChapa].etiqueta} · <span class="espesor-label">${formatoEspesor()} mm</span></span>
            </div>
            <div class="chapa-canvas" style="aspect-ratio:${CH_W} / ${CH_H}">
                ${ch.piezas.map(p => {
                    areaU += (p.fw * p.fh);
                    return `
                    <div class="pieza-item" style="${estiloPieza(p)}">
                        <span class="text-[7px] font-bold opacity-60 uppercase mb-1">${escaparHtml(p.n)}</span>
                        <div class="cota-h"><span class="cota-h-text">${p.fw}</span></div>
                        <div class="cota-v"><span class="cota-v-text">${p.fh}</span></div>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
        cont.innerHTML += html;
        ch.espacios.forEach(e => { if (e.w > 300 && e.h > 300) retazos.push(e); });
    });

    const efici = ((areaU / (resultado.length * CH_W * CH_H)) * 100).toFixed(1);
    const costoT = (resultado.length * precio).toFixed(2);
    stats.innerHTML = `
        <div class="bg-blue-600 p-5 rounded-[2rem] text-white shadow-xl"><p class="text-[9px] font-bold opacity-60 uppercase italic">Inversión</p><p class="text-3xl font-black">$${costoT}</p></div>
        <div class="bg-slate-900 p-5 rounded-[2rem] border border-slate-800"><p class="text-[9px] font-bold text-slate-500 uppercase italic">Eficiencia</p><p class="text-3xl font-black text-emerald-500">${efici}%</p></div>
        <div class="bg-slate-900 p-5 rounded-[2rem] border border-slate-800 text-center"><p class="text-[9px] font-bold text-slate-500 uppercase italic">Tableros</p><p class="text-3xl font-black text-white">${resultado.length}</p></div>
        <div class="bg-slate-900 p-5 rounded-[2rem] border border-slate-800 text-center"><p class="text-[9px] font-bold text-slate-500 uppercase italic">Desperdicio</p><p class="text-3xl font-black text-red-500">$${(costoT * (1 - (efici / 100))).toFixed(2)}</p></div>`;

    if (retazos.length > 0) {
        contRetazos.classList.remove('hidden');
        lRetazos.innerHTML = retazos.map(r => `<span>[ ${r.w} x ${r.h} mm ]</span>`).join(' ');
    }
    document.getElementById('btnPDF').classList.remove('hidden');
    lucide.createIcons();
}

async function exportarPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');
    const fechaHora = new Date().toLocaleString();
    const nombreChapa = TIPOS_CHAPA[tipoChapa].etiqueta;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59);
    doc.text('IndCutPro', 15, 20);
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Reporte de Optimización de Cortes', 15, 26);
    doc.setTextColor(51, 65, 85);
    doc.text(`Tipo de chapa: ${nombreChapa}`, 15, 36);
    doc.text(`Espesor de chapa: ${formatoEspesor()} mm`, 15, 41);
    doc.text(`Kerf: ${kerfActual} mm`, 15, 46);
    doc.text(`Fecha y hora: ${fechaHora}`, 15, 51);
    doc.text(`Total de tableros necesarios: ${resultado.length}`, 15, 56);

    let inicioTabla = 65;
    if (chapasExtraKerf > 0) {
        const lineasAviso = doc.splitTextToSize(`Nota: ${textoAvisoKerf()}`, 180);
        doc.setTextColor(146, 64, 14);
        doc.text(lineasAviso, 15, 62);
        inicioTabla = 62 + lineasAviso.length * 5 + 3;
    }

    doc.autoTable({
        startY: inicioTabla,
        head: [['Cantidad', 'Descripción de la pieza', 'Largo (mm)', 'Ancho (mm)']],
        body: pedido.map(p => [p.c, p.n, p.w, p.h]),
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        bodyStyles: { textColor: [31, 41, 55] },
        margin: { left: 15, right: 15 },
        columnStyles: {
            0: { cellWidth: 25, halign: 'center' },
            1: { cellWidth: 'auto' },
            2: { cellWidth: 35, halign: 'right' },
            3: { cellWidth: 35, halign: 'right' }
        }
    });

    const contenedorPDF = { ancho: 180, alto: 105, x: 15 };
    const planoPDF = { ancho: 170, alto: 85, x: contenedorPDF.x + 5 };
    let ultimoPlanoY = 0;
    for (let i = 0; i < resultado.length; i++) {
        if (i % 2 === 0) doc.addPage();
        const posicionEnPagina = i % 2;
        const tituloY = 15 + (posicionEnPagina * 130);
        const contenedorY = 22 + (posicionEnPagina * 130);
        const planoY = contenedorY + 10;
        ultimoPlanoY = contenedorY + contenedorPDF.alto;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.setTextColor(30, 41, 59);
        doc.text(`TABLERO DE CORTE #${i + 1} · ${nombreChapa}`, 15, tituloY);
        const original = document.getElementById(`canvas-tablero-${i}`);
        const clone = original.querySelector('.chapa-canvas').cloneNode(true);
        clone.style.width = `${ANCHO_PLANO_PDF_PX}px`;
        clone.style.height = `${Math.round(ANCHO_PLANO_PDF_PX * CH_H / CH_W)}px`;
        clone.style.backgroundColor = "#f8f9fa";
        clone.querySelectorAll('.pieza-item').forEach(p => { p.style.backgroundColor = "#f8f9fa"; p.style.borderColor = "#111827"; p.style.color = "#111827"; });
        clone.querySelectorAll('.cota-h, .cota-v').forEach(c => { c.style.color = "#111827"; c.style.borderColor = "#111827"; });
        clone.querySelectorAll('.cota-v-text').forEach(ct => { ct.style.backgroundColor = "#f8f9fa"; ct.style.color = "#111827"; });
        document.body.appendChild(clone);
        const canvas = await html2canvas(clone, { scale: 3 });
        document.body.removeChild(clone);
        doc.setDrawColor(30, 41, 59);
        doc.setFillColor(248, 249, 250);
        doc.setLineWidth(1.2);
        doc.roundedRect(contenedorPDF.x, contenedorY, contenedorPDF.ancho, contenedorPDF.alto, 2, 2, 'FD');
        const imagen = IndCutCore.encajarProporcion(planoPDF.ancho, planoPDF.alto, CH_W, CH_H);
        const imagenX = planoPDF.x + (planoPDF.ancho - imagen.ancho) / 2;
        const imagenY = planoY + (planoPDF.alto - imagen.alto) / 2;
        // 'FAST' comprime la imagen sin pérdida (Flate, como PNG). Sin este
        // argumento jsPDF guarda los píxeles sin comprimir: ~7 MB por plano.
        doc.addImage(canvas.toDataURL('image/png'), 'PNG', imagenX, imagenY, imagen.ancho, imagen.alto, undefined, 'FAST');
    }

    IndCutCore.dibujarObservacionesYFirma(doc, ultimoPlanoY + 12);
    IndCutCore.dibujarPiePaginas(doc);
    doc.save(`IndCutPro_Plan_${Date.now()}.pdf`);
}
