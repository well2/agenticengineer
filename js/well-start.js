/* Start the decorative 3D model when its controls are in view, without moving focus. */
const mount = document.getElementById('wellModel');
const figure = mount?.closest?.('.hero-well');
const status = document.getElementById('wellLoadStatus');
const english = document.documentElement.lang === 'en';
const saveData = navigator.connection?.saveData;
const messages = english
    ? {
        loading: 'Loading the interactive well…',
        error: 'The 3D model could not load. You can explore Forge below.',
        saveData: 'Data Saver is on, so the 3D model is paused. You can explore Forge below.',
    }
    : {
        loading: 'Načítám interaktivní studnu…',
        error: '3D model se nepodařilo načíst. Forge si můžete prohlédnout níže.',
        saveData: 'Je zapnutá úspora dat, proto se 3D model nenačítá. Forge si můžete prohlédnout níže.',
    };
// Both halves of Three.js are requested together with the model code. Discovering them one
// import at a time is what delays the model most on a slow connection.
const ENGINE_MODULES = ['../vendor/three/three.module.min.js', '../vendor/three/three.core.min.js'];
const CONTROL_THRESHOLD = 0.65;
let observer;
let requested = false;
let initialized = false;
let ready = false;
let active = true;
let suspended = false;
let frame = 0;
let model;

function report(message) {
    if (status) status.textContent = message;
}

// Without the model, the reserved canvas area collapses to a compact static mark.
function showStatic() {
    figure?.classList.add('is-static');
}

function onError() {
    if (!active) return;
    report(messages.error);
    mount.setAttribute('aria-busy', 'false');
    showStatic();
}

async function initializeModel() {
    if (!active || suspended || initialized || !model) return;
    initialized = true;
    try {
        await model.initialize({
            onReady() {
                if (!active || ready) return;
                ready = true;
                mount.setAttribute('aria-busy', 'false');
                report('');
            },
            onError,
        });
    } catch {
        onError();
    }
}

function preloadEngine() {
    try {
        if (!('WebGL2RenderingContext' in window) || typeof import.meta.resolve !== 'function') return;
        for (const specifier of ENGINE_MODULES) {
            const link = document.createElement('link');
            link.rel = 'modulepreload';
            link.href = import.meta.resolve(specifier);
            document.head.append(link);
        }
    } catch {
        // Preloading is an optimization; the model still loads through its own imports.
    }
}

async function start() {
    if (requested || !active || suspended) return;
    requested = true;
    mount.setAttribute('aria-busy', 'true');
    report(messages.loading);
    preloadEngine();
    try {
        model = await import('./well-3d.js');
        await initializeModel();
    } catch {
        onError();
    }
}

function stopWatching() {
    observer?.disconnect();
    observer = undefined;
    figure?.removeEventListener('focusin', schedule);
    figure?.removeEventListener('pointerdown', schedule);
}

function schedule() {
    if (frame || requested || !active || suspended || saveData) return;
    stopWatching();
    frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
            frame = 0;
            return start();
        });
    });
}

function watchStage() {
    if (observer || frame || requested || !active || suspended || saveData) return;
    if (!window.IntersectionObserver) return schedule();
    try {
        observer = new window.IntersectionObserver((entries, source) => {
            if (source !== observer) return;
            const entry = entries[entries.length - 1];
            // In landscape the viewport itself may be shorter than the control area.
            const shortViewport = entry.rootBounds && entry.rootBounds.height <= entry.boundingClientRect.height * CONTROL_THRESHOLD;
            if (entry.isIntersecting && (shortViewport || entry.intersectionRatio >= CONTROL_THRESHOLD)) schedule();
        }, { threshold: [0, CONTROL_THRESHOLD] });
        observer.observe(mount);
        figure?.addEventListener('focusin', schedule);
        figure?.addEventListener('pointerdown', schedule);
    } catch {
        schedule();
    }
}

if (mount) {
    if (saveData) { report(messages.saveData); showStatic(); }
    else watchStage();
    window.addEventListener('pagehide', (event) => {
        stopWatching();
        cancelAnimationFrame(frame);
        frame = 0;
        suspended = true;
        if (!event.persisted) active = false;
    });
    window.addEventListener('pageshow', () => {
        if (!active) return;
        suspended = false;
        if (model) initializeModel();
        else watchStage();
    });
}
