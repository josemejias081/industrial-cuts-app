// Lectura segura de datos guardados en localStorage.
// Recibe el objeto de almacenamiento como parámetro para poder probarse en Node.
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

    const esPositivo = v => typeof v === 'number' && Number.isFinite(v) && v > 0;
    const esEnteroPositivo = v => Number.isInteger(v) && v > 0;
    const idValido = (id, indice) => (typeof id === 'number' && Number.isFinite(id) ? id : indice + 1);

    // JSON guardado o el valor por defecto si no existe o está corrupto.
    function leerJSON(storage, clave, porDefecto) {
        try {
            const texto = storage.getItem(clave);
            if (texto === null) return porDefecto;
            const valor = JSON.parse(texto);
            return valor ?? porDefecto;
        } catch (error) {
            return porDefecto;
        }
    }

    // Valor guardado si está entre los permitidos; si no, el valor por defecto.
    function leerOpcion(storage, clave, permitidos, porDefecto) {
        const valor = storage.getItem(clave);
        return permitidos.includes(valor) ? valor : porDefecto;
    }

    // Pedido de barras: [{ medida, cantidad, id }]. Descarta entradas inválidas.
    function sanearCortes(valor) {
        if (!Array.isArray(valor)) return [];
        return valor
            .filter(c => c && esPositivo(c.medida) && esEnteroPositivo(c.cantidad))
            .map((c, i) => ({ medida: c.medida, cantidad: c.cantidad, id: idValido(c.id, i) }));
    }

    // Pedido de placas: [{ w, h, c, n, id }]. Descarta entradas inválidas.
    function sanearPedido2D(valor) {
        if (!Array.isArray(valor)) return [];
        return valor
            .filter(p => p && esPositivo(p.w) && esPositivo(p.h) && esEnteroPositivo(p.c))
            .map((p, i) => ({ w: p.w, h: p.h, c: p.c, n: String(p.n || 'Pieza'), id: idValido(p.id, i) }));
    }

    return { leerJSON, leerOpcion, sanearCortes, sanearPedido2D };
});
