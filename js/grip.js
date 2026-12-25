// js/grip.js : Déplacement direct de la F1 (VERT = appuyé, JAUNE = relâché)

export function initGrip({ f1Root, hands, debugText }) {
    if (!f1Root || !hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    const THREE = AFRAME.THREE;

    // Bouton témoin Grip
    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.35');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.05');
    gripBtn.setAttribute('position', '0.45 1.65 -1.1');
    gripBtn.setAttribute('color', '#ffcc00'); // JAUNE (relâché)
    sceneEl.appendChild(gripBtn);

    let grabbingHand = null;
    const lastHandPos = new THREE.Vector3();
    const currentHandPos = new THREE.Vector3();
    const delta = new THREE.Vector3();

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;
            grabbingHand = handEl;

            // Mémorise la position de départ de la main
            handEl.object3D.getWorldPosition(lastHandPos);

            gripBtn.setAttribute('color', '#00cc44'); // VERT
            if (debugText) debugText.setAttribute('value', 'GRIP : ACTIF');
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl) return;
            grabbingHand = null;

            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
            if (debugText) debugText.setAttribute('value', 'GRIP : POSE');
        });
    });

    // Boucle fluide : applique le mouvement exact de la main à f1Root
    function updateGrab() {
        requestAnimationFrame(updateGrab);
        if (!grabbingHand) return;

        grabbingHand.object3D.getWorldPosition(currentHandPos);
        delta.subVectors(currentHandPos, lastHandPos);

        // Ajoute le déplacement de la main à la F1
        f1Root.object3D.position.add(delta);

        // Met à jour la position de référence
        lastHandPos.copy(currentHandPos);
    }

    updateGrab();
}