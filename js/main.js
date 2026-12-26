// js/main.js : Point d'entrée modulaire

import { initLaserDetection } from './laser.js';
import { initGrip } from './grip.js';
import { initInspect } from './inspect.js';
import { initCatalog } from './catalog.js';

const sceneEl = document.querySelector('a-scene');
const btnArTop = document.getElementById('btn-ar-top');
const btnBack = document.getElementById('btn-back');
const f1Root = document.getElementById('f1-root');
const f1Model = document.getElementById('f1-model');
const infoPanel = document.getElementById('info-panel');
const mainDock = document.getElementById('main-dock');
const debugText = document.getElementById('debug-text');

const hands = [
    document.getElementById('hand-right'),
    document.getElementById('hand-left')
].filter(Boolean);

// Bouton PASSER EN AR (Passthrough)
if (btnArTop && sceneEl) {
    btnArTop.addEventListener('click', () => sceneEl.enterAR());
}

// Module Inspection (clic pièce -> isolation + fiche + Retour)
const inspectApi = initInspect({ sceneEl, f1Root, f1Model, infoPanel, btnBack, debugText });

// Liste des objets déplaçables au Grip uniquement quand on les pointe
const draggableTargets = [
    f1Root,
    infoPanel,
    mainDock,
    inspectApi && inspectApi.inspectRoot,
    inspectApi && inspectApi.partInfoPanel
].filter(Boolean);

// Modules
initLaserDetection({ sceneEl, f1Model, debugText });
initGrip({ targets: draggableTargets, hands, debugText });
initCatalog();