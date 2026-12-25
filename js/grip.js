// js/grip.js : Test de déplacement UNIQUEMENT sur le bouton témoin gripBtn

export function initGrip({ hands, debugText }) {
    if (!hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    const THREE = AFRAME.THREE;

    // Bouton témoin Grip (jaune = relâché, vert = appuyé)
    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.35');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.05');
    gripBtn.setAttribute('position', '0.45 1.65 -1.1');
    gripBtn.setAttribute('color', '#ffcc00');
    sceneEl.appendChild(gripBtn);

    let grabbingHand = null;
    const lastHandPos = new THREE.Vector3();
    const currentHandPos = new THREE.Vector3();
    const delta = new THREE.Vector3();

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;
            grabbingHand = handEl;

            handEl.object3D.getWorldPosition(lastHandPos);
            gripBtn.setAttribute('color', '#00cc44'); // VERT
            if (debugText) debugText.setAttribute('value', 'GRIP BOUTON : ACTIF');
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl) return;
            grabbingHand = null;

            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
            if (debugText) debugText.setAttribute('value', 'GRIP BOUTON : POSE');
        });
    });

    function updateGrab() {
        requestAnimationFrame(updateGrab);
        if (!grabbingHand) return;

        grabbingHand.object3D.getWorldPosition(currentHandPos);
        delta.subVectors(currentHandPos, lastHandPos);

        // Déplace le bouton témoin
        gripBtn.object3D.position.add(delta);
        lastHandPos.copy(currentHandPos);
    }

    updateGrab();
}