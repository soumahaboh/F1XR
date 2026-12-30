// js/main.js : Point d'entrée modulaire

import { initLaserDetection } from './laser.js';
import { initGrip } from './grip.js';
import { initInspect } from './inspect.js';
import { initQaMenu } from './qaMenu.js?v=5';
import { getPassthroughLevel, applyPassthroughLevel } from '../../share/passthroughSlider.js?v=1';
const sceneEl = document.querySelector('a-scene');
const btnArTop = document.getElementById('btn-ar-top');
const f1Root = document.getElementById('f1-root');
const f1Assemblee = document.getElementById('f1-assemblee');
const f1Eclatee = document.getElementById('f1-eclatee');
const infoPanel = document.getElementById('info-panel');
const debugText = document.getElementById('debug-text');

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

// Au départ : la F1 et le panneau ne bloquent PAS le faisceau
if (f1Root) f1Root.classList.remove('cliquable');
if (f1Assemblee) f1Assemblee.classList.remove('cliquable');
if (f1Eclatee) f1Eclatee.classList.remove('cliquable');
if (infoPanel) infoPanel.classList.remove('cliquable');

// Bouton PASSER EN AR (Passthrough)
if (btnArTop && sceneEl) {
    btnArTop.addEventListener('click', () => sceneEl.enterAR());
}

// Module Inspection
const inspectApi = initInspect({ sceneEl, f1Root, f1Model: f1Assemblee, infoPanel, debugText });

// Menu Q&A / Formula 1 Archive (contient le bouton EXPLODE VIEW)
initQaMenu({ sceneEl });

// Objets déplaçables au Grip
const draggableTargets = [
    f1Root,
    infoPanel,
    inspectApi && inspectApi.inspectRoot,
    inspectApi && inspectApi.partInfoPanel
].filter(Boolean);

// Modules (initCatalog retiré pour supprimer les 4 pièces flottantes)
initLaserDetection({ sceneEl, f1Model: f1Assemblee, debugText });
initGrip({ targets: draggableTargets, hands, debugText });
refreshRaycasters();