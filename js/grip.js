// js/grip.js : Déplacement direct de gripBtn sans appendChild (compatible WebXR)

export function initGrip({ hands }) {
    if (!hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.18');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.18');
    gripBtn.setAttribute('position', '0.45 1.5 -1.0');
    gripBtn.setAttribute('color', '#ffcc00');
    sceneEl.appendChild(gripBtn);

    let grabbingHand = null;
    const handPos = new AFRAME.THREE.Vector3();

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            grabbingHand = handEl;
            gripBtn.setAttribute('color', '#00cc44'); // VERT
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand === handEl) {
                grabbingHand = null;
                gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
            }
        });
    });

    // Se branche sur la boucle de rendu exacte du Meta Quest 3
    sceneEl.renderer.setAnimationLoop(() => {
        if (!grabbingHand) return;
        grabbingHand.object3D.getWorldPosition(handPos);
        gripBtn.object3D.position.copy(handPos);
    });
}