// js/inspect.js — Isolation de pièce style Cosmic XR :
// - Agrandissement auto des pièces minuscules (0.52 m)
// - Rotation douce + Grip fiable
// - Callouts / lignes flottantes SANS cadre lourd autour de la pièce
// - Titre éditorial flottant à droite + compteur de découverte

function createFloatingLabel(parent, { text, subtext, pos, lineTo }) {
    const group = document.createElement('a-entity');
    group.setAttribute('position', `${pos.x} ${pos.y} ${pos.z}`);

    // Canvas transparent SANS cadre (typographie pure façon Cosmic XR)
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

    // Titre blanc net avec légère ombre portée pour la lisibilité
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 38px ${font}`;
    ctx.textAlign = 'left';
    ctx.fillText(text, 20, 62);

    // Sous-texte fin en blanc doux
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.font = `26px ${font}`;
    ctx.fillText(subtext, 20, 108);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const geo = new THREE.PlaneGeometry(0.42, 0.12);
    const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    group.setObject3D('mesh', mesh);

    // Fine ligne blanche pointant vers la pièce (style Cosmic XR)
    if (lineTo) {
        const start = new THREE.Vector3(0, 0, 0);
        const end = new THREE.Vector3(
            lineTo.x - pos.x,
            lineTo.y - pos.y,
            lineTo.z - pos.z
        );
        const lineGeo = new THREE.BufferGeometry().setFromPoints([start, end]);
        const lineMat = new THREE.LineBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.65
        });
        group.object3D.add(new THREE.Line(lineGeo, lineMat));
    }

    parent.appendChild(group);
    return group;
}

function createEditorialPanel(sceneEl) {
    const panel = document.createElement('a-entity');
    panel.setAttribute('id', 'part-info-panel');
    panel.setAttribute('position', '0.68 1.02 -0.88');
    panel.setAttribute('rotation', '0 -18 0');
    panel.setAttribute('visible', 'false');
    panel.classList.add('cliquable');

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const geo = new THREE.PlaneGeometry(0.60, 0.52);
    const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false
    });
    panel.setObject3D('mesh', new THREE.Mesh(geo, mat));
    sceneEl.appendChild(panel);

    function update({ title, count, category, materialLabel, zoneLabel }) {
        const W = canvas.width;
        const H = canvas.height;
        ctx.clearRect(0, 0, W, H);

        const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = 14;

        // Compteur de découverte discret en haut
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.font = `600 24px ${font}`;
        ctx.fillText(`DECOUVERTE #${count}`, 40, 74);

        // Grand titre éditorial blanc sans cadre (façon Cosmic XR)
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 72px ${font}`;
        ctx.fillText(title.toUpperCase().slice(0, 18), 40, 168);

        // Ligne de description
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.font = `30px ${font}`;
        ctx.fillText(`${category} situee dans la zone`, 40, 250);
        ctx.fillText(`${zoneLabel}. Finition detectee : ${materialLabel}.`, 40, 298);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.font = `26px ${font}`;
        ctx.fillText('Maintiens GRIP sur la piece pour la', 40, 390);
        ctx.fillText('tourner librement dans ton espace.', 40, 432);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 22px ${font}`;
        ctx.fillText('NAVIGATION', 40, 540);

        ctx.fillStyle = '#ffffff';
        ctx.font = `28px ${font}`;
        ctx.fillText('Clique sur « Retour » dans le dock', 40, 588);
        ctx.fillText('pour revenir a la F1 complete.', 40, 630);

        texture.needsUpdate = true;
    }

    return { el: panel, update };
}

