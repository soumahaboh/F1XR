// js/main.js : Point d'entrée modulaire

import { initLaserDetection } from './laser.js';
import { initGrip } from './grip.js';
import { initCatalog } from './catalog.js';

const sceneEl = document.querySelector('a-scene');
const btnArTop = document.getElementById('btn-ar-top');
const f1Root = document.getElementById('f1-root');
const f1Model = document.getElementById('f1-model');
const debugText = document.getElementById('debug-text');

const hands = [
    document.getElementById('hand-right'),
    document.getElementById('hand-left')
].filter(Boolean);

// Bouton PASSER EN AR (Passthrough)
if (btnArTop && sceneEl) {
    btnArTop.addEventListener('click', () => sceneEl.enterAR());
}

// Modules
initLaserDetection({ sceneEl, f1Model, debugText });
initGrip({ f1Root, hands, debugText });
initCatalog();