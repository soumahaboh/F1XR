// js/main.js : Point d'entrée modulaire

import { initLaserDetection } from './laser.js';

const sceneEl = document.querySelector('a-scene');
const btnArTop = document.getElementById('btn-ar-top');
const f1Model = document.getElementById('f1-model');
const debugText = document.getElementById('debug-text');

// Bouton PASSER EN AR (Passthrough)
if (btnArTop && sceneEl) {
    btnArTop.addEventListener('click', () => sceneEl.enterAR());
}

// Appel du module de détection laser
initLaserDetection({ sceneEl, f1Model, debugText });