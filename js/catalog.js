// js/catalog.js : CardView flottante avec miniature 3D réelle extraite de f1.glb

export function initCatalog() {
    const sceneEl = document.querySelector('a-scene');
    const f1ModelEl = document.getElementById('f1-model');
    if (!sceneEl || !f1ModelEl) return;

    const THREE = AFRAME.THREE;

    // 1. Conteneur flottant du catalogue (CardView)
    const card = document.createElement('a-plane');
    card.setAttribute('id', 'catalog-card-tireAvG');
    card.setAttribute('class', 'cliquable');
    card.setAttribute('position', '-0.65 1.45 -1.1'); // Placé à gauche de la F1
    card.setAttribute('rotation', '0 15 0');          // Légèrement tourné vers toi
    card.setAttribute('width', '0.52');
    card.setAttribute('height', '0.20');
    card.setAttribute('color', '#111827');
    card.setAttribute('material', 'shader: flat; opacity: 0.9; transparent: true;');

    // 2. Emplacement de la miniature 3D (à gauche de la carte, un peu devant)
    const thumbHolder = document.createElement('a-entity');
    thumbHolder.setAttribute('position', '-0.17 0 0.06');
    // Légère rotation continue pour voir le relief en AR
    thumbHolder.setAttribute(
        'animation',
        'property: rotation; to: 0 360 0; loop: true; dur: 8000; easing: linear'
    );
    card.appendChild(thumbHolder);

    // 3. Texte principal
    const title = document.createElement('a-text');
    title.setAttribute('value', 'Pneu Avant Gauche');
    title.setAttribute('color', '#ffffff');
    title.setAttribute('width', '0.65');
    title.setAttribute('position', '-0.06 0.03 0.01');
    card.appendChild(title);

    // 4. Sous-texte (ID exact)
    const subtitle = document.createElement('a-text');
    subtitle.setAttribute('value', 'ID : tireAvG');
    subtitle.setAttribute('color', '#00d2be');
    subtitle.setAttribute('width', '0.55');
    subtitle.setAttribute('position', '-0.06 -0.04 0.01');
    card.appendChild(subtitle);

    sceneEl.appendChild(card);

    // 5. Fonction qui clone la vraie pièce 3D et la normalise dans la carte
    function loadThumbnail(partName) {
        const model = f1ModelEl.getObject3D('mesh');
        if (!model) return;

        const targetPart = model.getObjectByName(partName);
        if (!targetPart) {
            subtitle.setAttribute('value', `${partName} introuvable`);
            return;
        }

        const cloned = targetPart.clone(true);

        // Mesure la taille et le centre réels de la pièce
        const box = new THREE.Box3().setFromObject(cloned);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Recentre la pièce sur son propre pivot (0, 0, 0)
        cloned.position.sub(center);

        // Mise à l'échelle pour tenir dans ~11 cm (0.11 m)
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scaleFactor = 0.11 / maxDim;

        const pivot = new THREE.Group();
        pivot.add(cloned);
        pivot.scale.setScalar(scaleFactor);

        thumbHolder.setObject3D('mesh', pivot);
    }

    // Si la F1 est déjà chargée, on clone tout de suite ; sinon on attend 'model-loaded'
    if (f1ModelEl.getObject3D('mesh')) {
        loadThumbnail('tireAvG');
    } else {
        f1ModelEl.addEventListener('model-loaded', () => loadThumbnail('tireAvG'));
    }
}