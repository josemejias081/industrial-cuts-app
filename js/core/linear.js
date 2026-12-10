// Núcleo de cálculo para cortes lineales (barras y perfiles).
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

    // Longitud ocupada por una barra: suma de cortes + kerf entre cortes
    // (no se suma kerf después del último corte).
    function longitudOcupada(cortes, kerf) {
        return cortes.reduce((total, corte) => total + corte, 0) + Math.max(0, cortes.length - 1) * kerf;
    }

    // Convierte [{ medida, cantidad }] en una lista plana de medidas, de mayor a menor.
    function expandirCortes(listaCortes) {
        const todos = [];
        listaCortes.forEach(c => { for (let i = 0; i < c.cantidad; i++) todos.push(c.medida); });
        return todos.sort((a, b) => b - a);
    }

    // First Fit Decreasing: cada corte va a la primera barra donde cabe.
    // Devuelve un array de barras; cada barra es un array de medidas.
    function distribuirBarras(listaCortes, longitudBarra, kerf) {
        const barras = [];
        expandirCortes(listaCortes).forEach(corte => {
            const barra = barras.find(b => longitudOcupada(b, kerf) + (b.length > 0 ? kerf : 0) + corte <= longitudBarra);
            if (barra) barra.push(corte);
            else barras.push([corte]);
        });
        return barras;
    }

    return { longitudOcupada, expandirCortes, distribuirBarras };
});
