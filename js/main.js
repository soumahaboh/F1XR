// Orchestrateur principal — Détection laser avec le vrai rayon Quest 3

const sceneEl = document.querySelector('a-scene');
const btnArTop = document.getElementById('btn-ar-top');
const btnMinus = document.getElementById('btn-minus');
const btnPlus = document.getElementById('btn-plus');
const f1Root = document.getElementById('f1-root');
const f1Model = document.getElementById('f1-model');
const debugText = document.getElementById('debug-text');

const hands = [
    document.getElementById('hand-right'),
    document.getElementById('hand-left')
];

// --- Bouton PASSER EN AR ---
if (btnArTop && sceneEl) {
    btnArTop.addEventListener('click', () => {
        sceneEl.enterVR();
    });
}

// --- Zoom + / - ---
let currentScale = 0.15;
if (btnMinus) {
    btnMinus.addEventListener('click', () => {
        currentScale = Math.max(0.05, currentScale - 0.03);
        f1Root.setAttribute('scale', `${currentScale} ${currentScale} ${currentScale}`);
    });
}
if (btnPlus) {
    btnPlus.addEventListener('click', () => {
        currentScale = Math.min(0.6, currentScale + 0.03);
        f1Root.setAttribute('scale', `${currentScale} ${currentScale} ${currentScale}`);
    });
}

// --- Détection laser Three.js pur utilisant le vrai rayon des manettes ---
f1Model.addEventListener('model-loaded', () => {
    const THREE = AFRAME.THREE;
    const modelObj = f1Model.getObject3D('mesh');
    if (!modelObj) return;

    const tireAvG = modelObj.getObjectByName('tireAvG');
    const tireArD = modelObj.getObjectByName('tireArD');

    const raycaster = new THREE.Raycaster();

    function testerLaserThreeJS() {
        requestAnimationFrame(testerLaserThreeJS);
        if (!debugText) return;

        let texte = `Aucune piece | AvG:${tireAvG ? 'OK' : 'X'} ArD:${tireArD ? 'OK' : 'X'}`;

        for (const handEl of hands) {
            const rComp = handEl && handEl.components && handEl.components.raycaster;
            if (!rComp || !rComp.raycaster) continue;

            // On copie la trajectoire exacte du laser blanc affiché dans le Quest 3
            raycaster.ray.copy(rComp.raycaster.ray);

            // Test direct sur les deux pneus (avec leurs sous-maillages)
            if (tireAvG && raycaster.intersectObject(tireAvG, true).length > 0) {
                texte = 'DETECTE : tireAvG (Avant Gauche)';
                break;
            }
            if (tireArD && raycaster.intersectObject(tireArD, true).length > 0) {
                texte = 'DETECTE : tireArD (Arriere Droite)';
                break;
            }
        }

        debugText.setAttribute('value', texte);
    }

    testerLaserThreeJS();
});