// js/qaMenu.js — Menu Q&A style sci-fi / Void Runner

import { initModelsPopup } from './modelsPopup.js';
import { initQaPopup } from './qaPopup.js';
import { initQaAnswerModal } from './qaAnswerModal.js';

function drawChamferedRect(ctx, x, y, w, h, cut = 14) {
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

function createHitZone(parent, { x, y, w, h, canvasW = 1280, canvasH = 760, planeW = 1.75, planeH = 1.04, onClick }) {
    const btn = document.createElement('a-plane');
    const worldW = (w / canvasW) * planeW;
    const worldH = (h / canvasH) * planeH;
    const worldX = ((x + w / 2) / canvasW - 0.5) * planeW;
    const worldY = (0.5 - (y + h / 2) / canvasH) * planeH;

    btn.setAttribute('width', worldW);
    btn.setAttribute('height', worldH);
    btn.setAttribute('position', `${worldX} ${worldY} 0.008`);
    btn.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
    btn.classList.add('cliquable');
    btn.addEventListener('click', onClick);
    parent.appendChild(btn);
    return btn;
}

export function initQaMenu({ sceneEl }) {
    if (!sceneEl) return null;

    const CANVAS_W = 1280;
    const CANVAS_H = 760;
    const PLANE_W = 1.75;
    const PLANE_H = 1.04;

    const menuEntity = document.createElement('a-entity');
    menuEntity.setAttribute('id', 'qa-menu');
    menuEntity.setAttribute('position', '0 1.25 -1.65');
    sceneEl.appendChild(menuEntity);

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
    menuEntity.setObject3D('mesh', new THREE.Mesh(geo, mat));

    const answerModal = initQaAnswerModal({ sceneEl });

    const qaPopup = initQaPopup({
        sceneEl,
        onSeeAnswer: ({ card }) => {
            if (answerModal) answerModal.open(card);
        }
    });

    // Cache des modèles + suivi du modèle actuellement affiché
    const modelCache = {};
    let currentModelEl = null;

    function getActiveModelEl() {
        if (currentModelEl) return currentModelEl;
        const defaultEl = document.getElementById('f1-model');
        if (defaultEl) {
            if (!defaultEl.hasAttribute('auto-explode')) {
                defaultEl.setAttribute('auto-explode', '');
            }
            currentModelEl = defaultEl;
        }
        return currentModelEl;
    }

    function placeModelInFront(model) {
        const root = document.getElementById('f1-root');
        const defaultModelEl = document.getElementById('f1-model');
        if (!root || !defaultModelEl) return;

        // S'assure que le modèle de base a bien auto-explode
        const defaultSrc = defaultModelEl.getAttribute('gltf-model');
        if (defaultSrc && !modelCache[defaultSrc]) {
            if (!defaultModelEl.hasAttribute('auto-explode')) {
                defaultModelEl.setAttribute('auto-explode', '');
            }
            modelCache[defaultSrc] = defaultModelEl;
        }

        if (model && model.glb) {
            // Cache tous les modèles
            Object.values(modelCache).forEach((el) => {
                el.setAttribute('visible', 'false');
            });

            // Crée le nouveau modèle une seule fois avec auto-explode
            if (!modelCache[model.glb]) {
                const newEl = document.createElement('a-entity');
                newEl.setAttribute('gltf-model', model.glb);
                newEl.setAttribute('auto-explode', '');

                const baseScale = defaultModelEl.getAttribute('scale');
                const baseRot = defaultModelEl.getAttribute('rotation');
                if (baseScale) newEl.setAttribute('scale', baseScale);
                if (baseRot) newEl.setAttribute('rotation', baseRot);

                root.appendChild(newEl);
                modelCache[model.glb] = newEl;
            }

            currentModelEl = modelCache[model.glb];
            currentModelEl.setAttribute('visible', 'true');
        }

        // Place le modèle à 1.1 m devant les yeux
        const cam = sceneEl.camera ? sceneEl.camera.el : document.querySelector('a-camera, [camera]');
        if (cam && cam.object3D) {
            const camPos = new window.THREE.Vector3();
            const camDir = new window.THREE.Vector3();
            cam.object3D.getWorldPosition(camPos);
            cam.object3D.getWorldDirection(camDir);
            camDir.negate();
            camDir.y = 0;
            camDir.normalize();

            const targetPos = camPos.clone().add(camDir.multiplyScalar(1.1));
            targetPos.y = Math.max(0.6, camPos.y - 0.35);
            root.object3D.position.copy(targetPos);
        }

        root.setAttribute('visible', 'true');
        refreshRaycasters();
    }

    const modelsPopup = initModelsPopup({
        sceneEl,
        onSelectModel: (model) => {
            console.log('[3D MODELS] Sélectionné :', model.name, model.glb);
            if (modelsPopup) modelsPopup.close();
            if (qaPopup) qaPopup.close();
            if (answerModal) answerModal.close();
            placeModelInFront(model);
        }
    });

    let activeTab = 'home';

    const buttons = [
        { id: 'qa', label: 'Explore Q&A' },
        { id: 'models', label: 'Explore 3D Models' },
        { id: 'exploded', label: 'Exploded View' },
        { id: 'home', label: 'Home' }
    ];

    const btnX = 56;
    const btnW = 360;
    const btnH = 74;
    const startY = 205;
    const gap = 24;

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

        ctx.fillStyle = 'rgba(8, 15, 22, 0.78)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const glow = ctx.createRadialGradient(CANVAS_W * 0.65, CANVAS_H * 0.45, 40, CANVAS_W * 0.65, CANVAS_H * 0.45, CANVAS_W * 0.55);
        glow.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, CANVAS_W - 4, CANVAS_H - 4);

        ctx.fillStyle = '#38bdf8';
        ctx.font = `900 54px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText('FORMULA 1', 56, 108);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 20px ${font}`;
        ctx.fillText('INTERACTIVE ARCHIVE', 58, 140);

        buttons.forEach((b, i) => {
            const y = startY + i * (btnH + gap);
            const isActive = activeTab === b.id;

            drawChamferedRect(ctx, btnX, y, btnW, btnH, 12);
            ctx.fillStyle = isActive ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.65)';
            ctx.fill();
            ctx.strokeStyle = isActive ? '#38bdf8' : 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = isActive ? 3 : 2;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = `700 24px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText(b.label.toUpperCase(), btnX + 26, y + 46);

            ctx.beginPath();
            ctx.arc(btnX + btnW - 34, y + btnH / 2, 11, 0, Math.PI * 2);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            if (isActive) {
                ctx.beginPath();
                ctx.arc(btnX + btnW - 34, y + btnH / 2, 5, 0, Math.PI * 2);
                ctx.fillStyle = '#38bdf8';
                ctx.fill();
            }
        });

        const rightX = 500;
        const rightW = CANVAS_W - rightX - 64;
        const centerX = rightX + rightW / 2;

        ctx.textAlign = 'center';

        if (activeTab === 'models') {
            ctx.fillStyle = '#38bdf8';
            ctx.font = `900 46px ${font}`;
            ctx.fillText('3D MODELS', centerX, 270);
            ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
            ctx.font = `400 26px ${font}`;
            wrapText(ctx, 'Select a model to display it in front of you.', centerX, 345, rightW - 40, 40);
        } else if (activeTab === 'exploded') {
            ctx.fillStyle = '#38bdf8';
            ctx.font = `900 46px ${font}`;
            ctx.fillText('EXPLODED VIEW', centerX, 270);
            ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
            ctx.font = `400 26px ${font}`;
            const activeEl = getActiveModelEl();
            const isExp = activeEl?.components['auto-explode']?.isExploded;
            wrapText(
                ctx,
                isExp ? 'Current model is exploded. Click again to reassemble.' : 'Current model is assembled. Click again to explode.',
                centerX,
                345,
                rightW - 40,
                40
            );
        } else {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.font = `700 32px ${font}`;
            ctx.fillText('WELCOME TO', centerX, 245);

            ctx.fillStyle = '#38bdf8';
            ctx.font = `900 58px ${font}`;
            ctx.fillText('FORMULA 1', centerX, 308);

            ctx.fillStyle = 'rgba(226, 232, 240, 0.90)';
            ctx.font = `400 26px ${font}`;
            wrapText(
                ctx,
                'Select "Explore Q&A" on the left to open the interactive cards deck.',
                centerX,
                388,
                rightW - 40,
                40
            );
        }

        const quitX = 56;
        const quitY = CANVAS_H - 108;
        const quitW = 210;
        const quitH = 60;
        drawChamferedRect(ctx, quitX, quitY, quitW, quitH, 10);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = `700 22px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('<-  QUIT', quitX + quitW / 2, quitY + 38);

        texture.needsUpdate = true;
        refreshRaycasters();
    }

    buttons.forEach((b, i) => {
        const y = startY + i * (btnH + gap);
        createHitZone(menuEntity, {
            x: btnX, y, w: btnW, h: btnH,
            onClick: () => {
                activeTab = b.id;
                if (b.id === 'qa') {
                    if (qaPopup) qaPopup.open();
                    if (modelsPopup) modelsPopup.close();
                } else if (b.id === 'models') {
                    if (qaPopup) qaPopup.close();
                    if (answerModal) answerModal.close();
                    if (modelsPopup) modelsPopup.open();
                } else if (b.id === 'exploded') {
                    if (qaPopup) qaPopup.close();
                    if (answerModal) answerModal.close();
                    if (modelsPopup) modelsPopup.close();

                    // Déclenche la vue éclatée UNIQUEMENT sur la voiture affichée devant toi
                    const activeEl = getActiveModelEl();
                    if (activeEl && activeEl.components && activeEl.components['auto-explode']) {
                        activeEl.components['auto-explode'].toggle();
                    }
                } else {
                    if (qaPopup) qaPopup.close();
                    if (answerModal) answerModal.close();
                    if (modelsPopup) modelsPopup.close();
                }
                render();
            }
        });
    });

    render();
    return menuEntity;
}