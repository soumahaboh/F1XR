// js/grip.js : Attraper et déplacer l'objet pointé par le laser avec Object3D.attach()

export function initGrip({ targets, hands, debugText }) {
    if (!targets || targets.length === 0 || !hands || hands.length === 0) return;

    const sceneEl = document.querySelector('a-scene');
    if (!sceneEl) return;

    let grabbingHand = null;
    let grabbedTarget = null;

    hands.forEach((handEl) => {
        handEl.addEventListener('gripdown', () => {
            if (grabbingHand) return;

            const raycaster = handEl.components.raycaster;
            const intersected = raycaster ? raycaster.intersectedEls : [];
            if (intersected.length === 0) return;

            // Trouve le premier objet déplaçable qui correspond à l'élément pointé (ou à son enfant)
            const target = targets.find((t) =>
                intersected.some((el) => el === t || t.contains(el))
            );
            if (!target) return;

            grabbingHand = handEl;
            grabbedTarget = target;

            // Synchronise les matrices mondiales puis attache à la main
            handEl.object3D.updateMatrixWorld(true);
            target.object3D.updateMatrixWorld(true);
            handEl.object3D.attach(target.object3D);

            if (debugText) {
                debugText.setAttribute('value', `ATTRAPE : ${target.id}`);
            }
        });

        handEl.addEventListener('gripup', () => {
            if (grabbingHand !== handEl || !grabbedTarget) return;

            // Re-attache l'objet à la scène là où il a été posé
            sceneEl.object3D.updateMatrixWorld(true);
            grabbedTarget.object3D.updateMatrixWorld(true);
            sceneEl.object3D.attach(grabbedTarget.object3D);

            if (debugText) {
                debugText.setAttribute('value', `POSE : ${grabbedTarget.id}`);
            }

            grabbingHand = null;
            grabbedTarget = null;
        });
    });
}