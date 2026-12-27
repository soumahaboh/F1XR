// js/main.js : Point d'entrée modulaire

import { initLaserDetection } from './laser.js';
import { initGrip } from './grip.js';
import { initInspect } from './inspect.js';
import { initCatalog } from './catalog.js';
import { initNetwork } from './network.js';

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

function refreshRaycasters() {
    hands.forEach((h) => {
        if (h && h.components && h.components.raycaster) {
            h.components.raycaster.refreshObjects();
        }
    });
}

// Au départ : la F1 et le panneau ne bloquent PAS le faisceau
if (f1Root) f1Root.classList.remove('cliquable');
if (f1Model) f1Model.classList.remove('cliquable');
if (infoPanel) infoPanel.classList.remove('cliquable');

// Crée un bouton toggle dans le dock en bas (accepte un ou plusieurs éléments)
function createDockToggleButton({ id, label, posX, targetEls, activeColor = '#38bdf8', defaultColor = '#1e293b' }) {
    const targets = (Array.isArray(targetEls) ? targetEls : [targetEls]).filter(Boolean);
    if (!mainDock || targets.length === 0) return null;

    const btn = document.createElement('a-entity');
    btn.setAttribute('id', id);
    btn.setAttribute('position', `${posX} 0 0.02`);
    btn.classList.add('cliquable');

    const bg = document.createElement('a-plane');
    bg.setAttribute('width', '0.26');
    bg.setAttribute('height', '0.075');
    bg.setAttribute('color', defaultColor);
    bg.setAttribute('material', 'opacity: 0.85; transparent: true;');
    bg.classList.add('cliquable');
    btn.appendChild(bg);

    const text = document.createElement('a-text');
    text.setAttribute('value', label);
    text.setAttribute('align', 'center');
    text.setAttribute('color', '#ffffff');
    text.setAttribute('width', '0.9');
    text.setAttribute('position', '0 0 0.01');
    btn.appendChild(text);

    let isActive = false;

    btn.addEventListener('click', () => {
        isActive = !isActive;

        targets.forEach((el) => {
            if (isActive) el.classList.add('cliquable');
            else el.classList.remove('cliquable');
        });

        bg.setAttribute('color', isActive ? activeColor : defaultColor);
        if (debugText) {
            debugText.setAttribute('value', isActive ? `${label} : ACTIF (Grip pour deplacer)` : `${label} : VERROUILLE`);
        }

        refreshRaycasters();
    });

    mainDock.appendChild(btn);
    return btn;
}

// Bouton PASSER EN AR (Passthrough)
if (btnArTop && sceneEl) {
    btnArTop.addEventListener('click', () => sceneEl.enterAR());
}

// Module Inspection
const inspectApi = initInspect({ sceneEl, f1Root, f1Model, infoPanel, btnBack, debugText });

// Module Constellation / Network Q&A derrière la F1
initNetwork({
    sceneEl,
    jsonPath: 'data/f1.json',
    onSelectNode: ({ type, text, index }) => {
        if (debugText) {
            const label = type === 'question' ? 'QUESTION' : 'REPONSE';
            debugText.setAttribute('value', `${label} ${index + 1} : ${text}`);
        }
    }
});

// Boutons toggle ajoutés directement dans le dock en bas
createDockToggleButton({
    id: 'btn-move-f1',
    label: 'Move F1',
    posX: -0.32,
    targetEls: [f1Root, f1Model] // Inclut f1Model pour que le faisceau touche le mesh 3D
});

createDockToggleButton({
    id: 'btn-move-panel',
    label: 'Move Panel',
    posX: 0.32,
    targetEls: [infoPanel]
});

// Objets déplaçables au Grip (uniquement actifs quand ils ont la classe .cliquable)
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
refreshRaycasters();