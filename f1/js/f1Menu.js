// js/f1Menu.js — Menu MODE SELECT style HUD sci-fi (sans traits verticaux, fond plus transparent)

import { initOtherF1Model } from './otherF1Model.js';
import { initF1QuestionCards } from './f1QuestionCards.js';
import { initF1AnswerCard } from './f1AnswerCard.js';
import { UI_FONT, onFontReady } from '../../share/fonts.js';
import { UI_THEME } from '../../share/uiTheme.js';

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

export function initF1Menu({ sceneEl }) {
    if (!sceneEl) return null;

    const CANVAS_W = 1408;
    const CANVAS_H = 792;
    const PLANE_W = 1.92;
    const PLANE_H = 1.08;

    const menuEntity = document.createElement('a-entity');
    menuEntity.setAttribute('id', 'f1-menu');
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

    // Image de fond F1
    let bgImage = null;
    const bgLoader = new Image();
    bgLoader.onload = () => {
        bgImage = bgLoader;
        render();
    };
    bgLoader.src = '../f1/assets/bg_f1.jpg';

    const f1AnswerCard = initF1AnswerCard({ sceneEl });
    const f1QuestionCards = initF1QuestionCards({
        sceneEl,
        onSeeAnswer: ({ card }) => {
            if (f1AnswerCard) f1AnswerCard.open(card);
        }
    });

    const modelCache = {};
    const hitZones = [];

    function refreshRaycasters() {
        ['hand-right', 'hand-left', 'hand-right-tracking', 'hand-left-tracking'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    function setHitZonesActive(active) {
        hitZones.forEach((hz) => {
            if (active) {
                hz.classList.add('cliquable');
            } else {
                hz.classList.remove('cliquable');
            }
        });
        refreshRaycasters();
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

    const otherF1Model = initOtherF1Model({
        sceneEl,
        onSelectModel: (model) => {
            if (otherF1Model) otherF1Model.close();
            if (f1QuestionCards) f1QuestionCards.close();
            if (f1AnswerCard) f1AnswerCard.close();
            placeModelInFront(model);
        }
    });

    let activeTab = null;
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
        const font = UI_FONT;
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // 1. Fond beaucoup plus transparent + image F1 légère
        drawChamferedRect(ctx, 20, 20, CANVAS_W - 40, CANVAS_H - 40, 32);
        ctx.fillStyle = UI_THEME.bgDark;
        ctx.fill();

        if (bgImage) {
            ctx.save();
            drawChamferedRect(ctx, 20, 20, CANVAS_W - 40, CANVAS_H - 40, 32);
            ctx.clip();
            ctx.globalAlpha = 0.14;
            ctx.drawImage(bgImage, 0, 0, CANVAS_W, CANVAS_H);
            ctx.restore();
        }

        // Lueur subtile en fond
        const glow = ctx.createRadialGradient(CANVAS_W * 0.35, CANVAS_H * 0.45, 60, CANVAS_W * 0.35, CANVAS_H * 0.45, 680);
        glow.addColorStop(0, UI_THEME.ultraLight);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // 2. Cadre principal HUD biseauté
        drawChamferedRect(ctx, 20, 20, CANVAS_W - 40, CANVAS_H - 40, 32);
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Accents horizontaux fins
        ctx.fillStyle = UI_THEME.baseColor;
        ctx.fillRect(140, 17, 180, 6);
        ctx.fillRect(140, CANVAS_H - 23, 180, 6);

        // 3. En-tête gauche : MODE SELECT (sans trait vertical)
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `800 58px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText('MODE SELECT', 84, 122);

        ctx.fillStyle = UI_THEME.baseColor;
        ctx.font = `700 24px ${font}`;
        ctx.fillText('FORMULA 1 INTERACTIVE ARCHIVE', 84, 162);

        ctx.save();
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `500 18px ${font}`;
        ctx.fillText('SELECT AN EXPERIENCE TO START. CHOOSE YOUR INTERACTIVE MODULE.', 84, 206);
        ctx.restore();

        // 4. Grandes cartes gauche (sans traits verticaux, fond plus transparent)
        mainCards.forEach((c) => {
            const isActive = activeTab === c.id;

            drawChamferedRect(ctx, c.x, c.y, c.w, c.h, 20);
            ctx.fillStyle = isActive ? UI_THEME.ultraLight : UI_THEME.bgDark;
            ctx.fill();
            ctx.strokeStyle = isActive ? UI_THEME.baseColor : UI_THEME.light;
            ctx.lineWidth = isActive ? 3.5 : 2;
            ctx.stroke();

            // Ligne d'accent en haut à gauche
            ctx.fillStyle = isActive ? UI_THEME.baseColor : UI_THEME.light;
            ctx.fillRect(c.x + 34, c.y - 3, 150, 5);

            ctx.fillStyle = UI_THEME.text;
            ctx.font = `800 40px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText(c.title, c.x + 38, c.y + 74);

            ctx.fillStyle = UI_THEME.light;
            ctx.font = `600 17px ${font}`;
            ctx.fillText(c.subtitle, c.x + 38, c.y + 104);

            ctx.save();
            ctx.globalAlpha = 0.9;
            ctx.fillStyle = UI_THEME.text;
            ctx.font = `400 21px ${font}`;
            wrapText(ctx, c.desc, c.x + 38, c.y + 140, c.w - 76, 28);
            ctx.restore();
        });

        // 5. Cartes empilées droite (sans séparateur vertical, titres dégagés)
        subCards.forEach((c) => {
            let isActive = false;
            let title = c.title;

            if (c.id === 'explode') {
                isActive = isExploded;
                title = isExploded ? 'ASSEMBLE' : 'EXPLODE VIEW';
            } else if (c.id === 'rotate') {
                isActive = isAutoRotating;
            }

            drawChamferedRect(ctx, c.x, c.y, c.w, c.h, 14);
            ctx.fillStyle = isActive ? UI_THEME.ultraLight : UI_THEME.bgDark;
            ctx.fill();
            ctx.strokeStyle = isActive ? UI_THEME.baseColor : UI_THEME.light;
            ctx.lineWidth = isActive ? 3.5 : 2;
            ctx.stroke();

            // Petit onglet "SELECT SUB MODE" en haut à gauche
            ctx.fillStyle = UI_THEME.baseColor;
            ctx.fillRect(c.x + 18, c.y - 3, 138, 5);
            ctx.fillStyle = UI_THEME.light;
            ctx.font = `700 13px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText('SELECT SUB MODE', c.x + 24, c.y + 24);

            // Titre bien dégagé à gauche
            ctx.fillStyle = UI_THEME.text;
            ctx.font = `800 25px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText(title, c.x + 24, c.y + 78);

            // Description à droite (sans trait qui la coupe)
            ctx.save();
            ctx.globalAlpha = 0.88;
            ctx.fillStyle = UI_THEME.text;
            ctx.font = `400 15px ${font}`;
            wrapText(ctx, c.desc, c.x + 236, c.y + 58, c.w - 256, 21);
            ctx.restore();
        });

        // 6. Bandeau vertical à droite : FORMULA 1 ARCHIVE
        ctx.save();
        drawChamferedRect(ctx, CANVAS_W - 76, 160, 44, CANVAS_H - 320, 10);
        ctx.fillStyle = UI_THEME.ultraLight;
        ctx.fill();
        ctx.strokeStyle = UI_THEME.light;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.translate(CANVAS_W - 54, CANVAS_H / 2);
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `800 20px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('FORMULA 1 ARCHIVE', 0, 7);
        ctx.restore();

        texture.needsUpdate = true;
        refreshRaycasters();
    }

    function open() {
        menuEntity.setAttribute('visible', 'true');
        setHitZonesActive(true);
        render();
    }

    function close() {
        if (f1QuestionCards) f1QuestionCards.close();
        if (otherF1Model) otherF1Model.close();
        if (f1AnswerCard) f1AnswerCard.close();
        menuEntity.setAttribute('visible', 'false');
        setHitZonesActive(false);
    }

    // Actions des 2 grandes cartes
    mainCards.forEach((c) => {
        const hz = createHitZone(menuEntity, {
            x: c.x, y: c.y, w: c.w, h: c.h,
            canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
            onClick: () => {
                activeTab = c.id;
                if (c.id === 'qa') {
                    if (f1QuestionCards) f1QuestionCards.open();
                    if (otherF1Model) otherF1Model.close();
                } else if (c.id === 'models') {
                    if (f1QuestionCards) f1QuestionCards.close();
                    if (f1AnswerCard) f1AnswerCard.close();
                    if (otherF1Model) otherF1Model.open();
                }
                render();
            }
        });
        hitZones.push(hz);
    });

    // Actions des 4 cartes de droite
    subCards.forEach((c) => {
        const hz = createHitZone(menuEntity, {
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
                    close();
                    window.dispatchEvent(new CustomEvent('hub:return-home'));
                    return;
                }
                render();
            }
        });
        hitZones.push(hz);
    });

    render();
    onFontReady(() => render());

    return {
        el: menuEntity,
        open,
        close
    };
}