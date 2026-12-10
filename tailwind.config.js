// Configuración de Tailwind CSS 3 (solo desarrollo).
// Genera css/tailwind.css con `npm run build:css`; el archivo generado se
// versiona en el repositorio, así la aplicación sigue sin necesitar compilación
// para ejecutarse. Vuelve a generarlo al añadir o cambiar clases de Tailwind.
//
// Se mantiene la configuración por defecto, la misma que usaba el CDN
// cdn.tailwindcss.com, para no cambiar el aspecto visual.
module.exports = {
    content: [
        './*.html',
        './js/*.js',
        './js/core/*.js'
    ],
    theme: {
        extend: {}
    },
    plugins: []
};