function analyzePart(mesh, rawMaxDim) {
    // 1. Catégorie selon la taille brute dans le fichier .glb
    let category = 'Composant principal';
    if (rawMaxDim < 0.05) {
        category = 'Micro-composant interne';
    } else if (rawMaxDim < 0.25) {
        category = 'Sous-ensemble moyen';
    }

    // 2. Matériau détecté automatiquement
    let materialLabel = 'Composite / Carbone';
    const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    if (mat) {
        if (mat.metalness && mat.metalness > 0.6) {
            materialLabel = 'Alliage metallique';
        } else if (mat.transparent && mat.opacity < 0.85) {
            materialLabel = 'Verre / Optique';
        } else if (mat.color) {
            const lum = mat.color.r * 0.299 + mat.color.g * 0.587 + mat.color.b * 0.114;
            if (lum < 0.18) materialLabel = 'Carbone / Caoutchouc';
            else if (lum > 0.72) materialLabel = 'Finition claire';
            else materialLabel = 'Polymer / Peinture';
        }
    }

    // 3. Zone sur la voiture d'après la position mondiale du mesh
    const worldPos = new THREE.Vector3();
    mesh.getWorldPosition(worldPos);
    let zoneLabel = 'Centrale';
    if (worldPos.z < -1.1) zoneLabel = 'Avant';
    else if (worldPos.z > -0.9) zoneLabel = 'Arriere';

    if (Math.abs(worldPos.x) > 0.18) {
        zoneLabel += worldPos.x < 0 ? ' gauche' : ' droite';
    }

    return { category, materialLabel, zoneLabel };
}

function refreshAllRaycasters() {
    ['hand-right', 'hand-left'].forEach((id) => {
        const hand = document.getElementById(id);
        if (hand && hand.components && hand.components.raycaster) {
            hand.components.raycaster.refreshObjects();
        }
    });
}

