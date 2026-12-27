// js/qaPopup.js — Pop-up Q&A en cartes verticales avec défilement horizontal
// Style sombre / cyan, rendu sur un seul <canvas> 2D haute résolution

const PLACEHOLDER_CARDS = [
    {
        title: 'CARD 01',
        body: 'Question placeholder 1. Click to inspect details or add your F1 data later.'
    },
    {
        title: 'CARD 02',
        body: 'Question placeholder 2. This card sits side by side in the horizontal deck.'
    },
    {
        title: 'CARD 03',
        body: 'Question placeholder 3. Four cards stay visible at once for easy VR reading.'
    },
    {
        title: 'CARD 04',
        body: 'Question placeholder 4. Use the arrows or scroll bar below to move right.'
    },
    {
        title: 'CARD 05',
        body: 'Question placeholder 5. Extra cards scroll horizontally without cluttering.'
    },
    {
        title: 'CARD 06',
        body: 'Question placeholder 6. Ready to be connected to data/f1.json when needed.'
    }
];

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;

    for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        if (ctx.measureText(testLine).width > maxWidth && i > 0) {
            ctx.fillText(line.trim(), x, curY);
            line = words[i] + ' ';
            curY += lineHeight;
        } else {
            line = testLine;
        }
    }
    ctx.fillText(line.trim(), x, curY);
}

function drawRoundedRect(ctx, x, y, w, h, r = 10) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function createHitZone(parent, { x, y, w, h, canvasW, canvasH, planeW, planeH, onClick }) {
    const btn = document.createElement('a-plane');
    const worldW = (w / canvasW) * planeW;
    const worldH = (h / canvasH) * planeH;
    const worldX = ((x + w / 2) / canvasW - 0.5) * planeW;
    const worldY = (0.5 - (y + h / 2) / canvasH) * planeH;

    btn.setAttribute('width', worldW);
    btn.setAttribute('height', worldH);
    btn.setAttribute('position', `${worldX} ${worldY} 0.008`);
    btn.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
    btn.addEventListener('click', onClick);
    parent.appendChild(btn);
    return btn;
}

