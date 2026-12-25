// Module dédié au contour lumineux RGB bleu futuriste qui épouse EXACTEMENT tireAvG

export function initGlowRing(targetNode, f1Root, hands) {
    const THREE = AFRAME.THREE;
    let isHovering = false;
    const glowOverlays = [];
    const meshes = [];

    // 1. On liste d'abord les maillages existants (sans modifier l'arbre pendant traverse !)
    targetNode.traverse((child) => {
        child.userData.isTarget = true;
        if (child.isMesh && child.geometry) {
            meshes.push(child);
        }
    });

    // 2. On ajoute la surcouche filaire holographique sur chaque maillage
    meshes.forEach((child) => {
        const glowMat = new THREE.MeshBasicMaterial({
            color: 0x00f6ff,
            wireframe: true,
            transparent: true,
            opacity: 0.0,
            depthTest: true,
            blending: THREE.AdditiveBlending
        });

        const overlay = new THREE.Mesh(child.geometry, glowMat);
        overlay.scale.set(1.015, 1.015, 1.015);
        overlay.visible = false;
        child.add(overlay);
        glowOverlays.push(overlay);
    });

    // 3. Animation de pulsation RGB bleue / cyan futuriste
    let clock = 0;
    function animate() {
        requestAnimationFrame(animate);
        if (isHovering && glowOverlays.length > 0) {
            clock += 0.06;
            const pulse = 0.25 + 0.25 * Math.sin(clock * 2.5);
            const g = Math.floor(150 + 100 * (0.5 + 0.5 * Math.sin(clock)));
            glowOverlays.forEach((overlay) => {
                overlay.material.color.setRGB(0, g / 255, 1);
                overlay.material.opacity = pulse;
            });
        }
    }
    animate();

    // 4. Détection du survol laser (manettes droite et gauche)
    hands.forEach((handEl) => {
        handEl.addEventListener('raycaster-intersection', (evt) => {
            const hit = evt.detail.intersections.find(
                (i) => i.object && i.object.userData && i.object.userData.isTarget
            );
            if (hit) {
                isHovering = true;
                glowOverlays.forEach((o) => (o.visible = true));
            }
        });

        handEl.addEventListener('raycaster-intersection-cleared', () => {
            isHovering = false;
            glowOverlays.forEach((o) => (o.visible = false));
        });
    });
}