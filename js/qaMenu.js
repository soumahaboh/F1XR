// js/qaMenu.js — Menu MODE SELECT style HUD sci-fi (colonnes gauche/droite, 100% Canvas 2D interactif)

import { initModelsPopup } from './modelsPopup.js';
import { initQaPopup } from './qaPopup.js';
import { initQaAnswerModal } from './qaAnswerModal.js';

function drawChamferedRect(ctx, x, y, w, h, cut = 18) {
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

function createHitZone(parent, { x, y, w, h, canvasW = 1408, canvasH = 792, planeW = 1.92, planeH = 1.08, onClick }) {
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

    const CANVAS_W = 1408;
    const CANVAS_H = 792;
    const PLANE_W = 1.92;
    const PLANE_H = 1.08;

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

    // Image de fond F1 optionnelle (remplace le chemin quand tu auras ton image)
    let bgImage = null;
    const bgLoader = new Image();
    bgLoader.onload = () => {
        bgImage = bgLoader;
        render();
    };
    // Décommente et mets ton image ici plus tard :
    // bgLoader.src = 'assets/bg_f1.jpg';

    const answerModal = initQaAnswerModal({ sceneEl });
    const qaPopup = initQaPopup({
        sceneEl,
        onSeeAnswer: ({ card }) => {
            if (answerModal) answerModal.open(card);
        }
    });

    const modelCache = {};

    function refreshRaycasters() {
        ['hand-right', 'hand-left', 'hand-right-tracking', 'hand-left-tracking'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    function placeModelInFront(model) {
        const root = document.getElementById('f1-root');
        const defaultModelEl = document.getElementById('f1-assemblee');
        if (!root || !defaultModelEl) return;

        const defaultSrc = defaultModelEl.getAttribute('gltf-model');
        if (defaultSrc && !modelCache[defaultSrc]) {
            modelCache[defaultSrc] = defaultModelEl;
        }

        if (model && model.glb) {
            Object.values(modelCache).forEach((el) => el.setAttribute('visible', 'false'));

            if (!modelCache[model.glb]) {
                const newEl = document.createElement('a-entity');
                newEl.setAttribute('gltf-model', model.glb);
                const baseScale = defaultModelEl.getAttribute('scale');
                const baseRot = defaultModelEl.getAttribute('rotation');
                if (baseScale) newEl.setAttribute('scale', baseScale);
                if (baseRot) newEl.setAttribute('rotation', baseRot);
                root.appendChild(newEl);
                modelCache[model.glb] = newEl;
            }
            modelCache[model.glb].setAttribute('visible', 'true');
        }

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
            if (modelsPopup) modelsPopup.close();
            if (qaPopup) qaPopup.close();
            if (answerModal) answerModal.close();
            placeModelInFront(model);
        }
    });

    let activeTab = 'home';
    let isExploded = false;
    let isAutoRotating = true;

    // 2 grandes cartes à gauche
    const mainCards = [
        {
            id: 'qa',
            title: 'EXPLORE Q&A',
            subtitle: 'TECHNICAL TRIVIA  •  HISTORICAL RECORDS  •  FAQ',
            desc: 'Browse the interactive question and answer cards about F1 engineering, aerodynamics, and race history.',
            x: 84, y: 274, w: 690, h: 196
        },
        {
            id: 'models',
            title: 'EXPLORE 3D MODELS',
            subtitle: 'INTERACTIVE 3D VIEWER  •  MULTIPLE VEHICLES',
            desc: 'Inspect high-fidelity Formula 1 cars, aerodynamic assemblies, and mechanical components.',
            x: 84, y: 506, w: 690, h: 196
        }
    ];

    // 4 sous-modes empilés à droite
    const subCards = [
        {
            id: 'explode',
            title: 'EXPLODE VIEW',
            desc: 'Deconstruct vehicle assembly into mechanical components.',
            x: 822, y: 112, w: 482, h: 126
        },
        {
            id: 'reset',
            title: 'RESET VIEW',
            desc: 'Restore default camera angle, zoom, and F1 orientation.',
            x: 822, y: 268, w: 482, h: 126
        },
        {
            id: 'rotate',
            title: 'AUTO ROTATE',
            desc: 'Toggle continuous 360° showcase turntable rotation.',
            x: 822, y: 424, w: 482, h: 126
        },
        {
            id: 'home',
            title: 'HOME',
            desc: 'Close all popups and return to the main overview.',
            x: 822, y: 580, w: 482, h: 126
        }
    ];

    function render() {
        const font = '"Segoe UI", Roboto, -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // 1. Fond sombre translucide (ou image de F1 si chargée)
        ctx.fillStyle = 'rgba(4, 14, 22, 0.88)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        if (bgImage) {
            ctx.save();
            ctx.globalAlpha = 0.28;
            ctx.drawImage(bgImage, 0, 0, CANVAS_W, CANVAS_H);
            ctx.restore();
        }

        // Lueur cyan subtile en fond
        const glow = ctx.createRadialGradient(CANVAS_W * 0.35, CANVAS_H * 0.45, 60, CANVAS_W * 0.35, CANVAS_H * 0.45, 680);
        glow.addColorStop(0, 'rgba(0, 225, 255, 0.12)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Grille technique très légère
        ctx.strokeStyle = 'rgba(0, 225, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < CANVAS_W; gx += 48) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, CANVAS_H);
            ctx.stroke();
        }
        for (let gy = 0; gy < CANVAS_H; gy += 48) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(CANVAS_W, gy);
            ctx.stroke();
        }

        // 2. Cadre principal HUD cyan biseauté
        drawChamferedRect(ctx, 20, 20, CANVAS_W - 40, CANVAS_H - 40, 32);
        ctx.strokeStyle = 'rgba(0, 225, 255, 0.85)';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Accents épais dans les coins (style OVERRAPID)
        ctx.fillStyle = '#00e5ff';
        ctx.fillRect(20, 120, 10, 110);
        ctx.fillRect(20, CANVAS_H - 230, 10, 110);
        ctx.fillRect(140, 16, 180, 8);
        ctx.fillRect(140, CANVAS_H - 24, 180, 8);

        // 3. En-tête gauche : MODE SELECT
        ctx.fillStyle = '#ffffff';
        ctx.font = `900 58px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText('MODE SELECT', 88, 122);

        ctx.fillStyle = '#38bdf8';
        ctx.font = `700 24px ${font}`;
        ctx.fillText('FORMULA 1 INTERACTIVE ARCHIVE', 90, 162);

        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.font = `500 18px ${font}`;
        ctx.fillText('SELECT AN EXPERIENCE TO START. CHOOSE YOUR INTERACTIVE MODULE.', 90, 206);

        // Barre verticale cyan à gauche du titre
        ctx.fillStyle = '#00e5ff';
        ctx.fillRect(68, 76, 6, 94);

        // 4. Grandes cartes gauche (EXPLORE Q&A / EXPLORE 3D MODELS)
        mainCards.forEach((c) => {
            const isActive = activeTab === c.id;

            drawChamferedRect(ctx, c.x, c.y, c.w, c.h, 20);
            ctx.fillStyle = isActive ? 'rgba(0, 180, 220, 0.22)' : 'rgba(7, 24, 38, 0.76)';
            ctx.fill();
            ctx.strokeStyle = isActive ? '#00f5ff' : 'rgba(0, 225, 255, 0.65)';
            ctx.lineWidth = isActive ? 4 : 2.5;
            ctx.stroke();

            // Barre d'accent gauche sur la carte
            ctx.fillStyle = isActive ? '#00f5ff' : 'rgba(0, 225, 255, 0.75)';
            ctx.fillRect(c.x + 2, c.y + 42, 8, c.h - 84);

            // Ligne d'accent cyan en haut à gauche
            ctx.fillRect(c.x + 34, c.y - 4, 150, 7);

            // Barre verticale interne avant le titre
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(c.x + 36, c.y + 38, 4, 62);

            ctx.fillStyle = '#ffffff';
            ctx.font = `900 40px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText(c.title, c.x + 58, c.y + 74);

            ctx.fillStyle = '#7dd3fc';
            ctx.font = `600 17px ${font}`;
            ctx.fillText(c.subtitle, c.x + 58, c.y + 102);

            ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
            ctx.font = `400 21px ${font}`;
            wrapText(ctx, c.desc, c.x + 38, c.y + 138, c.w - 76, 28);
        });

        // 5. Cartes empilées droite (SELECT SUB MODE)
        subCards.forEach((c) => {
            let isActive = false;
            let title = c.title;

            if (c.id === 'explode') {
                isActive = isExploded;
                title = isExploded ? 'ASSEMBLE' : 'EXPLODE VIEW';
            } else if (c.id === 'rotate') {
                isActive = isAutoRotating;
            } else if (c.id === 'home') {
                isActive = activeTab === 'home';
            }

            drawChamferedRect(ctx, c.x, c.y, c.w, c.h, 14);
            ctx.fillStyle = isActive ? 'rgba(0, 180, 220, 0.22)' : 'rgba(7, 24, 38, 0.78)';
            ctx.fill();
            ctx.strokeStyle = isActive ? '#00f5ff' : 'rgba(0, 225, 255, 0.6)';
            ctx.lineWidth = isActive ? 3.5 : 2;
            ctx.stroke();

            // Petit onglet "SELECT SUB MODE" en haut à gauche
            ctx.fillStyle = '#00d8f5';
            ctx.fillRect(c.x + 18, c.y - 3, 138, 6);
            ctx.fillStyle = '#7dd3fc';
            ctx.font = `700 13px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText('SELECT SUB MODE', c.x + 22, c.y + 24);

            // Titre à gauche
            ctx.fillStyle = '#ffffff';
            ctx.font = `800 27px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText(title, c.x + 26, c.y + 78);

            // Séparateur vertical cyan
            ctx.fillStyle = isActive ? '#00f5ff' : '#38bdf8';
            ctx.fillRect(c.x + 216, c.y + 42, 4, 62);

            // Description à droite
            ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
            ctx.font = `400 16px ${font}`;
            wrapText(ctx, c.desc, c.x + 234, c.y + 62, c.w - 256, 22);
        });

        // 6. Bandeau vertical à droite : FORMULA 1 ARCHIVE
        ctx.save();
        drawChamferedRect(ctx, CANVAS_W - 76, 160, 44, CANVAS_H - 320, 10);
        ctx.fillStyle = 'rgba(0, 215, 255, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 225, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.translate(CANVAS_W - 54, CANVAS_H / 2);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#e0f2fe';
        ctx.font = `800 20px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('FORMULA 1 ARCHIVE', 0, 7);
        ctx.restore();

        texture.needsUpdate = true;
        refreshRaycasters();
    }

    // Actions des 2 grandes cartes
    mainCards.forEach((c) => {
        createHitZone(menuEntity, {
            x: c.x, y: c.y, w: c.w, h: c.h,
            canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
            onClick: () => {
                activeTab = c.id;
                if (c.id === 'qa') {
                    if (qaPopup) qaPopup.open();
                    if (modelsPopup) modelsPopup.close();
                } else if (c.id === 'models') {
                    if (qaPopup) qaPopup.close();
                    if (answerModal) answerModal.close();
                    if (modelsPopup) modelsPopup.open();
                }
                render();
            }
        });
    });

    // Actions des 4 cartes de droite
    subCards.forEach((c) => {
        createHitZone(menuEntity, {
            x: c.x, y: c.y, w: c.w, h: c.h,
            canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
            onClick: () => {
                if (c.id === 'explode') {
                    isExploded = !isExploded;
                    if (typeof window.setVueEclatee === 'function') {
                        window.setVueEclatee(isExploded);
                    }
                } else if (c.id === 'reset') {
                    if (typeof window.resetF1View === 'function') {
                        window.resetF1View();
                        isAutoRotating = true;
                    }
                } else if (c.id === 'rotate') {
                    isAutoRotating = !isAutoRotating;
                    const f1Root = document.getElementById('f1-root');
                    if (f1Root) {
                        f1Root.setAttribute('auto-rotate', `speed: ${isAutoRotating ? 12 : 0}`);
                    }
                } else if (c.id === 'home') {
                    activeTab = 'home';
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