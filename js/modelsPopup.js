export function initModelsPopup({ sceneEl, onSelectModel }) {
    const W = 1024;
    const H = 640;
    const PER_PAGE = 4;

    // Liste des modèles affichés dans la galerie
    // Liste des modèles affichés dans la galerie
    const models = [
        {
            id: 'f1',
            name: 'F1',
            glb: 'f1.glb',
            thumb: 'assets/f1_base.png',
            status: 'READY'
        }
    ];

    let page = 0;
    let isOpen = false;
    const totalPages = Math.max(1, Math.ceil(models.length / PER_PAGE));

    // Chargement de la miniature transparente F1
    const thumbImg = new Image();
    thumbImg.src = 'assets/f1_base.png';
    thumbImg.onload = () => render();

    // Création du canvas hors écran
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const texture = new window.THREE.CanvasTexture(canvas);
    texture.encoding = window.THREE.sRGBEncoding;

    // Création du panneau A-Frame
    const panel = document.createElement('a-plane');
    panel.setAttribute('width', '1.6');
    panel.setAttribute('height', '1.0');
    panel.setAttribute('position', '0 1.6 -1.8');
    panel.setAttribute('visible', 'false');
    panel.setAttribute('class', 'raycastable');
    panel.setAttribute('material', {
        shader: 'flat',
        transparent: true,
        opacity: 1,
        side: 'double'
    });
    sceneEl.appendChild(panel);

    // Associer la texture Canvas au mesh A-Frame
    panel.addEventListener('loaded', () => {
        const mesh = panel.getObject3D('mesh');
        if (mesh) {
            mesh.material.map = texture;
            mesh.material.needsUpdate = true;
        }
    });

    // Helper pour dessiner un rectangle à coins biseautés (style HUD cyan)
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

    // Zones cliquables enregistrées à chaque rendu
    let hitZones = [];

    function render() {
        hitZones = [];
        const font = 'system-ui, -apple-system, sans-serif';

        ctx.clearRect(0, 0, W, H);

        // Fond principal HUD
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
        ctx.fillText('3D MODELS', 44, 62);

        // Bouton Fermer (X)
        const closeBox = { x: W - 96, y: 26, w: 56, h: 48 };
        drawChamferRect(closeBox.x, closeBox.y, closeBox.w, closeBox.h, 8);
        ctx.fillStyle = 'rgba(0, 245, 255, 0.12)';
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
        ctx.moveTo(40, 90);
        ctx.lineTo(W - 40, 90);
        ctx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Grille 2x2 des modèles
        const startX = 48;
        const startY = 120;
        const gap = 28;
        const cellW = (W - startX * 2 - gap) / 2;
        const cellH = 200;
        const thumbH = 148;

        const slice = models.slice(page * PER_PAGE, (page + 1) * PER_PAGE);

        slice.forEach((model, i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const x = startX + col * (cellW + gap);
            const y = startY + row * (cellH + gap);

            drawChamferRect(x, y, cellW, cellH, 14);
            ctx.fillStyle = 'rgba(0, 245, 255, 0.08)';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(0, 245, 255, 0.65)';
            ctx.stroke();

            // Affichage de la miniature transparente si chargée, sinon nom en texte
            if (thumbImg.complete && thumbImg.naturalWidth > 0) {
                const pad = 8;
                const maxW = cellW - pad * 2;
                const maxH = thumbH - pad * 2;
                const ratio = Math.min(maxW / thumbImg.naturalWidth, maxH / thumbImg.naturalHeight);
                const dw = thumbImg.naturalWidth * ratio;
                const dh = thumbImg.naturalHeight * ratio;
                ctx.drawImage(thumbImg, x + (cellW - dw) / 2, y + (thumbH - dh) / 2, dw, dh);
            } else {
                ctx.fillStyle = model.status === 'READY' ? '#00f5ff' : 'rgba(224, 255, 255, 0.75)';
                ctx.font = `900 30px ${font}`;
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

        // Pagination en bas (si plus d'une page)
        ctx.fillStyle = 'rgba(224, 255, 255, 0.7)';
        ctx.font = `600 20px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText(`PAGE ${page + 1} / ${totalPages}`, W / 2, H - 24);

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
        render();
        panel.setAttribute('visible', 'true');
    }

    function close() {
        isOpen = false;
        panel.setAttribute('visible', 'false');
    }

    render();

    return { open, close, el: panel };
}