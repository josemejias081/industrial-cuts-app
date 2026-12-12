**Segmentar una circunferencia en piezas (arcos)** y utilizar la **cuerda** como parámetro de medición/fabricación para conformar cada tramo. Llevar este concepto de taller a una aplicación industrial requiere combinar precisión matemática de ingeniería con una interfaz 

Construir un producto profesional, usable, escalable y mantenible, conviene estructurarlo en cuatro pilares clave:

## **1\. Motor de Cálculo y Geometría (El Núcleo Técnico)**

En el taller, medir radios grandes con flexómetro es poco práctico; por eso se usan la **cuerda ($c$)** y la **flecha o sagita ($h$)** para verificar la curvatura real de la pieza. Tu motor matemático debe cubrir:

* **Trigonometría de arcos y segmentación:**  
  * Cálculo automático de cuerda ($c=2R\sin (\theta /2)$), flecha ($h=R(1-\cos (\theta /2))$), desarrollo lineal del arco ($L=R\cdot \theta$) y ángulo por pieza ($\theta =36{0}^{\circ }/N$) a partir de cualquier combinación de datos de entrada (ej. el usuario ingresa diámetro exterior y número de piezas, o cuerda y flecha de una plantilla existente).  
* **Física del material y fibra neutra:**  
  * **Radio neutro vs. interior/exterior:** Al curvar un tubo de diámetro $d$ o una chapa de espesor $e$, el operario suele acotar el plano por fuera o por dentro, pero la máquina y el desarrollo lineal trabajan sobre el eje neutro (${R}_{\text{neutro}}={R}_{\text{interior}}+\frac{e}{2}$).  
  * **Recuperación elástica (*Springback*):** Los metales tienden a abrirse tras pasar por los rodillos (especialmente aceros inoxidables o de alto límite elástico frente al acero al carbono A36). Permitir configurar un factor de compensación por material mejora drásticamente la utilidad real.  
* **Desperdicio de puntas (*Flat ends*):**  
  * En curvadoras de 3 o 4 rodillos, los extremos inicial y final de la barra o chapa quedan rectos (sin curvar) debido a la distancia entre ejes de los rodillos. La app debe calcular y sumar este sobrante al largo total de corte del material bruto, o indicar cómo optimizar el corte de las 4 piezas a partir de una sola barra estándar (ej. perfiles de 3, 6 o 12 metros).

## **2\. Usabilidad en Taller (UX/UI Industrial)**

* **Visualización vectorial interactiva (SVG / Canvas 2D):**  
  * Replica exactamente la claridad visual de tu dibujo: muestra la circunferencia completa, las divisiones de las piezas, los ejes, las cotas de la cuerda, la flecha y el sentido de curvado en tiempo real conforme el usuario cambia los números.  
* **Entradas flexibles y tolerantes:**  
  * Permite trabajar en milímetros, centímetros o pulgadas indistintamente.  
  * Incluye un modo de **"Ingeniería Inversa"**: si el operario tiene una pieza rota o una plantilla física, que pueda medir la cuerda y la flecha con una regla y la app le devuelva el radio exacto y el desarrollo necesario.  
* **Ergonomía visual:**  
  * Botones grandes, alto contraste (modo claro de alto brillo para exteriores/naves y modo oscuro), teclado numérico directo y cero menús ocultos profundos.  
* **Salidas listas para producción:**  
  * Exportación en un clic a **PDF técnico** (hoja de ruta para el operario con croquis acotado, lista de cortes y cantidad de piezas) y **DXF** (para enviar directamente a corte láser/plasma o CAD).


## **3\. Arquitectura Escalable (Preparada para Crecer)**

Aunque empieces con arcos circulares divididos en $N$ piezas iguales, el negocio pedirá más funciones rápidamente. Diseña la estructura pensando en el futuro:

* **Separación estricta entre Lógica de Dominio e Interfaz:**  
  * Escribe todas las fórmulas geométricas y tablas de materiales en módulos puros (sin dependencias visuales). Esto permite reutilizar exactamente el mismo motor de cálculo si mañana lanzas una versión web, una app móvil (iOS/Android) o una API para conectar con maquinaria CNC.  
