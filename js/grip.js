// js/grip.js : Affiche son propre texte 3D + teste le déplacement de gripBtn

export function initGrip({ hands }) {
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

    // Texte dédié juste au-dessus du cube
    const infoText = document.createElement('a-text');
    infoText.setAttribute('value', 'PRET');
    infoText.setAttribute('position', '0.45 1.85 -1.1');
    infoText.setAttribute('align', 'center');
    infoText.setAttribute('color', '#00ffff');
    infoText.setAttribute('scale', '0.6 0.6 0.6');
    sceneEl.appendChild(infoText);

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
            infoText.setAttribute(
                'value',
                `DOWN ${lastHandPos.x.toFixed(2)}, ${lastHandPos.y.toFixed(2)}, ${lastHandPos.z.toFixed(2)}`
            );
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl) return;
            grabbingHand = null;
            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
            infoText.setAttribute('value', 'UP');
        });
    });

    // Boucle simple sur le moteur de rendu Three.js
    function loop() {
        requestAnimationFrame(loop);
        if (!grabbingHand) return;

        grabbingHand.object3D.getWorldPosition(currentHandPos);
        infoText.setAttribute(
            'value',
            `${currentHandPos.x.toFixed(2)}, ${currentHandPos.y.toFixed(2)}, ${currentHandPos.z.toFixed(2)}`
        );

        delta.subVectors(currentHandPos, lastHandPos);
        gripBtn.object3D.position.add(delta);
        lastHandPos.copy(currentHandPos);
    }

    loop();
}