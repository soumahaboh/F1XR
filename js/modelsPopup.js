// js/modelsPopup.js — Étape 1 : Test d'affichage uniquement de la galerie 3D Models

function drawChamferedRect(ctx, x, y, w, h, cut = 12) {
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w - cut, y);
    ctx.lineTo(x + w, y + cut);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x + cut, y + h);
    ctx.lineTo(x, y + h - cut);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
}

export function initModelsPopup({ sceneEl, onSelectModel }) {
    if (!sceneEl) return null;

    const CANVAS_W = 1280;
    const CANVAS_H = 720;
    const PLANE_W = 1.65;
    const PLANE_H = 0.93;

    const popupEntity = document.createElement('a-entity');
    popupEntity.setAttribute('id', 'models-popup');
    popupEntity.setAttribute('position', '0 1.25 -1.45');
    popupEntity.setAttribute('visible', 'false');
    sceneEl.appendChild(popupEntity);

    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const geo = new THREE.PlaneGeometry(PLANE_W, PLANE_H);
    const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false
    });
    popupEntity.setObject3D('mesh', new THREE.Mesh(geo, mat));

    // Liste des modèles disponibles
    const models = [
        {
            id: 'f1-base',
            name: 'F1 Concept',
            glb: 'f1.glb',
            thumb: 'assets/f1_base.png',
            status: 'READY'
        },
        {
            id: 'amr23',
            name: 'Aston Martin AMR23',
            glb: 'amr23.glb',
            thumb: 'assets/amr23.png',
            status: 'READY'
        }
    ];

    // Préchargement des miniatures
    const images = {};
    models.forEach((m) => {
        if (!m.thumb) return;
        const img = new Image();
        img.onload = () => {
            images[m.id] = img;
            if (popupEntity.getAttribute('visible') === true || popupEntity.getAttribute('visible') === 'true') {
                render();
            }
        };
        img.src = m.thumb;
    });

    const hitZones = [];

    function clearHitZones() {
        while (hitZones.length > 0) {
            const z = hitZones.pop();
            if (z.parentNode) z.parentNode.removeChild(z);
        }
    }

    function createHitZone(x, y, w, h, onClick) {
        const btn = document.createElement('a-plane');
        const worldW = (w / CANVAS_W) * PLANE_W;
        const worldH = (h / CANVAS_H) * PLANE_H;
        const worldX = ((x + w / 2) / CANVAS_W - 0.5) * PLANE_W;
        const worldY = (0.5 - (y + h / 2) / CANVAS_H) * PLANE_H;

        btn.setAttribute('width', worldW);
        btn.setAttribute('height', worldH);
        btn.setAttribute('position', `${worldX} ${worldY} 0.008`);
        btn.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
        btn.classList.add('cliquable');
        btn.addEventListener('click', onClick);
        popupEntity.appendChild(btn);
        hitZones.push(btn);
    }

    function refreshRaycasters() {
        ['hand-right', 'hand-left'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    function render() {
        const font = '"Segoe UI", Roboto, -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        clearHitZones();

        // Fond HUD sombre semi-transparent
        drawChamferedRect(ctx, 2, 2, CANVAS_W - 4, CANVAS_H - 4, 20);
        ctx.fillStyle = 'rgba(8, 15, 22, 0.90)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Titre
        ctx.fillStyle = '#38bdf8';
        ctx.font = `900 42px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText('EXPLORE 3D MODELS', 56, 86);

        ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
        ctx.font = `600 20px ${font}`;
        ctx.fillText('SELECT A MODEL TO DISPLAY IT IN FRONT OF YOU', 56, 120);

        // Bouton Fermer (X)
        const closeX = CANVAS_W - 110;
        const closeY = 38;
        const closeSize = 62;
        drawChamferedRect(ctx, closeX, closeY, closeSize, closeSize, 10);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `700 28px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('X', closeX + closeSize / 2, closeY + 41);

        createHitZone(closeX, closeY, closeSize, closeSize, () => close());

        // Grille des cartes (3 colonnes)
        const cols = 3;
        const gap = 36;
        const cardW = 360;
        const cardH = 380;
        const startX = (CANVAS_W - (cols * cardW + (cols - 1) * gap)) / 2;
        const startY = 180;

        models.forEach((m, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const x = startX + col * (cardW + gap);
            const y = startY + row * (cardH + gap);

            drawChamferedRect(ctx, x, y, cardW, cardH, 16);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Miniature
            const img = images[m.id];
            if (img) {
                const maxW = cardW - 40;
                const maxH = 220;
                const ratio = Math.min(maxW / img.width, maxH / img.height);
                const dw = img.width * ratio;
                const dh = img.height * ratio;
                const dx = x + (cardW - dw) / 2;
                const dy = y + 32 + (maxH - dh) / 2;
                ctx.drawImage(img, dx, dy, dw, dh);
            } else {
                ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
                ctx.fillRect(x + 30, y + 40, cardW - 60, 200);
                ctx.fillStyle = 'rgba(226, 232, 240, 0.5)';
                ctx.font = `600 18px ${font}`;
                ctx.textAlign = 'center';
                ctx.fillText('NO PREVIEW', x + cardW / 2, y + 148);
            }

            // Nom du modèle
            ctx.fillStyle = '#ffffff';
            ctx.font = `800 24px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(m.name.toUpperCase(), x + cardW / 2, y + 302);

            // Badge statut
            ctx.fillStyle = '#38bdf8';
            ctx.font = `700 16px ${font}`;
            ctx.fillText(m.status, x + cardW / 2, y + 338);

            // Zone cliquable (DÉSACTIVÉE pour l'étape 1)
            createHitZone(x, y, cardW, cardH, () => {
                console.log('Clic sur la carte :', m.name);
                // onSelectModel(m); // On réactivera ça à l'étape 2
            });
        });

        texture.needsUpdate = true;
        refreshRaycasters();
    }

    function open() {
        popupEntity.setAttribute('visible', 'true');
        render();
    }

    function close() {
        popupEntity.setAttribute('visible', 'false');
        popupEntity.setAttribute('scale', '0 0 0');
        clearHitZones();
        refreshRaycasters();
    }

    // Initialisation propre : aucune zone cliquable active tant que c'est fermé
    render();
    clearHitZones();
    refreshRaycasters();

    return { entity: popupEntity, open, close };
}