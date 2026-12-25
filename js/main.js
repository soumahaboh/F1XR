// Version vanille : UNIQUEMENT tireAvG

const sceneEl = document.querySelector('a-scene');
const btnArTop = document.getElementById('btn-ar-top');
const f1Model = document.getElementById('f1-model');
const debugText = document.getElementById('debug-text');

// Bouton PASSER EN AR
if (btnArTop && sceneEl) {
    //btnArTop.addEventListener('click', () => sceneEl.enterVR());
    btnArTop.addEventListener('click', () => sceneEl.enterAR());
}

// Bouton témoin (ROUGE par défaut)
const statusBtn = document.createElement('a-box');
statusBtn.setAttribute('width', '0.35');
statusBtn.setAttribute('height', '0.18');
statusBtn.setAttribute('depth', '0.05');
statusBtn.setAttribute('position', '0 1.65 -1.1');
statusBtn.setAttribute('color', '#ff0000');
sceneEl.appendChild(statusBtn);

// On rend la F1 cliquable
f1Model.classList.add('clickable');

// Détection UNIQUEMENT de tireAvG
f1Model.addEventListener('raycaster-intersected', (evt) => {
    const hit = evt.detail.el.components.raycaster.getIntersection(f1Model);
    if (!hit) return;

    let cur = hit.object;
    let estTireAvG = false;

    while (cur) {
        if (cur.name === 'tireAvG') {
            estTireAvG = true;
            break;
        }
        cur = cur.parent;
    }

    if (estTireAvG) {
        statusBtn.setAttribute('color', '#0066ff'); // BLEU
        if (debugText) debugText.setAttribute('value', 'tireAvG OK');
    } else {
        statusBtn.setAttribute('color', '#ff0000'); // ROUGE
        if (debugText) debugText.setAttribute('value', hit.object.name || 'autre');
    }
});

f1Model.addEventListener('raycaster-intersected-cleared', () => {
    statusBtn.setAttribute('color', '#ff0000'); // ROUGE
    if (debugText) debugText.setAttribute('value', 'rien');
});