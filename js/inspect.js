// js/inspect.js — Isoler une pièce cliquée de la F1, afficher sa fiche et gérer le bouton Retour

function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function createPartInfoPanel(sceneEl) {
    const panel = document.createElement('a-entity');
    panel.setAttribute('id', 'part-info-panel');
    panel.setAttribute('position', '0.58 1.02 -0.85');
    panel.setAttribute('rotation', '0 -18 0');
    panel.setAttribute('visible', 'false');
    panel.classList.add('cliquable');

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const geo = new THREE.PlaneGeometry(0.58, 0.44);
    const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false
    });
    panel.setObject3D('mesh', new THREE.Mesh(geo, mat));
    sceneEl.appendChild(panel);

    function update(partName) {
        const W = canvas.width;
        const H = canvas.height;
        ctx.clearRect(0, 0, W, H);

        // Fond translucide bords arrondis (style Cosmic XR)
        drawRoundRect(ctx, 20, 20, W - 40, H - 40, 44);
        ctx.fillStyle = 'rgba(6, 8, 12, 0.48)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.stroke();

        const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

        // Etiquette
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 24px ${font}`;
        ctx.fillText('PIECE ISOLÉE', 68, 96);

        // Nom de la pièce
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 54px ${font}`;
        const cleanName = (partName || 'Composant F1').replace(/[_-]/g, ' ');
        ctx.fillText(cleanName.slice(0, 22), 68, 174);

        // Ligne de séparation
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(68, 222);
        ctx.lineTo(W - 68, 222);
        ctx.stroke();

        // Description (prête pour l'intégration IA ou tes fiches)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = `30px ${font}`;
        ctx.fillText('Maintiens GRIP sur la piece pour la', 68, 290);
        ctx.fillText('faire tourner et l\'examiner de pres.', 68, 336);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 22px ${font}`;
        ctx.fillText('ACTION', 68, 430);

        ctx.fillStyle = '#ffffff';
        ctx.font = `28px ${font}`;
        ctx.fillText('Clique sur « Retour » dans le menu', 68, 478);
        ctx.fillText('pour revenir a la F1 complete.', 68, 520);

        texture.needsUpdate = true;
    }

    return { el: panel, update };
}

export function initInspect({ sceneEl, f1Root, f1Model, infoPanel, btnBack, debugText }) {
    if (!sceneEl || !f1Root || !f1Model) return;

    // Conteneur pour la pièce isolée devant l'utilisateur
    const inspectRoot = document.createElement('a-entity');
    inspectRoot.setAttribute('id', 'inspect-root');
    inspectRoot.setAttribute('position', '0 1.0 -0.85');
    inspectRoot.setAttribute('visible', 'false');
    inspectRoot.classList.add('cliquable');
    sceneEl.appendChild(inspectRoot);

    const partPanel = createPartInfoPanel(sceneEl);
    let isInspecting = false;

    function clearInspected() {
        while (inspectRoot.object3D.children.length > 0) {
            inspectRoot.object3D.remove(inspectRoot.object3D.children[0]);
        }
    }

    function exitInspect() {
        if (!isInspecting) return;
        isInspecting = false;

        clearInspected();
        inspectRoot.setAttribute('visible', 'false');
        partPanel.el.setAttribute('visible', 'false');

        f1Root.setAttribute('visible', 'true');
        if (infoPanel) infoPanel.setAttribute('visible', 'true');
        if (debugText) debugText.setAttribute('value', 'Vue F1 complete');
    }

    function enterInspect(mesh, hitPoint) {
        if (!mesh) return;
        isInspecting = true;

        clearInspected();

        // Clone de la pièce cliquée
        const clone = mesh.clone(true);
        clone.position.set(0, 0, 0);
        clone.rotation.set(0, 0, 0);
        clone.scale.set(1, 1, 1);

        // Recentrer et normaliser la taille à ~0.42 m devant toi
        const box = new THREE.Box3().setFromObject(clone);
        const center = new THREE.Vector3();
        const size = new THREE.Vector3();
        box.getCenter(center);
        box.getSize(size);

        clone.position.sub(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 0.42 / maxDim;

        const pivot = new THREE.Group();
        pivot.add(clone);
        pivot.scale.setScalar(scale);

        inspectRoot.object3D.add(pivot);
        inspectRoot.setAttribute('position', '0 1.0 -0.85');
        inspectRoot.setAttribute('rotation', '0 0 0');
        inspectRoot.setAttribute('visible', 'true');

        // Masquer la F1 complète et le panneau global
        f1Root.setAttribute('visible', 'false');
        if (infoPanel) infoPanel.setAttribute('visible', 'false');

        // Afficher la fiche de la pièce
        const partName = mesh.name || (mesh.parent && mesh.parent.name) || 'Piece F1';
        partPanel.update(partName);
        partPanel.el.setAttribute('visible', 'true');

        if (debugText) debugText.setAttribute('value', `INSPECTION : ${partName}`);
    }

    // Clic laser sur une pièce de la F1
    f1Model.addEventListener('click', (evt) => {
        if (isInspecting) return;

        const intersection = evt.detail && evt.detail.intersection;
        if (!intersection || !intersection.object) return;

        enterInspect(intersection.object, intersection.point);
    });

    // Bouton Retour du dock
    if (btnBack) {
        btnBack.addEventListener('click', exitInspect);
    }

    // On retourne les éléments créés pour que grip.js puisse aussi les déplacer !
    return {
        inspectRoot,
        partInfoPanel: partPanel.el,
        exitInspect
    };
}