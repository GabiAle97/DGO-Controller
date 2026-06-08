// Esperar a que la página cargue por completo para inyectar el panel
setTimeout(() => {
    if (document.getElementById('dgo-custom-remoto')) return;

    const panel = document.createElement('div');
    panel.id = 'dgo-custom-remoto';
  
    const btnDown = document.createElement('button');
    btnDown.className = 'dgo-btn';
    btnDown.innerText = 'CH -';
    btnDown.onclick = () => cambiarCanal(-1);
  
    const btnUp = document.createElement('button');
    btnUp.className = 'dgo-btn';
    btnUp.innerText = 'CH +';
    btnUp.onclick = () => cambiarCanal(1);
  
    panel.appendChild(btnDown);
    panel.appendChild(btnUp);
    document.body.appendChild(panel);

    // Activar el "escuchador automático" para guardar canales en segundo plano
    iniciarObservadorDeCanales();
}, 5000);

// MEMORIA DE LA EXTENSIÓN: Guardamos los datos de los canales permanentemente aquí
let canalesGuardados = []; 
let indiceCanalActual = 0;

// FUNCIÓN CLAVE: Observa la página constantemente. Cuando abrís la lista, copia los canales "en memoria"
function iniciarObservadorDeCanales() {
    const observer = new MutationObserver(() => {
        // Buscamos los canales en el HTML actual
        const canalesEnPantalla = Array.from(document.querySelectorAll('[class*="channel" i], [class*="card" i], [role="button"]'))
                                       .filter(el => el.innerText && el.innerText.length > 0 && el.id !== 'dgo-custom-remoto');

        // Si la lista está abierta y encontramos canales, actualizamos nuestra memoria de canales
        if (canalesEnPantalla.length > 5) { // Ponemos > 5 para asegurarnos de que sea la grilla/lista real
            
            // Mapeamos los elementos para guardar una referencia que persista o sus selectores únicos
            canalesGuardados = canalesEnPantalla;

            // Intentamos sincronizar cuál es el canal que se está reproduciendo actualmente antes de que se cierre
            let activo = canalesEnPantalla.findIndex(c => {
                const html = c.innerHTML.toLowerCase();
                const clases = c.className.toLowerCase();
                return clases.includes('active') || clases.includes('playing') || clases.includes('selected') || 
                       c.getAttribute('aria-selected') === 'true' || html.includes('reproduciendo') || html.includes('viendo ahora');
            });
            
            if (activo !== -1) {
                indiceCanalActual = activo;
            }
        }
    });

    // Le decimos al observador que mire todo el cuerpo de la página por si aparece la lista
    observer.observe(document.body, { childList: true, subtree: true });
}

function cambiarCanal(direccion) {
    // Si nunca se abrió la lista, no tenemos canales guardados en la memoria
    if (canalesGuardados.length === 0) {
        alert("Por favor, abrí la barra de canales lateral UNA SOLA VEZ para que el control remoto memorice la guía.");
        return;
    }

    // Calcular el siguiente índice de forma cíclica
    let nuevoIndice = indiceCanalActual + direccion;
    if (nuevoIndice < 0) {
        nuevoIndice = canalesGuardados.length - 1;
    } else if (nuevoIndice >= canalesGuardados.length) {
        nuevoIndice = 0;
    }

    const canalObjetivo = canalesGuardados[nuevoIndice];

    if (canalObjetivo) {
        console.log("Cambiando al canal guardado número: " + nuevoIndice);
        
        // Ejecutamos el clic. Al estar guardado en memoria, JS mantiene la capacidad de hacerle click 
        // a nivel interno de la aplicación (React), incluso si visualmente desapareció de la pantalla.
        const clickTarget = canalObjetivo.querySelector('a, button') || canalObjetivo;
        clickTarget.click();

        // Actualizamos el índice en el que quedamos parados para la próxima pulsación
        indiceCanalActual = nuevoIndice;
    } else {
        // Fallback por si los elementos en memoria se corrompieron al cerrarse el menú
        alert("La lista se actualizó. Por favor, abrí el menú de canales un segundo.");
        canalesGuardados = []; // Reseteamos para forzar una nueva lectura limpia
    }
}