export function initInspect({ sceneEl, f1Root, f1Model, infoPanel, btnBack, debugText }) {
    if (!sceneEl || !f1Root || !f1Model) return;

    // Conteneur de la pièce isolée (avec rotation douce)
    const inspectRoot = document.createElement('a-entity');
    inspectRoot.setAttribute('id', 'inspect-root');
    inspectRoot.setAttribute('position', '0 1.0 -0.85');
    inspectRoot.setAttribute('visible', 'false');
    inspectRoot.setAttribute('auto-rotate', 'speed: 14');
    inspectRoot.classList.add('cliquable');
    sceneEl.appendChild(inspectRoot);

    // Zone de saisie invisible pour un Grip 100% fiable
    const hitBox = document.createElement('a-box');
    hitBox.setAttribute('width', '0.52');
    hitBox.setAttribute('height', '0.52');
    hitBox.setAttribute('depth', '0.52');
    hitBox.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
    hitBox.classList.add('cliquable');
    inspectRoot.appendChild(hitBox);

    // Conteneur pour les annotations flottantes (fixes face à l'utilisateur)
    const labelsRoot = document.createElement('a-entity');
    labelsRoot.setAttribute('id', 'inspect-labels');
    labelsRoot.setAttribute('position', '0 1.0 -0.85');
    labelsRoot.setAttribute('visible', 'false');
    sceneEl.appendChild(labelsRoot);

    const partPanel = createEditorialPanel(sceneEl);
    let isInspecting = false;
    let currentPivot = null;
    const discoveredParts = new Set();

    function clearInspected() {
        if (currentPivot) {
            inspectRoot.object3D.remove(currentPivot);
            currentPivot = null;
        }
        while (labelsRoot.firstChild) {
            labelsRoot.removeChild(labelsRoot.firstChild);
        }
    }

    function exitInspect() {
        if (!isInspecting) return;
        isInspecting = false;

        clearInspected();
        inspectRoot.setAttribute('visible', 'false');
        labelsRoot.setAttribute('visible', 'false');
        partPanel.el.setAttribute('visible', 'false');

        f1Root.setAttribute('visible', 'true');
        if (infoPanel) infoPanel.setAttribute('visible', 'true');
        if (debugText) debugText.setAttribute('value', 'Vue F1 complete');

        refreshAllRaycasters();
    }

    function enterInspect(mesh) {
        if (!mesh) return;
        isInspecting = true;
        clearInspected();

        // Clone uniquement la pièce cliquée
        const clone = mesh.clone(false);
        clone.position.set(0, 0, 0);
        clone.rotation.set(0, 0, 0);
        clone.scale.set(1, 1, 1);

        // Mesure la vraie taille depuis la géométrie brute
        const center = new THREE.Vector3();
        const size = new THREE.Vector3(1, 1, 1);

        if (clone.geometry) {
            clone.geometry.computeBoundingBox();
            const bbox = clone.geometry.boundingBox;
            if (bbox) {
                bbox.getCenter(center);
                bbox.getSize(size);
            }
        } else {
            const box = new THREE.Box3().setFromObject(clone);
            box.getCenter(center);
            box.getSize(size);
        }

        clone.position.sub(center);

        const rawMaxDim = Math.max(size.x, size.y, size.z);
        // Agrandissement généreux pour les pièces minuscules (0.52 m), sinon 0.42 m
        const targetSize = rawMaxDim < 0.05 ? 0.52 : 0.42;
        const scale = rawMaxDim > 0.00001 ? targetSize / rawMaxDim : 1;

        currentPivot = new THREE.Group();
        currentPivot.add(clone);
        currentPivot.scale.setScalar(scale);

        inspectRoot.object3D.add(currentPivot);
        inspectRoot.setAttribute('position', '0 1.0 -0.85');
        inspectRoot.setAttribute('rotation', '0 0 0');
        inspectRoot.setAttribute('visible', 'true');

        // Masquer la F1 complète et le panneau global
        f1Root.setAttribute('visible', 'false');
        if (infoPanel) infoPanel.setAttribute('visible', 'false');

        // Analyse automatique (zéro travail manuel dans Blender)
        const partId = mesh.uuid;
        discoveredParts.add(partId);
        const { category, materialLabel, zoneLabel } = analyzePart(mesh, rawMaxDim);
        const cleanName = (mesh.name || (mesh.parent && mesh.parent.name) || 'Composant').replace(/[_-]/g, ' ');

        // Annotations flottantes façon Cosmic XR (lignes fines + texte pur)
        createFloatingLabel(labelsRoot, {
            text: 'Matiere',
            subtext: materialLabel,
            pos: { x: -0.46, y: 0.22, z: 0 },
            lineTo: { x: -0.10, y: 0.06, z: 0 }
        });

        createFloatingLabel(labelsRoot, {
            text: 'Zone',
            subtext: zoneLabel,
            pos: { x: -0.46, y: -0.18, z: 0 },
            lineTo: { x: -0.08, y: -0.06, z: 0 }
        });

        createFloatingLabel(labelsRoot, {
            text: 'Echelle',
            subtext: rawMaxDim < 0.05 ? 'Agrandi (micro-piece)' : 'Normalisee',
            pos: { x: 0.02, y: 0.34, z: 0 },
            lineTo: { x: 0, y: 0.12, z: 0 }
        });

        labelsRoot.setAttribute('visible', 'true');

        // Panneau éditorial flottant à droite
        partPanel.update({
            title: cleanName,
            count: discoveredParts.size,
            category,
            materialLabel,
            zoneLabel
        });
        partPanel.el.setAttribute('visible', 'true');

        if (debugText) debugText.setAttribute('value', `INSPECTION #${discoveredParts.size}`);

        refreshAllRaycasters();
    }

    f1Model.addEventListener('click', (evt) => {
        if (isInspecting) return;
        const intersection = evt.detail && evt.detail.intersection;
        if (!intersection || !intersection.object) return;
        enterInspect(intersection.object);
    });

    if (btnBack) {
        btnBack.addEventListener('click', exitInspect);
    }

    return {
        inspectRoot,
        partInfoPanel: partPanel.el,
        exitInspect
    };
}