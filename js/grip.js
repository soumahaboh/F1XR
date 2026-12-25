// js/grip.js : Test simple du bouton Grip (VERT = appuyé, JAUNE = relâché)

export function initGrip({ hands, debugText }) {
    if (!hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    // Bouton témoin Grip (placé juste à côté du bouton laser)
    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.35');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.05');
    gripBtn.setAttribute('position', '0.45 1.65 -1.1');
    gripBtn.setAttribute('color', '#ffcc00'); // JAUNE par défaut (relâché)
    sceneEl.appendChild(gripBtn);

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            gripBtn.setAttribute('color', '#00cc44'); // VERT (appuyé)
            if (debugText) debugText.setAttribute('value', 'GRIP : APPUYE (VERT)');
        });

        handEl.addEventListener('gripup', () => {
            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE (relâché)
            if (debugText) debugText.setAttribute('value', 'GRIP : RELACHE (JAUNE)');
        });
    });
}