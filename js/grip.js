// js/grip.js : Vérification en direct de la position de la main + déplacement de gripBtn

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

    // Composant A-Frame officiel (tourne dans la boucle WebXR du casque)
    if (!AFRAME.components['grip-mover']) {
        AFRAME.registerComponent('grip-mover', {
            tick: function () {
                if (!grabbingHand) return;

                // Lit la vraie position mondiale de la manette
                grabbingHand.object3D.getWorldPosition(currentHandPos);

                // Affiche les coordonnées pour vérifier que la main bouge bien
                if (debugText) {
                    debugText.setAttribute(
                        'value',
                        `Hand: ${currentHandPos.x.toFixed(2)}, ${currentHandPos.y.toFixed(2)}, ${currentHandPos.z.toFixed(2)}`
                    );
                }

                delta.subVectors(currentHandPos, lastHandPos);
                gripBtn.object3D.position.add(delta);
                lastHandPos.copy(currentHandPos);
            }
        });
    }
    sceneEl.setAttribute('grip-mover', '');

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;
            grabbingHand = handEl;
            handEl.object3D.getWorldPosition(lastHandPos);
            gripBtn.setAttribute('color', '#00cc44'); // VERT
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl) return;
            grabbingHand = null;
            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
        });
    });
}