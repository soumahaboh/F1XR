// js/f1AnswerCard.js — Cadre réponse style HUD sci-fi centré devant les yeux
// Reprend la forme biseautée avec grille de fond et accents lumineux

import { UI_FONT } from '../../share/fonts.js';
import { UI_THEME } from '../../share/uiTheme.js';

function drawOctagonPath(ctx, x, y, w, h, cut = 34) {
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

export function initF1AnswerCard({ sceneEl }) {
    if (!sceneEl) return null;

    const CANVAS_W = 1024;
    const CANVAS_H = 380;
    const PLANE_W = 1.25;
    const PLANE_H = 0.46;

    const answerCardEl = document.createElement('a-entity');
    answerCardEl.setAttribute('id', 'f1-answer-card');
    // Placé devant les cartes (#f1-question-cards est à z = -1.42), centré devant les yeux
    answerCardEl.setAttribute('position', '0 1.25 -1.18');
    answerCardEl.setAttribute('visible', 'false');
    sceneEl.appendChild(answerCardEl);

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
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 10; // Force l'affichage DEVANT le panneau des cartes
    answerCardEl.setObject3D('mesh', mesh);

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

    function render({ title = 'CARD 01', answer = 'Answer placeholder.' }) {
        const font = UI_FONT;
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        const padX = 28;
        const padY = 24;
        const boxW = CANVAS_W - padX * 2;
        const boxH = CANVAS_H - padY * 2;
        const cut = 40;

        // 1. Fond sombre + grille subtile découpée dans la forme octogonale
        ctx.save();
        drawOctagonPath(ctx, padX, padY, boxW, boxH, cut);
        ctx.fillStyle = UI_THEME.bgDark;
        ctx.fill();
        ctx.clip();

        // Grille technique
        ctx.strokeStyle = UI_THEME.ultraLight;
        ctx.lineWidth = 1.5;
        const step = 44;
        for (let gx = padX; gx < padX + boxW; gx += step) {
            ctx.beginPath();
            ctx.moveTo(gx, padY);
            ctx.lineTo(gx, padY + boxH);
            ctx.stroke();
        }
        for (let gy = padY; gy < padY + boxH; gy += step) {
            ctx.beginPath();
            ctx.moveTo(padX, gy);
            ctx.lineTo(padX + boxW, gy);
            ctx.stroke();
        }

        // Lueur radiale centrale discrète
        const glow = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 40, CANVAS_W / 2, CANVAS_H / 2, boxW * 0.55);
        glow.addColorStop(0, UI_THEME.ultraLight);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(padX, padY, boxW, boxH);
        ctx.restore();

        // 2. Contour lumineux
        drawOctagonPath(ctx, padX, padY, boxW, boxH, cut);
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 5;
        ctx.stroke();

        // 3. Segments d'accent épais (style HUD)
        ctx.fillStyle = UI_THEME.baseColor;
        // Haut
        ctx.fillRect(padX + 180, padY - 7, 170, 10);
        ctx.fillRect(padX + boxW - 350, padY - 7, 170, 10);
        // Bas
        ctx.fillRect(padX + 180, padY + boxH - 3, 170, 10);
        ctx.fillRect(padX + boxW - 350, padY + boxH - 3, 170, 10);
        // Côtés gauche / droit
        ctx.fillRect(padX - 8, padY + boxH / 2 - 58, 12, 116);
        ctx.fillRect(padX + boxW - 4, padY + boxH / 2 - 58, 12, 116);

        // 4. Zone gauche : Titre + badge "ANSWER"
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `900 44px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText(title, padX + 54, CANVAS_H / 2 - 8);

        // Petit badge lumineux "ANSWER"
        const badgeX = padX + 54;
        const badgeY = CANVAS_H / 2 + 12;
        ctx.fillStyle = UI_THEME.baseColor;
        ctx.fillRect(badgeX, badgeY, 148, 42);
        ctx.fillStyle = UI_THEME.bgDark;
        ctx.font = `900 22px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('ANSWER', badgeX + 74, badgeY + 29);

        // Séparateur vertical subtil
        ctx.strokeStyle = UI_THEME.light;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX + 310, padY + 64);
        ctx.lineTo(padX + 310, padY + boxH - 64);
        ctx.stroke();

        // 5. Zone droite : texte de la réponse
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `500 28px ${font}`;
        ctx.textAlign = 'left';
        wrapText(ctx, answer, padX + 345, padY + 128, boxW - 405, 42);

        // 6. Bouton CLOSE X discret en haut à droite
        const closeX = padX + boxW - 148;
        const closeY = padY + 24;
        ctx.fillStyle = UI_THEME.ultraLight;
        ctx.fillRect(closeX, closeY, 102, 38);
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 2;
        ctx.strokeRect(closeX, closeY, 102, 38);
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `700 17px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('CLOSE X', closeX + 51, closeY + 25);

        texture.needsUpdate = true;
    }

    function open(card) {
        render({
            title: card?.title || 'CARD',
            answer: card?.answer || card?.body || 'Answer will be displayed here.'
        });
        answerCardEl.setAttribute('visible', 'true');
        setInteractive(true);
    }

    function close() {
        answerCardEl.setAttribute('visible', 'false');
        setInteractive(false);
    }

    // Hit zone : bouton CLOSE X
    hitZones.push(createHitZone(answerCardEl, {
        x: CANVAS_W - 28 - 148, y: 24 + 24, w: 102, h: 38,
        canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
        onClick: close
    }));

    return { el: answerCardEl, open, close };
}