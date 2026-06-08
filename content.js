let canales = [];
let canalPendiente = 0;
let cambiandoCanal = false;
let inputCanal = '';
let timeoutInputCanal = null;
let volumenTimer = null;
let volumenInterval = null;
// 👇 ACA se define el indicador
const indicador = document.createElement('div');

Object.assign(indicador.style, {
    position: 'fixed',
    top: '20px',
    right: '20px',
    zIndex: '999999',
    background: 'rgba(0,0,0,0.7)',
    color: 'white',
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '45px',
    fontWeight: 'bold',
    fontFamily: 'monospace',
    pointerEvents: 'none',
    opacity: '0',
    transition: 'opacity 0.2s ease'
});

document.body.appendChild(indicador);



async function cambiarCanalPr(direccion) {

    canalPendiente += direccion;

    if (cambiandoCanal) {
        return;
    }

    cambiandoCanal = true;

    while (canalPendiente !== 0) {

        const paso = canalPendiente > 0 ? 1 : -1;

        canalPendiente -= paso;

        await cambiarCanal(paso);

        await new Promise(r =>
            setTimeout(r, 1200)
        );
    }

    cambiandoCanal = false;
}

function obtenerNumeroCanal(destino) {
    destino = destino.replace("CH010000000", "")
    return destino;
}

function mostrarCanal(destino) {
    indicador.textContent = obtenerNumeroCanal(destino);
    indicador.style.opacity = '1';

    clearTimeout(indicador._t);

    indicador._t = setTimeout(() => {
        indicador.style.opacity = '0';
        inputCanal = '';
    }, 1500);
}

function obtenerVideo() {
    return document.getElementById('shaka-player-video');
}

function cambiarVolumen(delta) {
    const video = obtenerVideo();

    if (!video) {
        return;
    }

    video.volume = Math.max(
        0,
        Math.min(1, video.volume + delta)
    );

    mostrarVolumen(video.volume);
}

function iniciarCambioContinuoVolumen(delta) {

    if (volumenTimer || volumenInterval) {
        return;
    }

    // Primer cambio inmediato
    cambiarVolumen(delta);

    // Espera 500ms antes de repetir
    volumenTimer = setTimeout(() => {

        volumenInterval = setInterval(() => {
            cambiarVolumen(delta*2);
        }, 100);
    }, 500);
}

function detenerCambioContinuoVolumen() {

    clearTimeout(volumenTimer);
    clearInterval(volumenInterval);

    volumenTimer = null;
    volumenInterval = null;
}

function mostrarVolumen(vol) {
    indicador.textContent =
        `VOL ${Math.round(vol * 100)}%`;

    indicador.style.color = 'white';
    indicador.style.opacity = '1';

    clearTimeout(indicador._t);

    indicador._t = setTimeout(() => {
        indicador.style.opacity = '0';
    }, 1000);
}

function toggleMute() {
    const video = obtenerVideo();

    if (!video) {
        return;
    }

    video.muted = !video.muted;

    indicador.textContent =
        video.muted ? 'MUTE' : `VOL ${Math.round(video.volume * 100)}%`;

    indicador.style.opacity = '1';

    clearTimeout(indicador._t);

    indicador._t = setTimeout(() => {
        indicador.style.opacity = '0';
    }, 1000);
}

async function cargarCanales() {
    if (canales.length > 0) {
        return;
    }

    try {
        const response = await fetch(
            chrome.runtime.getURL('list.ch')
        );

        const texto = await response.text();

        canales = texto
            .split('\n')
            .map(x => x.trim())
            .filter(Boolean)
            .map(x => {
                const partes = x.split('/');
                return partes[partes.length - 1];
            });

        console.log(
            `[DGO Remote] ${canales.length} canales cargados`
        );
    } catch (e) {
        console.error(
            '[DGO Remote] Error cargando canales',
            e
        );
    }
}

function obtenerCanalActual() {
    const match = location.pathname.match(/CH\d+/);
    return match ? match[0] : null;
}

