// js/grip.js : Test de déplacement de gripBtn avec attach() natif Three.js

export function initGrip({ hands, debugText }) {
    if (!hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    // Bouton témoin Grip (jaune = relâché, vert = appuyé)
    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.35');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.05');
    gripBtn.setAttribute('position', '0.45 1.65 -1.1');
    gripBtn.setAttribute('color', '#ffcc00');
    sceneEl.appendChild(gripBtn);

    let grabbingHand = null;

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;
            grabbingHand = handEl;

            handEl.object3D.updateMatrixWorld(true);
            gripBtn.object3D.updateMatrixWorld(true);
            handEl.object3D.attach(gripBtn.object3D);

            gripBtn.setAttribute('color', '#00cc44'); // VERT
            if (debugText) debugText.setAttribute('value', 'GRIP ATTACH : ACTIF');
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl) return;
            grabbingHand = null;

            sceneEl.object3D.updateMatrixWorld(true);
            sceneEl.object3D.attach(gripBtn.object3D);

            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
            if (debugText) debugText.setAttribute('value', 'GRIP ATTACH : POSE');
        });
    });
}