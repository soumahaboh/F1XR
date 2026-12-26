// js/grip.js : Attraper et déplacer toute la F1 (f1-root) avec Object3D.attach()

export function initGrip({ f1Root, hands, debugText }) {
    if (!f1Root || !hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    // Bouton témoin Grip (JAUNE = relâché, VERT = F1 attachée)
    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.18');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.18');
    gripBtn.setAttribute('position', '0.45 1.65 -1.1');
    gripBtn.setAttribute('color', '#ffcc00');
    sceneEl.appendChild(gripBtn);

    let grabbingHand = null;

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;
            grabbingHand = handEl;

            // On synchronise les matrices mondiales (doc Three.js Object3D)
            handEl.object3D.updateMatrixWorld(true);
            f1Root.object3D.updateMatrixWorld(true);

            // Attache native Three.js : la F1 suit position + rotation de la main
            handEl.object3D.attach(f1Root.object3D);

            gripBtn.setAttribute('color', '#00cc44'); // VERT
            if (debugText) debugText.setAttribute('value', 'F1 ATTACHEE (GRIP)');
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl) return;
            grabbingHand = null;

            // On resynchronise et on re-attache la F1 à la scène
            sceneEl.object3D.updateMatrixWorld(true);
            f1Root.object3D.updateMatrixWorld(true);
            sceneEl.object3D.attach(f1Root.object3D);

            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
            if (debugText) debugText.setAttribute('value', 'F1 POSEE');
        });
    });
}