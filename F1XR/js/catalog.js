
// js/catalog.js : Grille flottante de miniatures 3D en rotation (sans cardView)

export function initCatalog() {
    const sceneEl = document.querySelector('a-scene');
    const f1ModelEl = document.getElementById('f1-assemblee');
    if (!sceneEl || !f1ModelEl) return;

    const THREE = AFRAME.THREE;

    // Conteneur de toute la grille (positionné à gauche de la F1)
    const gridRoot = document.createElement('a-entity');
    gridRoot.setAttribute('id', 'parts-catalog-grid');
    gridRoot.setAttribute('position', '-0.75 1.45 -1.1');
    gridRoot.setAttribute('rotation', '0 15 0');
    sceneEl.appendChild(gridRoot);

    // Paramètres de la grille
    const MAX_ITEMS = 4;     // Pour tester 4 pièces (mets 16, 100... plus tard)
    const SPACING = 0.22;    // Espace entre chaque pièce (en mètres)
    const THUMB_SIZE = 0.12; // Taille max de chaque miniature 3D (12 cm)

    function buildGrid() {
        const model = f1ModelEl.getObject3D('mesh');
        if (!model) return;

        // 1. Récupère les 4 premières pièces (en mettant tireAvG en premier s'il existe)
        const parts = [];
        const tireAvG = model.getObjectByName('tireAvG');
        if (tireAvG) parts.push(tireAvG);

        model.traverse((obj) => {
            if (parts.length >= MAX_ITEMS) return;
            if (obj.isMesh && obj !== tireAvG && !parts.includes(obj)) {
                parts.push(obj);
            }
        });

        // 2. Calcul automatique de la grille carrée (ex: 4 -> 2x2, 16 -> 4x4, 100 -> 10x10)
        const cols = Math.ceil(Math.sqrt(parts.length));
        const rows = Math.ceil(parts.length / cols);

        // 3. Place chaque miniature 3D dans la grille
        parts.forEach((part, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);

            // Centre la grille autour de gridRoot
            const x = (col - (cols - 1) / 2) * SPACING;
            const y = ((rows - 1) / 2 - row) * SPACING;

            // Support animé en rotation
            const holder = document.createElement('a-entity');
            holder.setAttribute('position', `${x} ${y} 0`);
            holder.setAttribute(
                'animation',
                'property: rotation; to: 0 360 0; loop: true; dur: 8000; easing: linear'
            );

            // Clone + recentrage + mise à l'échelle
            const cloned = part.clone(true);
            const box = new THREE.Box3().setFromObject(cloned);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            cloned.position.sub(center);
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            const scaleFactor = THUMB_SIZE / maxDim;

            const pivot = new THREE.Group();
            pivot.add(cloned);
            pivot.scale.setScalar(scaleFactor);

            holder.setObject3D('mesh', pivot);
            gridRoot.appendChild(holder);

            // Petit label flottant juste sous la pièce
            const label = document.createElement('a-text');
            label.setAttribute('value', part.name || `Piece ${index + 1}`);
            label.setAttribute('align', 'center');
            label.setAttribute('color', '#00d2be');
            label.setAttribute('width', '0.45');
            label.setAttribute('position', `${x} ${y - 0.09} 0`);
            gridRoot.appendChild(label);
        });
    }

    if (f1ModelEl.getObject3D('mesh')) {
        buildGrid();
    } else {
        f1ModelEl.addEventListener('model-loaded', buildGrid);
    }
}