async function cambiarCanal(direccion) {
    await cargarCanales();

    if (canales.length === 0) {
        console.error('[DGO Remote] Lista vacía');
        return;
    }

    const actual = obtenerCanalActual();

    console.log('Canal actual:', actual);
    

    let indice = canales.indexOf(actual);

    console.log('Indice actual:', indice);

    if (indice === -1) {
        console.error(
            '[DGO Remote] Canal actual no encontrado'
        );
        return;
    }

    let nuevoIndice = indice + direccion;

    if (nuevoIndice < 0) {
        nuevoIndice = canales.length - 1;
    }

    if (nuevoIndice >= canales.length) {
        nuevoIndice = 0;
    }

    const destino = canales[nuevoIndice];

    console.log(
        `[DGO Remote] ${actual} -> ${destino}`
    );

    // Navegación directa
    history.pushState(
        {},
        '',
        `/player/live/${destino}`
    );
    
    window.dispatchEvent(
        new PopStateEvent('popstate')
    );
    indicador.style.color = 'white';
    mostrarCanal(destino);
}

function irACanalPorNumero(numero) {

    const destino = 'CH010000000' + numero.padStart(4, '0');

    const existe = canales.includes(destino);

    if (!existe) {
        console.warn('[DGO Remote] Canal no existe:', destino);
        indicador.style.color = 'red';
        return;
    }

    history.pushState(
        {},
        '',
        `/player/live/${destino}`
    );

    window.dispatchEvent(
        new PopStateEvent('popstate')
    );

    mostrarCanal(destino);
}

function crearBoton(texto, onClick) {
    const btn = document.createElement('button');

    btn.textContent = texto;

    btn.addEventListener('click', onClick);

    return btn;
}

function crearPanel() {
    if (
        document.getElementById('dgo-custom-remoto')
    ) {
        return;
    }

    const panel = document.createElement('div');
    panel.id = 'dgo-custom-remoto';

    const btnMenos = crearBoton(
        'CH -',
        () => cambiarCanal(-1)
    );

    const btnMas = crearBoton(
        'CH +',
        () => cambiarCanal(1)
    );

    panel.appendChild(btnMenos);
    panel.appendChild(btnMas);

    document.body.appendChild(panel);

    console.log('[DGO Remote] Panel creado');
}

(async () => {
    await cargarCanales();

    if (
        location.pathname.startsWith('/player/live/')
    ) {
        crearPanel();
    }
})();

document.addEventListener('keydown', (event) => {

    if (event.repeat) {
        return;
    }

    const tag = document.activeElement?.tagName;

    if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        document.activeElement?.isContentEditable
    ) {
        return;
    }

    if (event.key === 'ArrowUp') {
        indicador.style.color = 'white';
        event.preventDefault();
        cambiarCanalPr(1);
    }

    if (event.key === 'ArrowDown') {
        indicador.style.color = 'white';
        event.preventDefault();
        cambiarCanalPr(-1);
    }

    if (/^[0-9]$/.test(event.key)) {
        indicador.style.color = 'white';
        inputCanal += event.key;
    
        console.log('[DGO Remote] Input:', inputCanal);
        mostrarCanal(inputCanal);
        clearTimeout(timeoutInputCanal);
    
        timeoutInputCanal = setTimeout(() => {
    
            irACanalPorNumero(inputCanal);
    
            inputCanal = '';
    
        }, 1000);
    }

    if (event.key === 'ArrowRight') {
        event.preventDefault();
        iniciarCambioContinuoVolumen(0.05);
    }

    if (event.key === 'ArrowLeft') {
        event.preventDefault();
        iniciarCambioContinuoVolumen(-0.05);
    }
    
    if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        toggleMute();
    }
});

document.addEventListener('keyup', (event) => {

    if (
        event.key === 'ArrowRight' ||
        event.key === 'ArrowLeft'
    ) {
        detenerCambioContinuoVolumen();
    }
});
