const { leerNumero, esMedidaValida, esKerfValido, esCantidadValida, redondear } = IndCutCore;

const longitudGuardada = leerNumero(localStorage.getItem('wf_longitud'));
let LONGITUD_BARRA = esMedidaValida(longitudGuardada) ? longitudGuardada : 12000;
const kerfGuardado = leerNumero(localStorage.getItem('wf_kerf'));
const kerfConfigurado = localStorage.getItem('wf_kerf_configured') === '1';
let KERF_CORTE = kerfConfigurado && esKerfValido(kerfGuardado) ? kerfGuardado : 0;
let listaCortes = JSON.parse(localStorage.getItem('wf_cortes')) || [];
let resultadoGlobal = [];
let barrasExtraKerf = 0;

document.getElementById('longitudBase').value = LONGITUD_BARRA;
document.getElementById('kerf').value = KERF_CORTE;

window.onload = () => {
    actualizarInterfaz();
    if (listaCortes.length > 0) calcular();
};

function cambiarLongitudBase() {
    const input = document.getElementById('longitudBase');
    const nuevaLongitud = leerNumero(input.value);
    if (!esMedidaValida(nuevaLongitud)) {
        alert('La longitud de la barra debe ser un número mayor que 0.');
        input.value = LONGITUD_BARRA;
        return;
    }
    const corteMayor = Math.max(0, ...listaCortes.map(c => c.medida));
    if (corteMayor > nuevaLongitud) {
        alert(`Hay cortes de ${corteMayor} mm en el pedido: la barra no puede medir menos. Elimínalos antes de reducir la barra.`);
        input.value = LONGITUD_BARRA;
        return;
    }
    LONGITUD_BARRA = nuevaLongitud;
    localStorage.setItem('wf_longitud', LONGITUD_BARRA);
    if (listaCortes.length > 0) calcular();
}

function cambiarKerf() {
    const input = document.getElementById('kerf');
    const nuevoKerf = leerNumero(input.value);
    if (!esKerfValido(nuevoKerf)) {
        alert('El kerf debe ser un número igual o mayor que 0 (admite decimales, por ejemplo 2,5).');
        input.value = KERF_CORTE;
        return;
    }
    KERF_CORTE = nuevoKerf;
    localStorage.setItem('wf_kerf', KERF_CORTE);
    localStorage.setItem('wf_kerf_configured', '1');
    if (listaCortes.length > 0) calcular();
}

function agregarCorte() {
    const m = leerNumero(document.getElementById('medida').value);
    const c = leerNumero(document.getElementById('cantidad').value);
    if (!esMedidaValida(m)) return alert('La longitud del corte debe ser un número mayor que 0.');
    if (!esCantidadValida(c)) return alert('La cantidad debe ser un número entero mayor que 0.');
    if (m > LONGITUD_BARRA) return alert(`El corte supera los ${LONGITUD_BARRA}mm de la barra base.`);

    listaCortes.push({ medida: m, cantidad: c, id: Date.now() });
    guardarYActualizar();
    document.getElementById('medida').value = '';
    document.getElementById('medida').focus();
}

function eliminarCorte(id) {
    listaCortes = listaCortes.filter(i => i.id !== id);
    guardarYActualizar();
}

function limpiarTodo() {
    if (confirm("¿Reiniciar todo el proyecto?")) {
        listaCortes = [];
        localStorage.removeItem('wf_cortes');
        location.reload();
    }
}

function guardarYActualizar() {
    localStorage.setItem('wf_cortes', JSON.stringify(listaCortes));
    actualizarInterfaz();
    if (listaCortes.length > 0) calcular();
}

function longitudOcupada(cortes) {
    return IndCutCore.longitudOcupada(cortes, KERF_CORTE);
}

function sobranteBarra(cortes) {
    return redondear(LONGITUD_BARRA - longitudOcupada(cortes));
}

function textoAvisoKerf() {
    return `El kerf de ${KERF_CORTE} mm obliga a usar ${barrasExtraKerf} barra(s) más que un corte sin kerf. Ninguna pieza se corta más corta: revisa el plan y, si procede, anótalo en Observaciones.`;
}

function actualizarInterfaz() {
    const cont = document.getElementById('listaCortes');
    cont.innerHTML = '';
    listaCortes.forEach(item => {
        cont.innerHTML += `
            <div class="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-blue-100 transition-all group">
                <span class="font-black text-slate-700">${item.cantidad}x <small class="text-slate-400 font-bold ml-1">${item.medida}mm</small></span>
                <button onclick="eliminarCorte(${item.id})" class="text-slate-300 group-hover:text-red-500 transition">
                    <i data-lucide="x-circle" class="w-5 h-5"></i>
                </button>
            </div>`;
    });
    document.getElementById('contadorTotal').innerText = `${listaCortes.length} ÍTEMS`;
    lucide.createIcons();
}

function calcular() {
    const barras = IndCutCore.distribuirBarras(listaCortes, LONGITUD_BARRA, KERF_CORTE);
    resultadoGlobal = barras;
    barrasExtraKerf = IndCutCore.barrasExtraPorKerf(listaCortes, LONGITUD_BARRA, KERF_CORTE, barras);
    renderizarResultados(barras);
    document.getElementById('btnPDF').classList.remove('hidden');
}

