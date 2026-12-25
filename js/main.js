// Détection laser WebXR directe depuis la manette + surbrillance visuelle des pneus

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

// --- Utilitaire : appliquer / retirer une surbrillance bleue sur un objet 3D ---
function setHighlight(obj, active) {
    if (!obj) return;
    obj.traverse((child) => {
        if (child.isMesh && child.material) {
            if (child.userData.origEmissive === undefined) {
                child.userData.origEmissive = child.material.emissive
                    ? child.material.emissive.getHex()
                    : 0x000000;
                child.userData.origIntensity = child.material.emissiveIntensity || 0;
            }
            if (child.material.emissive) {
                child.material.emissive.setHex(active ? 0x0088ff : child.userData.origEmissive);
                child.material.emissiveIntensity = active ? 1.5 : child.userData.origIntensity;
            }
        }
    });
}

// --- Détection laser Three.js pur ---
f1Model.addEventListener('model-loaded', () => {
    const THREE = AFRAME.THREE;
    const modelObj = f1Model.getObject3D('mesh');
    if (!modelObj) return;

    const tireAvG = modelObj.getObjectByName('tireAvG');
    const tireArD = modelObj.getObjectByName('tireArD');
    const targets = [tireAvG, tireArD].filter(Boolean);

    const raycaster = new THREE.Raycaster();
    const origin = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const quat = new THREE.Quaternion();

    function testerLaser() {
        requestAnimationFrame(testerLaser);

        let hitName = null;

        for (const handEl of hands) {
            if (!handEl || !handEl.object3D) continue;

            // Récupération fiable de la position et de l'orientation monde de la manette
            handEl.object3D.getWorldPosition(origin);
            handEl.object3D.getWorldQuaternion(quat);
            direction.set(0, 0, -1).applyQuaternion(quat).normalize();

            raycaster.set(origin, direction);

            const hits = raycaster.intersectObjects(targets, true);
            if (hits.length > 0) {
                // On remonte pour identifier si c'est tireAvG ou tireArD
                let cur = hits[0].object;
                while (cur) {
                    if (cur === tireAvG) { hitName = 'tireAvG'; break; }
                    if (cur === tireArD) { hitName = 'tireArD'; break; }
                    cur = cur.parent;
                }
                if (hitName) break;
            }
        }

        // Action visuelle immédiate sur la roue pointée
        setHighlight(tireAvG, hitName === 'tireAvG');
        setHighlight(tireArD, hitName === 'tireArD');

        if (debugText) {
            if (hitName) {
                debugText.setAttribute('value', `TOUCHE : ${hitName}`);
            } else {
                debugText.setAttribute(
                    'value',
                    `Rien | AvG:${tireAvG ? 'OK' : 'X'} ArD:${tireArD ? 'OK' : 'X'}`
                );
            }
        }
    }

    testerLaser();
});