export function initQaPopup({ sceneEl, cards = PLACEHOLDER_CARDS }) {
    if (!sceneEl) return null;

    const CANVAS_W = 1400;
    const CANVAS_H = 780;
    const PLANE_W = 1.85;
    const PLANE_H = 1.03;
    const VISIBLE_COUNT = 4;

    const popupEntity = document.createElement('a-entity');
    popupEntity.setAttribute('id', 'qa-popup');
    // Placé légèrement DEVANT le menu principal (#qa-menu est à z = -1.65)
    popupEntity.setAttribute('position', '0 1.25 -1.42');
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

    let scrollIndex = 0;
    const maxScroll = Math.max(0, cards.length - VISIBLE_COUNT);
    const hitZones = [];

    function refreshRaycasters() {
        ['hand-right', 'hand-left'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    function setInteractive(active) {
        hitZones.forEach((el) => {
            if (active) el.classList.add('cliquable');
            else el.classList.remove('cliquable');
        });
        refreshRaycasters();
    }

    function render() {
        const font = '"Segoe UI", Roboto, -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // 1. Fond sombre opaque / légèrement translucide
        ctx.fillStyle = 'rgba(5, 10, 16, 0.92)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Lueur subtile en bas à droite
        const glow = ctx.createRadialGradient(CANVAS_W * 0.85, CANVAS_H * 0.85, 30, CANVAS_W * 0.85, CANVAS_H * 0.85, 420);
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Cadre cyan fin
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, CANVAS_W - 4, CANVAS_H - 4);

        // 2. Titre + sous-ligne
        ctx.fillStyle = '#bae6fd';
        ctx.font = `800 44px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('QUESTIONS & ANSWERS', CANVAS_W / 2, 92);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(CANVAS_W / 2 - 270, 114);
        ctx.lineTo(CANVAS_W / 2 + 270, 114);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `700 28px ${font}`;
        ctx.fillText('Explore the deck:', CANVAS_W / 2, 162);

        // 3. Bouton CLOSE en haut à droite
        const closeX = CANVAS_W - 150;
        const closeY = 34;
        const closeW = 114;
        const closeH = 50;
        drawRoundedRect(ctx, closeX, closeY, closeW, closeH, 8);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 20px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('CLOSE X', closeX + closeW / 2, closeY + 32);

        // 4. Cartes verticales (4 visibles côte à côte)
        const cardW = 266;
        const cardH = 420;
        const gap = 26;
        const totalW = VISIBLE_COUNT * cardW + (VISIBLE_COUNT - 1) * gap;
        const startX = (CANVAS_W - totalW) / 2;
        const cardY = 200;

        for (let i = 0; i < VISIBLE_COUNT; i++) {
            const card = cards[scrollIndex + i];
            if (!card) continue;

            const x = startX + i * (cardW + gap);
            drawRoundedRect(ctx, x, cardY, cardW, cardH, 10);
            ctx.fillStyle = 'rgba(8, 15, 24, 0.88)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Titre de la carte
            ctx.fillStyle = '#ffffff';
            ctx.font = `800 32px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(card.title, x + cardW / 2, cardY + 62);

            // Ligne d'accent cyan discrète sous le titre
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x + 36, cardY + 84);
            ctx.lineTo(x + cardW - 36, cardY + 84);
            ctx.stroke();

            // Texte de la carte
            ctx.fillStyle = 'rgba(226, 232, 240, 0.90)';
            ctx.font = `400 22px ${font}`;
            wrapText(ctx, card.body, x + cardW / 2, cardY + 132, cardW - 44, 34);
        }

        // 5. Flèches de défilement horizontal < et >
        const arrowY = cardY + cardH / 2 - 42;
        const arrowW = 58;
        const arrowH = 84;

        // Flèche gauche <
        drawRoundedRect(ctx, 26, arrowY, arrowW, arrowH, 10);
        ctx.fillStyle = scrollIndex > 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.4)';
        ctx.fill();
        ctx.strokeStyle = scrollIndex > 0 ? '#38bdf8' : 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = scrollIndex > 0 ? '#ffffff' : 'rgba(255, 255, 255, 0.3)';
        ctx.font = `800 38px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('<', 26 + arrowW / 2, arrowY + 55);

        // Flèche droite >
        const rightArrowX = CANVAS_W - 26 - arrowW;
        drawRoundedRect(ctx, rightArrowX, arrowY, arrowW, arrowH, 10);
        ctx.fillStyle = scrollIndex < maxScroll ? 'rgba(56, 189, 248, 0.25)' : 'rgba(15, 23, 42, 0.4)';
        ctx.fill();
        ctx.strokeStyle = scrollIndex < maxScroll ? '#38bdf8' : 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = scrollIndex < maxScroll ? '#ffffff' : 'rgba(255, 255, 255, 0.3)';
        ctx.font = `800 38px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('>', rightArrowX + arrowW / 2, arrowY + 55);

        // 6. Barre de défilement horizontale (scrollbar cyan) en bas
        const trackX = startX;
        const trackY = cardY + cardH + 54;
        const trackW = totalW;
        const trackH = 12;

        drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 6);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();

        const thumbRatio = Math.min(1, VISIBLE_COUNT / Math.max(1, cards.length));
        const thumbW = Math.max(80, trackW * thumbRatio);
        const scrollProgress = maxScroll > 0 ? scrollIndex / maxScroll : 0;
        const thumbX = trackX + scrollProgress * (trackW - thumbW);

        drawRoundedRect(ctx, thumbX, trackY, thumbW, trackH, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();

        // Compteur discret en bas
        ctx.fillStyle = 'rgba(186, 230, 253, 0.8)';
        ctx.font = `600 20px ${font}`;
        ctx.textAlign = 'center';
        const firstShown = scrollIndex + 1;
        const lastShown = Math.min(cards.length, scrollIndex + VISIBLE_COUNT);
        ctx.fillText(`${firstShown}–${lastShown} / ${cards.length}`, CANVAS_W / 2, trackY + 46);

        texture.needsUpdate = true;
    }

    function open() {
        scrollIndex = 0;
        popupEntity.setAttribute('visible', 'true');
        setInteractive(true);
        render();
    }

    function close() {
        popupEntity.setAttribute('visible', 'false');
        setInteractive(false);
    }

    // Zones cliquables (désactivées tant que le pop-up est fermé)
    // 1. CLOSE X
    hitZones.push(createHitZone(popupEntity, {
        x: CANVAS_W - 150, y: 34, w: 114, h: 50,
        canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
        onClick: close
    }));

    // 2. Flèche gauche <
    hitZones.push(createHitZone(popupEntity, {
        x: 26, y: 200 + 210 - 42, w: 58, h: 84,
        canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
        onClick: () => {
            if (scrollIndex > 0) {
                scrollIndex--;
                render();
            }
        }
    }));

    // 3. Flèche droite >
    hitZones.push(createHitZone(popupEntity, {
        x: CANVAS_W - 26 - 58, y: 200 + 210 - 42, w: 58, h: 84,
        canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
        onClick: () => {
            if (scrollIndex < maxScroll) {
                scrollIndex++;
                render();
            }
        }
    }));

    render();

    return { el: popupEntity, open, close };
}