// js/mainF1.js : Point d'entrée modulaire du module F1

import { initF1Menu } from './f1Menu.js';
import { getPassthroughLevel, applyPassthroughLevel } from '../../share/passthroughSlider.js?v=1';

const sceneEl = document.querySelector('a-scene');
const btnArTop = document.getElementById('btn-ar-top');
const f1Root = document.getElementById('f1-root');
const f1Assemblee = document.getElementById('f1-assemblee');
const f1Eclatee = document.getElementById('f1-eclatee');

// Applique immédiatement le niveau de passthrough réglé depuis Home
applyPassthroughLevel(getPassthroughLevel(0.95));

const hands = [
    document.getElementById('hand-right'),
    document.getElementById('hand-left')
].filter(Boolean);

function refreshRaycasters() {
    hands.forEach((h) => {
        if (h && h.components && h.components.raycaster) {
            h.components.raycaster.refreshObjects();
        }
    });
}

// Au départ : la F1 ne bloque PAS le faisceau
if (f1Root) f1Root.classList.remove('cliquable');
if (f1Assemblee) f1Assemblee.classList.remove('cliquable');
if (f1Eclatee) f1Eclatee.classList.remove('cliquable');

// Bouton PASSER EN AR (Passthrough)
if (btnArTop && sceneEl) {
    btnArTop.addEventListener('click', () => sceneEl.enterAR());
}

// Menu principal F1 (MODE SELECT) — on garde la référence pour appeler open()/close()
const f1MenuApi = initF1Menu({ sceneEl });

// Gestion du retour Home et de la réouverture F1 en mode SPA (sans couper le passthrough)
window.addEventListener('hub:return-home', () => {
    if (f1MenuApi && typeof f1MenuApi.close === 'function') {
        f1MenuApi.close();
    } else {
        const f1MenuEl = document.getElementById('f1-menu');
        if (f1MenuEl) f1MenuEl.setAttribute('visible', 'false');
    }
    refreshRaycasters();
});

window.addEventListener('hub:open-module', (evt) => {
    const item = evt.detail && evt.detail.item;
    if (item && item.url && (item.url.includes('f1') || item.url.includes('F1XR'))) {
        if (f1MenuApi && typeof f1MenuApi.open === 'function') {
            f1MenuApi.open();
        } else {
            const f1MenuEl = document.getElementById('f1-menu');
            if (f1MenuEl) f1MenuEl.setAttribute('visible', 'true');
        }
        refreshRaycasters();
    }
});

refreshRaycasters();