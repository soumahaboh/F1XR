export function initModelsPopup({ sceneEl, onSelectModel }) {
    const W = 1280;
    const H = 680;
    const PER_PAGE = 6;

    // 1re carte : F1 Concept | 2e carte : Aston Martin AMR23
    const models = [
        { id: 'f1_1', name: 'F1 Concept', glb: 'f1.glb', thumb: 'assets/f1_base.png', status: 'READY' },
        { id: 'amr23', name: 'AMR23', glb: 'amr23.glb', thumb: 'assets/amr23.png', status: 'READY' },
        { id: 'f1_3', name: 'F1 #3', glb: 'f1.glb', thumb: 'assets/f1_base.png', status: 'READY' },
        { id: 'f1_4', name: 'F1 #4', glb: 'f1.glb', thumb: 'assets/f1_base.png', status: 'READY' },
        { id: 'f1_5', name: 'F1 #5', glb: 'f1.glb', thumb: 'assets/f1_base.png', status: 'READY' },
        { id: 'f1_6', name: 'F1 #6', glb: 'f1.glb', thumb: 'assets/f1_base.png', status: 'READY' }
    ];

    let page = 0;
    let isOpen = false;
    const totalPages = Math.max(1, Math.ceil(models.length / PER_PAGE));

    // Chargement des miniatures par chemin (pour afficher f1_base.png et amr23.png)
    const thumbCache = {};
    models.forEach((m) => {
        if (!thumbCache[m.thumb]) {
            const img = new Image();
            img.src = m.thumb;
            img.onload = () => render();
            thumbCache[m.thumb] = img;
        }
    });

    // Création du canvas hors écran
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const texture = new window.THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    // Panneau A-Frame (SANS la classe 'cliquable' tant qu'il est fermé)
    const panel = document.createElement('a-plane');
    panel.setAttribute('width', '1.45');
    panel.setAttribute('height', '0.77');
    panel.setAttribute('position', '0 1.25 -0.95');
    panel.setAttribute('visible', 'false');
    panel.setAttribute('material', {
        shader: 'flat',
        transparent: true,
        opacity: 1,
        depthTest: false,
        depthWrite: false,
        side: 'double'
    });
    sceneEl.appendChild(panel);

    panel.addEventListener('loaded', () => {
        const mesh = panel.getObject3D('mesh');
        if (mesh) {
            mesh.material.map = texture;
            mesh.material.needsUpdate = true;
            mesh.renderOrder = 20;
        }
    });

    function refreshRaycasters() {
        ['hand-right', 'hand-left'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    function drawChamferRect(x, y, w, h, c = 14) {
        ctx.beginPath();
        ctx.moveTo(x + c, y);
        ctx.lineTo(x + w - c, y);
        ctx.lineTo(x + w, y + c);
        ctx.lineTo(x + w, y + h - c);
        ctx.lineTo(x + w - c, y + h);
        ctx.lineTo(x + c, y + h);
        ctx.lineTo(x, y + h - c);
        ctx.lineTo(x, y + c);
        ctx.closePath();
    }

    let hitZones = [];

    function render() {
        hitZones = [];
        const font = '"Segoe UI", Roboto, -apple-system, BlinkMacSystemFont, sans-serif';

        ctx.clearRect(0, 0, W, H);

        // Fond principal HUD cyan
        drawChamferRect(4, 4, W - 8, H - 8, 22);
        ctx.fillStyle = 'rgba(5, 16, 26, 0.90)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#00f5ff';
        ctx.stroke();

        // Titre
        ctx.fillStyle = '#00f5ff';
        ctx.font = `700 32px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText('3D MODELS', 44, 60);

        // Bouton Fermer (X)
        const closeBox = { x: W - 96, y: 24, w: 56, h: 48 };
        drawChamferRect(closeBox.x, closeBox.y, closeBox.w, closeBox.h, 8);
        ctx.fillStyle = 'rgba(0, 245, 255, 0.14)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#00f5ff';
        ctx.stroke();
        ctx.fillStyle = '#00f5ff';
        ctx.font = `700 26px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('✕', closeBox.x + closeBox.w / 2, closeBox.y + 33);
        hitZones.push({ ...closeBox, action: 'close' });

        // Ligne de séparation
        ctx.beginPath();
        ctx.moveTo(40, 88);
        ctx.lineTo(W - 40, 88);
        ctx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Grille 3 colonnes x 2 lignes (6 cartes)
        const cols = 3;
        const startX = 48;
        const startY = 114;
        const gap = 24;
        const cellW = (W - startX * 2 - gap * (cols - 1)) / cols;
        const cellH = 238;
        const thumbH = 186;

        const slice = models.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

        slice.forEach((model, i) => {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = startX + col * (cellW + gap);
            const y = startY + row * (cellH + gap);

            // Cadre de carte 100% transparent (bordure cyan uniquement)
            drawChamferRect(x, y, cellW, cellH, 14);
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(0, 245, 255, 0.70)';
            ctx.stroke();

            // Miniature transparente
            const img = thumbCache[model.thumb];
            if (img && img.complete && img.naturalWidth > 0) {
                const pad = 10;
                const maxW = cellW - pad * 2;
                const maxH = thumbH - pad * 2;
                const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
                const dw = img.naturalWidth * ratio;
                const dh = img.naturalHeight * ratio;
                ctx.drawImage(img, x + (cellW - dw) / 2, y + (thumbH - dh) / 2, dw, dh);
            } else {
                ctx.fillStyle = model.status === 'READY' ? '#00f5ff' : 'rgba(224, 255, 255, 0.75)';
                ctx.font = `900 28px ${font}`;
                ctx.textAlign = 'center';
                ctx.fillText(model.name, x + cellW / 2, y + thumbH / 2 + 10);
            }

            // Nom du modèle en bas de la carte
            ctx.fillStyle = '#e0ffff';
            ctx.font = `700 22px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(model.name, x + cellW / 2, y + cellH - 20);

            hitZones.push({ x, y, w: cellW, h: cellH, action: 'select', model });
        });

        // Pagination en bas
        ctx.fillStyle = 'rgba(224, 255, 255, 0.7)';
        ctx.font = `600 18px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText(`PAGE ${page + 1} / ${totalPages}`, W / 2, H - 18);

        texture.needsUpdate = true;
    }

    // Gestion du clic laser / souris sur le panneau
    panel.addEventListener('click', (evt) => {
        if (!isOpen || !evt.detail?.intersection?.uv) return;
        const uv = evt.detail.intersection.uv;
        const px = uv.x * W;
        const py = (1 - uv.y) * H;

        for (const zone of hitZones) {
            if (px >= zone.x && px <= zone.x + zone.w && py >= zone.y && py <= zone.y + zone.h) {
                if (zone.action === 'close') {
                    close();
                } else if (zone.action === 'select' && onSelectModel) {
                    onSelectModel(zone.model);
                }
                break;
            }
        }
    });

    function open() {
        isOpen = true;

        // Place le panneau juste devant les yeux de l'utilisateur à 0.95 m
        const cam = sceneEl.camera ? sceneEl.camera.el : document.querySelector('a-camera, [camera]');
        if (cam && cam.object3D) {
            const camPos = new window.THREE.Vector3();
            const camDir = new window.THREE.Vector3();
            cam.object3D.getWorldPosition(camPos);
            cam.object3D.getWorldDirection(camDir);
            camDir.negate();
            camDir.y = 0;
            camDir.normalize();

            const targetPos = camPos.clone().add(camDir.multiplyScalar(0.95));
            panel.object3D.position.copy(targetPos);
            panel.object3D.lookAt(camPos.x, targetPos.y, camPos.z);
        }

        render();
        panel.classList.add('cliquable');
        panel.setAttribute('visible', 'true');
        refreshRaycasters();
    }

    function close() {
        isOpen = false;
        panel.classList.remove('cliquable');
        panel.setAttribute('visible', 'false');
        refreshRaycasters();
    }

    render();

    return { open, close, el: panel };
}