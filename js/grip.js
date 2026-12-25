// js/grip.js : Méthode la plus directe (reparenting DOM A-Frame)

export function initGrip({ hands }) {
    if (!hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    // Cube témoin
    const gripBtn = document.createElement('a-box');
    gripBtn.setAttribute('width', '0.18');
    gripBtn.setAttribute('height', '0.18');
    gripBtn.setAttribute('depth', '0.18');
    gripBtn.setAttribute('position', '0.45 1.5 -1.0');
    gripBtn.setAttribute('color', '#ffcc00');
    sceneEl.appendChild(gripBtn);

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            // On colle le cube directement sur la manette (à 20 cm devant)
            handEl.appendChild(gripBtn);
            gripBtn.setAttribute('position', '0 0 -0.2');
            gripBtn.setAttribute('color', '#00cc44'); // VERT
        });

        handEl.addEventListener('gripup', () => {
            // On le détache et on le laisse dans la scène
            const worldPos = gripBtn.object3D.getWorldPosition(new AFRAME.THREE.Vector3());
            sceneEl.appendChild(gripBtn);
            gripBtn.setAttribute('position', `${worldPos.x} ${worldPos.y} ${worldPos.z}`);
            gripBtn.setAttribute('color', '#ffcc00'); // JAUNE
        });
    });
}