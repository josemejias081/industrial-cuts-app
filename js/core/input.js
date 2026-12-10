// Lectura y validación de entradas del usuario, y escape de texto para HTML.
// Funciones puras: se cargan como script clásico en el navegador
// (window.IndCutCore) y con require() en Node (pruebas).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) {
        module.exports = api;
    } else {
        root.IndCutCore = Object.assign(root.IndCutCore || {}, api);
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    // Convierte un texto en número admitiendo coma o punto decimal ("2,5" o "2.5").
    // Devuelve NaN si el texto está vacío o no es un número completo.
    function leerNumero(valor) {
        if (typeof valor === 'number') return valor;
        const texto = String(valor ?? '').trim().replace(',', '.');
        if (texto === '' || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(texto)) return NaN;
        return Number(texto);
    }

    // Medida en mm: número finito mayor que cero (admite decimales).
    function esMedidaValida(valor) {
        return Number.isFinite(valor) && valor > 0;
    }

    // Kerf en mm: número finito mayor o igual que cero (admite decimales).
    function esKerfValido(valor) {
        return Number.isFinite(valor) && valor >= 0;
    }

    // Cantidad de piezas: entero mayor que cero.
    function esCantidadValida(valor) {
        return Number.isInteger(valor) && valor > 0;
    }

    // Escapa texto del usuario antes de insertarlo con innerHTML.
    function escaparHtml(texto) {
        return String(texto)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    return { leerNumero, esMedidaValida, esKerfValido, esCantidadValida, escaparHtml };
});
