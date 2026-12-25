// js/grip.js : Grip (VERT = appuyé / F1 attachée, JAUNE = relâché / F1 posée)

export function initGrip({ f1Root, hands, debugText }) {
    if (!f1Root || !hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    // Bouton témoin Grip
    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.35');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.05');
    gripBtn.setAttribute('position', '0.45 1.65 -1.1');
    gripBtn.setAttribute('color', '#ffcc00'); // JAUNE (relâché)
    sceneEl.appendChild(gripBtn);

    let grabbingHand = null;
    const originalParent = f1Root.object3D.parent;

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;
            grabbingHand = handEl;

            // Attache la F1 directement à la manette en gardant sa position actuelle
            handEl.object3D.attach(f1Root.object3D);

            gripBtn.setAttribute('color', '#00cc44'); // VERT
            if (debugText) debugText.setAttribute('value', 'GRIP : F1 ATTACHEE');
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl) return;
            grabbingHand = null;

            // Pose la F1 dans la scène à sa nouvelle position
            originalParent.attach(f1Root.object3D);

            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
            if (debugText) debugText.setAttribute('value', 'GRIP : F1 POSEE');
        });
    });
}