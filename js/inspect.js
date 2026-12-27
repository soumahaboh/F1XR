// js/inspect.js — Isolation de pièce style Cosmic XR :
// - Agrandissement auto des pièces minuscules (0.52 m)
// - Rotation douce + Grip fiable
// - Callouts / lignes flottantes SANS cadre lourd autour de la pièce
// - Titre éditorial flottant à droite + compteur de découverte
// - Aucune boîte invisible ne bloque le raycaster quand l'inspection est fermée

function createFloatingLabel(parent, { text, subtext, pos, lineTo }) {
    const group = document.createElement('a-entity');
    group.setAttribute('position', `${pos.x} ${pos.y} ${pos.z}`);

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 38px ${font}`;
    ctx.textAlign = 'left';
    ctx.fillText(text, 20, 62);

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
    // PAS de .cliquable au démarrage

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

        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.font = `600 24px ${font}`;
        ctx.fillText(`DECOUVERTE #${count}`, 40, 74);

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 72px ${font}`;
        ctx.fillText(title.toUpperCase().slice(0, 18), 40, 168);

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
    let category = 'Composant principal';
    if (rawMaxDim < 0.05) {
        category = 'Micro-composant interne';
    } else if (rawMaxDim < 0.25) {
        category = 'Sous-ensemble moyen';
    }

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

    const inspectRoot = document.createElement('a-entity');
    inspectRoot.setAttribute('id', 'inspect-root');
    inspectRoot.setAttribute('position', '0 1.0 -0.85');
    inspectRoot.setAttribute('visible', 'false');
    inspectRoot.setAttribute('auto-rotate', 'speed: 14');
    // PAS de .cliquable au démarrage
    sceneEl.appendChild(inspectRoot);

    const hitBox = document.createElement('a-box');
    hitBox.setAttribute('width', '0.52');
    hitBox.setAttribute('height', '0.52');
    hitBox.setAttribute('depth', '0.52');
    hitBox.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
    // PAS de .cliquable au démarrage
    inspectRoot.appendChild(hitBox);

    const labelsRoot = document.createElement('a-entity');
    labelsRoot.setAttribute('id', 'inspect-labels');
    labelsRoot.setAttribute('position', '0 1.0 -0.85');
    labelsRoot.setAttribute('visible', 'false');
    sceneEl.appendChild(labelsRoot);

    const partPanel = createEditorialPanel(sceneEl);
    let isInspecting = false;
    let currentPivot = null;
    const discoveredParts = new Set();

    function setInspectInteractive(active) {
        [inspectRoot, hitBox, partPanel.el].forEach((el) => {
            if (active) el.classList.add('cliquable');
            else el.classList.remove('cliquable');
        });
    }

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
        setInspectInteractive(false);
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

        const clone = mesh.clone(false);
        clone.position.set(0, 0, 0);
        clone.rotation.set(0, 0, 0);
        clone.scale.set(1, 1, 1);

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
        const targetSize = rawMaxDim < 0.05 ? 0.52 : 0.42;
        const scale = rawMaxDim > 0.00001 ? targetSize / rawMaxDim : 1;

        currentPivot = new THREE.Group();
        currentPivot.add(clone);
        currentPivot.scale.setScalar(scale);

        inspectRoot.object3D.add(currentPivot);
        inspectRoot.setAttribute('position', '0 1.0 -0.85');
        inspectRoot.setAttribute('rotation', '0 0 0');
        inspectRoot.setAttribute('visible', 'true');

        f1Root.setAttribute('visible', 'false');
        if (infoPanel) infoPanel.setAttribute('visible', 'false');

        const partId = mesh.uuid;
        discoveredParts.add(partId);
        const { category, materialLabel, zoneLabel } = analyzePart(mesh, rawMaxDim);
        const cleanName = (mesh.name || (mesh.parent && mesh.parent.name) || 'Composant').replace(/[_-]/g, ' ');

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

        partPanel.update({
            title: cleanName,
            count: discoveredParts.size,
            category,
            materialLabel,
            zoneLabel
        });
        partPanel.el.setAttribute('visible', 'true');

        setInspectInteractive(true);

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