function renderizarResultados(barras) {
    const cont = document.getElementById('contenedorResultados');
    const desperdicioTotal = redondear(barras.reduce((acc, b) => acc + sobranteBarra(b), 0));

    let html = barrasExtraKerf > 0 ? `
        <div class="aviso-kerf mb-6 flex items-start gap-3 rounded-2xl p-4 text-sm font-semibold" role="status">
            <i data-lucide="alert-triangle" class="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true"></i>
            <p>${textoAvisoKerf()}</p>
        </div>` : '';
    html += `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div class="bg-blue-600 p-6 rounded-[2rem] text-white flex justify-between items-center">
                <div><p class="text-[10px] uppercase font-black opacity-60">Barras de ${LONGITUD_BARRA}mm</p><p class="text-4xl font-black">${barras.length}</p><p class="text-[10px] font-bold opacity-70">Kerf: ${KERF_CORTE}mm</p></div>
                <i data-lucide="trending-up" class="w-10 h-10 opacity-20"></i>
            </div>
            <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex justify-between items-center text-slate-700">
                <div><p class="text-[10px] uppercase font-black text-slate-400">Sobrante Total</p><p class="text-4xl font-black text-orange-500">${desperdicioTotal}mm</p></div>
                <i data-lucide="trash" class="w-10 h-10 text-slate-100"></i>
            </div>
        </div>
        <div class="space-y-4">`;

    barras.forEach((b, i) => {
        const sobrante = sobranteBarra(b);
        html += `
            <div class="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-100 transition-hover hover:shadow-md">
                <div class="flex justify-between items-center mb-3 px-2">
                    <span class="text-xs font-black text-slate-800">BARRA #${i + 1}</span>
                    <span class="text-[10px] font-bold text-orange-500 bg-orange-50 px-3 py-1 rounded-full uppercase">Sobra: ${sobrante}mm</span>
                </div>
                <div class="flex h-12 bg-slate-50 overflow-hidden p-1.5 border border-slate-100">`;
        b.forEach((corte, index) => {
            let w = (corte / LONGITUD_BARRA) * 100;
            html += `<div class="h-full bg-blue-500 rounded-sm flex items-center justify-center text-[10px] text-white font-black" style="width: ${w}%">${corte}</div>`;
            if (index < b.length - 1 && KERF_CORTE > 0) {
                const kerfWidth = (KERF_CORTE / LONGITUD_BARRA) * 100;
                html += `<div class="h-full bg-orange-400/70" style="width: ${kerfWidth}%" title="Kerf: ${KERF_CORTE}mm" aria-label="Kerf de ${KERF_CORTE} milímetros"></div>`;
            }
        });
        html += `</div></div>`;
    });

    cont.innerHTML = html + `</div>`;
    lucide.createIcons();
}

async function exportarPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const fechaHora = new Date().toLocaleString();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59);
    doc.text("IndCutPro", 15, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("Reporte de Optimización de Cortes", 15, 26);

    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    doc.text(`Longitud de barra base: ${LONGITUD_BARRA} mm`, 15, 36);
    doc.text(`Kerf: ${KERF_CORTE} mm`, 15, 41);
    doc.text(`Fecha y hora: ${fechaHora}`, 15, 46);
    doc.text(`Total de barras necesarias: ${resultadoGlobal.length}`, 15, 51);

    let inicioTabla = 60;
    if (barrasExtraKerf > 0) {
        const lineasAviso = doc.splitTextToSize(`Nota: ${textoAvisoKerf()}`, 180);
        doc.setTextColor(146, 64, 14);
        doc.text(lineasAviso, 15, 57);
        inicioTabla = 57 + lineasAviso.length * 5 + 3;
    }

    const bodyBarras = resultadoGlobal.map((barra, indice) => [
        `Barra #${indice + 1}`,
        barra.length,
        barra.join(' + ') + ' mm',
        `${sobranteBarra(barra)} mm`
    ]);

    doc.autoTable({
        startY: inicioTabla,
        head: [['Barra', 'Cantidad', 'Medida de corte', 'Sobrante']],
        body: bodyBarras,
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        bodyStyles: { textColor: [31, 41, 55] },
        columnStyles: {
            0: { cellWidth: 30 },
            1: { cellWidth: 25, halign: 'center' },
            2: { cellWidth: 85 },
            3: { cellWidth: 40, halign: 'right' }
        },
        margin: { left: 15, right: 15 }
    });

    let yActual = doc.lastAutoTable.finalY + 14;
    if (yActual > 235) {
        doc.addPage();
        yActual = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text('Observaciones', 15, yActual);
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 249, 250);
    doc.roundedRect(15, yActual + 4, 180, 38, 3, 3, 'FD');

    const firmaY = yActual + 62;
    doc.setTextColor(30, 41, 59);
    doc.text('Firma del operario', 15, firmaY);
    doc.line(15, firmaY + 18, 95, firmaY + 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Nombre y firma', 15, firmaY + 24);
    doc.line(125, firmaY + 18, 195, firmaY + 18);
    doc.text('Fecha', 125, firmaY + 24);

    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`IndCutPro by Invertya - Página ${i} de ${totalPages}`, 105, 290, null, null, "center");
    }

    doc.save(`IndCutPro_Plan_${Date.now()}.pdf`);
}
