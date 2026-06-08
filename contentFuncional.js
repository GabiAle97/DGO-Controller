// RESPALDO DE MEMORIA: Mantiene el hilo de los canales
let indiceRespaldo = parseInt(localStorage.getItem('dgo_canal_index'), 10) || 0;

// Escuchador global para capturar tus clics manuales en la lista
document.addEventListener('click', (e) => {
    const contenedorCanal = e.target.closest('[class*="channel" i], [class*="card" i], [role="button"]');
    if (contenedorCanal && !contenedorCanal.id.includes('dgo-custom-remoto')) {
        const todos = Array.from(document.querySelectorAll('[class*="channel" i], [class*="card" i]'))
                           .filter(el => el.innerText && el.innerText.trim().length > 2 && el.getBoundingClientRect().width > 0);
        const idx = todos.indexOf(contenedorCanal);
        if (idx !== -1) {
            indiceRespaldo = idx;
            localStorage.setItem('dgo_canal_index', indiceRespaldo);
        }
    }
}, true);

// Inyectar el panel flotante
setTimeout(() => {
    if (document.getElementById('dgo-custom-remoto')) return;

    const panel = document.createElement('div');
    panel.id = 'dgo-custom-remoto';
  
    const btnDown = document.createElement('button');
    btnDown.className = 'dgo-btn';
    btnDown.innerText = 'CH -';
    btnDown.onclick = () => cambiarCanalMaestro(-1);
  
    const btnUp = document.createElement('button');
    btnUp.className = 'dgo-btn';
    btnUp.innerText = 'CH +';
    btnUp.onclick = () => cambiarCanalMaestro(1);
  
    panel.appendChild(btnDown);
    panel.appendChild(btnUp);
    document.body.appendChild(panel);
}, 4000);

// FUNCIÓN DE ESPERA DEFINITIVA: Solo acepta canales visibles Y CON TEXTO REAL CARGADO
function forzarCargaCanales() {
    return new Promise((resolve) => {
        let intentos = 0;
        const maxIntentos = 120; // Hasta 3.6 segundos de margen de carga
        
        const intervalo = setInterval(() => {
            const lista = Array.from(document.querySelectorAll('[class*="channel" i], [class*="card" i], [role="button"]'))
                               .filter(el => {
                                   const rect = el.getBoundingClientRect();
                                   const tieneTextoReal = el.innerText && el.innerText.trim().length > 2;
                                   // CLAVE: No contar el propio control remoto, exigir tamaño > 0 y exigir que ya tenga texto cargado
                                   return el.id !== 'dgo-custom-remoto' && rect.width > 0 && tieneTextoReal;
                               });
            intentos++;
            
            // Si ya hay canales reales y con información en la pantalla, avanzamos de inmediato
            if (lista.length > 3) { 
                clearInterval(intervalo);
                resolve(lista);
            } else if (intentos >= maxIntentos) {
                clearInterval(intervalo);
                resolve(lista);
            }
        }, 30);
    });
}

async function cambiarCanalMaestro(direccion) {
    const botonAbrirGuia = document.querySelector(
        '[class*="burger" i], [class*="menu" i], [class*="sidebar" i] button, [aria-label*="guia" i], [aria-label*="canales" i], [class*="Guide" i]'
    );

    // Buscamos canales visibles y con texto actual
    let canales = Array.from(document.querySelectorAll('[class*="channel" i], [class*="card" i]'))
                       .filter(el => el.innerText && el.innerText.trim().length > 2 && el.getBoundingClientRect().width > 0);

    // Si la lista está cerrada (o vacía de datos), abrimos la guía y esperamos el render completo
    if (canales.length <= 3 && botonAbrirGuia) {
        botonAbrirGuia.click();
        canales = await forzarCargaCanales();
        // Mini pausa extra de 50ms para asegurar que los manejadores de eventos de React se acoplen al HTML
        await new Promise(r => setTimeout(r, 50));
    }

    if (canales.length === 0) return;

    // Intentar detectar cuál está activo en vivo entre los canales reales
    let indiceActivo = canales.findIndex(c => {
        const html = c.innerHTML.toLowerCase();
        const clases = c.className.toLowerCase();
        return clases.includes('active') || clases.includes('playing') || clases.includes('selected') || 
               clases.includes('current') || c.getAttribute('aria-selected') === 'true' || 
               html.includes('reproduciendo') || html.includes('viendo ahora');
    });

    if (indiceActivo !== -1) {
        indiceRespaldo = indiceActivo;
    }

    // Calcular el próximo índice de forma cíclica
    let nuevoIndice = indiceRespaldo + direccion;
    if (nuevoIndice < 0) nuevoIndice = canales.length - 1;
    if (nuevoIndice >= canales.length) nuevoIndice = 0;

    indiceRespaldo = nuevoIndice;
    localStorage.setItem('dgo_canal_index', indiceRespaldo);

    const canalObjetivo = canales[nuevoIndice];

    if (canalObjetivo) {
        canalObjetivo.scrollIntoView({ block: 'center', behavior: 'auto' });

        // Coordenadas del canal real con datos
        const rect = canalObjetivo.getBoundingClientRect();
        const x = rect.left + (rect.width / 2);
        const y = rect.top + (rect.height / 2);
        const opciones = { clientX: x, clientY: y, bubbles: true, cancelable: true, view: window };

        // Lanzamos la ráfaga de clics
        canalObjetivo.dispatchEvent(new MouseEvent('mousedown', opciones));
        canalObjetivo.dispatchEvent(new MouseEvent('mouseup', opciones));
        
        const clickTarget = canalObjetivo.querySelector('a, button') || canalObjetivo;
        clickTarget.click();
    }
}