* **Modelo de datos extensible para perfiles y geometrías:**  
  * *Hoy:* Arcos circulares divididos en piezas iguales (como en el boceto).  
  * *Mañana:* Espirales/helicoidales (pasamanos de escaleras), arcos rebajados (carpaneles), elipses, virolas cónicas y gestión de librerías de perfiles comerciales (tubo redondo, rectangular, vigas IPN/UPN, ángulos, pletinas) con sus momentos de inercia y límites de curvado mínimo para alertar si un perfil va a colapsar o arrugarse.  
* **Funcionamiento *Offline-First*:**  
  * En muchas naves industriales la cobertura móvil o el Wi-Fi fallan. Usa almacenamiento local (SQLite, IndexedDB o almacenamiento nativo) para que los cálculos, catálogos de materiales y proyectos guardados funcionen al 100% sin internet, sincronizando en la nube solo cuando haya conexión.

## **4\. Mantenibilidad y Calidad de Ingeniería**

En software industrial, un error de redondeo o un signo invertido cuesta dinero en chatarra y horas de máquina.

* **Precisión numérica:**  
  * Evita errores de punto flotante acumulativos trabajando siempre internamente en una unidad base (por ejemplo, milímetros con doble precisión) y aplicando el redondeo y la conversión de unidades únicamente en la capa de presentación.  
* **Batería de pruebas unitarias (*Unit Testing*) con casos reales de taller:**  
  * Crea pruebas automatizadas verificadas contra planos reales de calderería (por ejemplo: comprobar que al dividir un círculo de Ø1000 mm en 4 piezas iguales, cada cuerda dé exactamente $707.11\text{mm}$ y cada flecha $146.45\text{mm}$). Cada vez que agregues un nuevo tipo de perfil, los tests garantizarán que no rompiste los cálculos anteriores.  
* **Configuración desacoplada (Data-driven):**  
  * Guarda las propiedades de los materiales (límite elástico, módulo de Young, factores de *springback*) y los parámetros de las máquinas (distancia entre rodillos) en archivos estructurados (JSON o tablas de base de datos) en lugar de escribirlos dentro del código, facilitando añadir nuevas máquinas o aleaciones sin reprogramar.

A tener en cuenta: 

## **El Punto de Unión: Flujo de Datos entre Módulos**

El mayor valor comercial y técnico de unir ambas herramientas es evitar que el operario tenga que anotar medidas en un papel para pasarlas de una pantalla a otra.

* **Flujo Automático (Curvado $\rightarrow$ Optimización de Cortes):**  
  * En el módulo de **Curvado**, el usuario define el diámetro (ej. \$\\varnothing 2000\\text{ mm}\$), el perfil (ej. Tubo cuadrado $50\times 50\times 3\text{mm}$) y la división (ej. **4 piezas iguales** como en tu boceto).  
  * El motor calcula el **desarrollo lineal neto** de cada arco (sobre la fibra neutra) más el **margen de puntas rectas** (*flat ends*) que deja la roladora.  
  * Un botón de acción principal —**"Enviar a Optimizador de Cortes"**— inyecta directamente en tu aplicación existente una orden con: *Cantidad: 4 piezas*, *Longitud de corte: X mm* y *Material/Perfil*.  
* **Flujo Inverso (Aprovechamiento de Retales):**  
  * Si en tu app de cortes ya tienes un inventario de retales sobrantes de proyectos anteriores, el módulo de curvado puede consultar esos largos y sugerir en cuántas piezas dividir el círculo para aprovechar barras ya existentes en el taller sin comprar material nuevo.  
* **Construir el motor `bending.js` (o `.ts`) aislado:** Implementa primero las fórmulas de arco, cuerda, flecha, corrección por fibra neutra y puntas rectas, verificando los resultados con casos reales.  
* **Crear la vista visual (SVG) del módulo de curvado:** Renderiza dinámicamente el círculo y las divisiones según los inputs del usuario.  
* **Conectar el puente de datos:** Implementa el botón que transforma cada pieza curvada en una línea de requerimiento dentro del estado de tu optimizador de cortes actual.  
* 

