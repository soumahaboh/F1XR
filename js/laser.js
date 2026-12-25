// js/laser.js : Détection des pièces de la F1 via le raycaster natif A-Frame

export function initLaserDetection({ sceneEl, f1Model, debugText }) {
    if (!sceneEl || !f1Model) return;

    // Bouton témoin (ROUGE ailleurs, BLEU sur tireAvG)
    const statusBtn = document.createElement('a-box');
    statusBtn.setAttribute('width', '0.35');
    statusBtn.setAttribute('height', '0.18');
    statusBtn.setAttribute('depth', '0.05');
    statusBtn.setAttribute('position', '0 1.65 -1.1');
    statusBtn.setAttribute('color', '#ff0000');
    sceneEl.appendChild(statusBtn);

    // Rendre la F1 entière cliquable
    f1Model.classList.add('clickable');

    // Détection de chaque pièce touchée
    f1Model.addEventListener('raycaster-intersected', (evt) => {
        const raycaster = evt.detail.el.components.raycaster;
        if (!raycaster) return;

        const hit = raycaster.getIntersection(f1Model);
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
            statusBtn.setAttribute('color', '#0066ff');
            if (debugText) debugText.setAttribute('value', 'tireAvG OK');
        } else {
            statusBtn.setAttribute('color', '#ff0000');
            if (debugText) debugText.setAttribute('value', hit.object.name || 'autre');
        }
    });

    f1Model.addEventListener('raycaster-intersected-cleared', () => {
        statusBtn.setAttribute('color', '#ff0000');
        if (debugText) debugText.setAttribute('value', 'rien');
    });
}