// js/otherF1Model.js — Carrousel horizontal avec glissement fluide (420 ms)

import { UI_FONT, onFontReady } from '../../share/fonts.js';

export function initOtherF1Model({ sceneEl, onSelectModel }) {
    const W = 1280;
    const H = 560;
    const VISIBLE_COUNT = 3; // Nombre de cartes visibles simultanément

    // Pour ajouter un nouveau modèle, copie-colle juste une ligne ici :
    const models = [
        { id: 'f1_1', name: 'F1 Concept', glb: 'f1.glb', thumb: '../f1/assets/f1_base.png', status: 'READY' },
        { id: 'amr23', name: 'AMR23', glb: 'amr23.glb', thumb: '../f1/assets/amr23.png', status: 'READY' },
        { id: 'f1_3', name: 'F1 #3', glb: 'f1.glb', thumb: '../f1/assets/f1_base.png', status: 'READY' },
        { id: 'f1_4', name: 'F1 #4', glb: 'f1.glb', thumb: '../f1/assets/f1_base.png', status: 'READY' },
        { id: 'f1_5', name: 'F1 #5', glb: 'f1.glb', thumb: '../f1/assets/f1_base.png', status: 'READY' },
        { id: 'f1_6', name: 'F1 #6', glb: 'f1.glb', thumb: '../f1/assets/f1_base.png', status: 'READY' }
    ];

    let targetIndex = 0;       // Index cible (entier)
    let scrollOffset = 0;      // Position animée (décimale)
    let animStartVal = 0;      // Position au début de l'animation
    let animStartTime = 0;     // Timestamp du début
    let animTimer = null;      // Timer d'animation
    const ANIM_DURATION = 420; // Durée en ms (bien visible et fluide)
    let isOpen = false;
    const maxStart = Math.max(0, models.length - VISIBLE_COUNT);

    // Cache des miniatures
    const thumbCache = {};
    models.forEach((m) => {
        if (!thumbCache[m.thumb]) {
            const img = new Image();
            img.src = m.thumb;
            img.onload = () => render();
            thumbCache[m.thumb] = img;
        }
    });

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const texture = new window.THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const panel = document.createElement('a-plane');
    panel.setAttribute('id', 'other-f1-model');
    panel.setAttribute('width', '1.50');
    panel.setAttribute('height', '0.66');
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

    function startAnimation() {
        if (animTimer) {
            clearInterval(animTimer);
            animTimer = null;
        }

        animStartVal = scrollOffset;
        animStartTime = performance.now();

        animTimer = setInterval(() => {
            const elapsed = performance.now() - animStartTime;
            const t = Math.min(1, elapsed / ANIM_DURATION);
            // Courbe douce ease-out cubic
            const eased = 1 - Math.pow(1 - t, 3);

            scrollOffset = animStartVal + (targetIndex - animStartVal) * eased;
            render();

            if (t >= 1) {
                scrollOffset = targetIndex;
                render();
                clearInterval(animTimer);
                animTimer = null;
            }
        }, 16); // ~60 images/seconde, fonctionne même en WebXR/VR
    }

    let hitZones = [];

    function render() {
        hitZones = [];
        const font = UI_FONT;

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

        // Boutons flèches gauche / droite
        const arrowW = 64;
        const arrowH = 140;
        const arrowY = 230;
        const canPrev = targetIndex > 0;
        const canNext = targetIndex < maxStart;

        const prevBox = { x: 24, y: arrowY, w: arrowW, h: arrowH };
        drawChamferRect(prevBox.x, prevBox.y, prevBox.w, prevBox.h, 12);
        ctx.fillStyle = canPrev ? 'rgba(0, 245, 255, 0.18)' : 'rgba(15, 23, 42, 0.35)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = canPrev ? '#00f5ff' : 'rgba(0, 245, 255, 0.25)';
        ctx.stroke();
        ctx.fillStyle = canPrev ? '#00f5ff' : 'rgba(0, 245, 255, 0.3)';
        ctx.font = `900 42px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('‹', prevBox.x + prevBox.w / 2, prevBox.y + arrowH / 2 + 14);
        if (canPrev) hitZones.push({ ...prevBox, action: 'prev' });

        const nextBox = { x: W - 24 - arrowW, y: arrowY, w: arrowW, h: arrowH };
        drawChamferRect(nextBox.x, nextBox.y, nextBox.w, nextBox.h, 12);
        ctx.fillStyle = canNext ? 'rgba(0, 245, 255, 0.18)' : 'rgba(15, 23, 42, 0.35)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = canNext ? '#00f5ff' : 'rgba(0, 245, 255, 0.25)';
        ctx.stroke();
        ctx.fillStyle = canNext ? '#00f5ff' : 'rgba(0, 245, 255, 0.3)';
        ctx.font = `900 42px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('›', nextBox.x + nextBox.w / 2, nextBox.y + arrowH / 2 + 14);
        if (canNext) hitZones.push({ ...nextBox, action: 'next' });

        // Zone de défilement découpée (clip) pour les cartes
        const areaX = 112;
        const areaW = W - areaX * 2;
        const gap = 28;
        const cardW = (areaW - gap * (VISIBLE_COUNT - 1)) / VISIBLE_COUNT;
        const cardH = 340;
        const cardY = 130;
        const thumbH = 260;
        const step = cardW + gap;

        ctx.save();
        ctx.beginPath();
        ctx.rect(areaX - 4, cardY - 6, areaW + 8, cardH + 12);
        ctx.clip();

        models.forEach((model, i) => {
            const x = areaX + (i - scrollOffset) * step;
            const y = cardY;

            // Ne dessine pas les cartes complètement hors de la fenêtre visible
            if (x + cardW < areaX - 20 || x > areaX + areaW + 20) return;

            drawChamferRect(x, y, cardW, cardH, 16);
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = 'rgba(0, 245, 255, 0.75)';
            ctx.stroke();

            // Miniature transparente
            const img = thumbCache[model.thumb];
            if (img && img.complete && img.naturalWidth > 0) {
                const pad = 14;
                const maxW = cardW - pad * 2;
                const maxH = thumbH - pad * 2;
                const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
                const dw = img.naturalWidth * ratio;
                const dh = img.naturalHeight * ratio;
                ctx.drawImage(img, x + (cardW - dw) / 2, y + (thumbH - dh) / 2, dw, dh);
            } else {
                ctx.fillStyle = model.status === 'READY' ? '#00f5ff' : 'rgba(224, 255, 255, 0.75)';
                ctx.font = `900 28px ${font}`;
                ctx.textAlign = 'center';
                ctx.fillText(model.name, x + cardW / 2, y + thumbH / 2 + 10);
            }

            // Nom du modèle en bas de la carte
            ctx.fillStyle = '#e0ffff';
            ctx.font = `700 24px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(model.name, x + cardW / 2, y + cardH - 28);

            // Zone cliquable limitée à la partie visible dans la fenêtre
            const hitX = Math.max(areaX, x);
            const hitRight = Math.min(areaX + areaW, x + cardW);
            if (hitRight > hitX) {
                hitZones.push({ x: hitX, y, w: hitRight - hitX, h: cardH, action: 'select', model });
            }
        });

        ctx.restore();

        // Indicateur de position en bas
        const endShown = Math.min(models.length, targetIndex + VISIBLE_COUNT);
        ctx.fillStyle = 'rgba(224, 255, 255, 0.7)';
        ctx.font = `600 18px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${targetIndex + 1} - ${endShown} / ${models.length}`, W / 2, H - 24);

        texture.needsUpdate = true;
    }

    panel.addEventListener('click', (evt) => {
        if (!isOpen || !evt.detail?.intersection?.uv) return;
        const uv = evt.detail.intersection.uv;
        const px = uv.x * W;
        const py = (1 - uv.y) * H;

        for (const zone of hitZones) {
            if (px >= zone.x && px <= zone.x + zone.w && py >= zone.y && py <= zone.y + zone.h) {
                if (zone.action === 'close') {
                    close();
                } else if (zone.action === 'prev' && targetIndex > 0) {
                    targetIndex--;
                    startAnimation();
                } else if (zone.action === 'next' && targetIndex < maxStart) {
                    targetIndex++;
                    startAnimation();
                } else if (zone.action === 'select' && onSelectModel) {
                    onSelectModel(zone.model);
                }
                break;
            }
        }
    });

    function open() {
        isOpen = true;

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
        if (animTimer) {
            clearInterval(animTimer);
            animTimer = null;
        }
        panel.classList.remove('cliquable');
        panel.setAttribute('visible', 'false');
        refreshRaycasters();
    }

    render();
    onFontReady(() => render());

    return { open, close, el: panel };
}