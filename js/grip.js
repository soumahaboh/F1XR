// js/grip.js : Attraper, déplacer et poser toute la F1 avec le bouton Grip

export function initGrip({ f1Root, hands, debugText }) {
    if (!f1Root || !hands || hands.length === 0) return;

    const THREE = AFRAME.THREE;
    let grabbingHand = null;

    const offsetMatrix = new THREE.Matrix4();
    const invHandMatrix = new THREE.Matrix4();
    const targetMatrix = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;
            grabbingHand = handEl;

            handEl.object3D.updateMatrixWorld(true);
            f1Root.object3D.updateMatrixWorld(true);
            invHandMatrix.copy(handEl.object3D.matrixWorld).invert();
            offsetMatrix.multiplyMatrices(invHandMatrix, f1Root.object3D.matrixWorld);

            if (debugText) debugText.setAttribute('value', 'GRIP ACTIF');
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand === handEl) {
                grabbingHand = null;
                if (debugText) debugText.setAttribute('value', 'F1 posee');
            }
        });
    });

    function updateGrab() {
        requestAnimationFrame(updateGrab);
        if (!grabbingHand) return;

        grabbingHand.object3D.updateMatrixWorld(true);
        targetMatrix.multiplyMatrices(grabbingHand.object3D.matrixWorld, offsetMatrix);
        targetMatrix.decompose(pos, quat, scale);

        f1Root.object3D.position.copy(pos);
        f1Root.object3D.quaternion.copy(quat);
    }

    updateGrab();
}