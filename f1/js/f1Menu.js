// js/f1Menu.js — Menu principal "MODE SELECT" (HUD sci-fi, fond transparent)
// Centralise la navigation entre le Q&A (f1QuestionCards / f1AnswerCard),
// le carrousel de modèles 3D (otherF1Model) et les commandes de vue (explode, reset, rotate, home).

import { initOtherF1Model } from './otherF1Model.js?v=3';
import { initF1QuestionCards } from './f1QuestionCards.js';
import { initF1AnswerCard } from './f1AnswerCard.js';
import { UI_FONT, onFontReady } from '../../share/fonts.js';
import { UI_THEME } from '../../share/uiTheme.js';

// =============================================================================
// 1. Utilitaires de dessin Canvas 2D et de zones cliquables (hit zones)
// =============================================================================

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

// =============================================================================
// 2. Initialisation du menu F1
// =============================================================================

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

    // --- Badge 3D de chargement ("LOADING..." + barre segmentée dynamique) ---
    const loadingEl = document.createElement('a-entity');
    loadingEl.setAttribute('id', 'f1-loading-badge');
    loadingEl.setAttribute('visible', 'false');
    loadingEl.setAttribute('look-at', '[camera]');

    const loadCanvas = document.createElement('canvas');
    loadCanvas.width = 512;
    loadCanvas.height = 160;
    const lCtx = loadCanvas.getContext('2d');
    const loadTexture = new THREE.CanvasTexture(loadCanvas);

    loadingEl.setObject3D(
        'mesh',
        new THREE.Mesh(
            new THREE.PlaneGeometry(0.62, 0.20),
            new THREE.MeshBasicMaterial({ map: loadTexture, transparent: true, depthWrite: false })
        )
    );
    sceneEl.appendChild(loadingEl);

    let loadingTimer = null;
    let loadingFilledCount = 0;
    const LOADING_SEGMENTS = 16;

    function drawLoadingBadge(label, filledCount) {
        lCtx.clearRect(0, 0, 512, 160);

        // Cadre biseauté style HUD
        drawChamferedRect(lCtx, 6, 6, 500, 148, 18);
        lCtx.fillStyle = UI_THEME.bgDark;
        lCtx.fill();
        lCtx.strokeStyle = UI_THEME.baseColor;
        lCtx.lineWidth = 4;
        lCtx.stroke();

        // Texte "LOADING <MODÈLE>..." au-dessus de la barre
        lCtx.fillStyle = UI_THEME.text;
        lCtx.font = `700 28px ${UI_FONT}`;
        lCtx.textAlign = 'center';
        lCtx.textBaseline = 'middle';
        lCtx.fillText(`LOADING ${label.toUpperCase()}...`, 256, 48);

        // Barre segmentée (petits rectangles arrondis pleins / vides)
        const segW = 20;
        const segH = 38;
        const gap = 7;
        const totalW = LOADING_SEGMENTS * segW + (LOADING_SEGMENTS - 1) * gap;
        const startX = (512 - totalW) / 2;
        const startY = 86;

        for (let i = 0; i < LOADING_SEGMENTS; i++) {
            const x = startX + i * (segW + gap);
            lCtx.beginPath();
            lCtx.roundRect(x, startY, segW, segH, 5);
            if (i < filledCount) {
                lCtx.fillStyle = UI_THEME.text;
                lCtx.fill();
            } else {
                lCtx.strokeStyle = UI_THEME.text;
                lCtx.lineWidth = 2.5;
                lCtx.stroke();
            }
        }

        loadTexture.needsUpdate = true;
    }

    function showLoadingBadge(label, position) {
        if (loadingTimer) clearInterval(loadingTimer);
        loadingFilledCount = 2;
        drawLoadingBadge(label, loadingFilledCount);

        if (position) {
            loadingEl.object3D.position.set(position.x, position.y + 0.18, position.z);
        }
        loadingEl.setAttribute('visible', 'true');

        // Remplissage progressif léger (toutes les 180 ms) jusqu'à ce que le modèle soit prêt
        loadingTimer = setInterval(() => {
            loadingFilledCount = loadingFilledCount >= LOADING_SEGMENTS ? 2 : loadingFilledCount + 1;
            drawLoadingBadge(label, loadingFilledCount);
        }, 180);
    }

    function hideLoadingBadge() {
        if (loadingTimer) {
            clearInterval(loadingTimer);
            loadingTimer = null;
        }
        loadingEl.setAttribute('visible', 'false');
    }

    // --- Image de fond F1 ---
    let bgImage = null;
    const bgLoader = new Image();
    bgLoader.onload = () => {
        bgImage = bgLoader;
        render();
    };
    bgLoader.src = '../f1/assets/bg_f1.jpg';

    // --- Modules enfants ---
    const f1AnswerCard = initF1AnswerCard({ sceneEl });
    let f1QuestionCards = null;

    fetch('../f1/data/question_reponse.json')
        .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
        })
        .then((data) => {
            const cards = (data.qa || []).map((item, i) => ({
                title: String(i + 1).padStart(2, '0'),
                body: item.q,
                answer: item.r
            }));
            f1QuestionCards = initF1QuestionCards({
                sceneEl,
                cards,
                onSeeAnswer: ({ card }) => {
                    if (f1AnswerCard) f1AnswerCard.open(card);
                }
            });
        })
        .catch((err) => {
            console.error('Erreur chargement Q&A F1 :', err);
            f1QuestionCards = initF1QuestionCards({
                sceneEl,
                onSeeAnswer: ({ card }) => {
                    if (f1AnswerCard) f1AnswerCard.open(card);
                }
            });
        });

    // --- Cache des modèles 3D et état interne ---
    const modelCache = {};
    const hitZones = [];

    let activeTab = null;            // 'qa' | 'models' | null
    let isExploded = false;          // Vue éclatée active ou non
    let isAutoRotating = true;       // Rotation automatique
    let currentModelGlb = 'f1.glb';  // Modèle actif ('f1.glb' = seul compatible Explode View)

    // =========================================================================
    // 3. Helpers de raycasting, normalisation et placement du modèle 3D
    // =========================================================================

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
            if (active) hz.classList.add('cliquable');
            else hz.classList.remove('cliquable');
        });
        refreshRaycasters();
    }

    function normalizeModelScale(el, targetLength = 1.15) {
        const mesh = el.getObject3D('mesh');
        if (!mesh) return;

        el.object3D.scale.set(1, 1, 1);
        el.object3D.position.set(0, 0, 0);
        el.object3D.updateMatrixWorld(true);

        const box = new window.THREE.Box3().setFromObject(mesh);
        const size = new window.THREE.Vector3();
        const center = new window.THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z);
        if (maxDim <= 0) return;

        const scaleFactor = targetLength / maxDim;
        el.object3D.scale.setScalar(scaleFactor);
        el.object3D.position.set(
            -center.x * scaleFactor,
            -box.min.y * scaleFactor,
            -center.z * scaleFactor
        );
    }

    function computeTargetPosition() {
        const cam = sceneEl.camera ? sceneEl.camera.el : document.querySelector('a-camera, [camera]');
        if (!cam || !cam.object3D) return null;

        const camPos = new window.THREE.Vector3();
        const camDir = new window.THREE.Vector3();
        cam.object3D.getWorldPosition(camPos);
        cam.object3D.getWorldDirection(camDir);
        camDir.negate();
        camDir.y = 0;
        camDir.normalize();

        const targetPos = camPos.clone().add(camDir.multiplyScalar(1.1));
        targetPos.y = Math.max(0.6, camPos.y - 0.35);
        return targetPos;
    }

    function placeModelInFront(model) {
        const root = document.getElementById('f1-root');
        const defaultModelEl = document.getElementById('f1-assemblee');
        if (!root || !defaultModelEl) return;

        if (!modelCache['f1.glb']) {
            modelCache['f1.glb'] = defaultModelEl;
        }

        const requestedGlb = (model && model.glb) ? model.glb : 'f1.glb';
        const isBaseModel = requestedGlb === 'f1.glb';

        // Si on quitte le modèle de base alors que la vue éclatée était ouverte, on la referme
        if (!isBaseModel && isExploded) {
            isExploded = false;
            if (typeof window.setVueEclatee === 'function') {
                window.setVueEclatee(false);
            }
        }

        currentModelGlb = requestedGlb;

        const targetPos = computeTargetPosition();
        if (targetPos) {
            root.object3D.position.copy(targetPos);
        }

        // Cache tous les modèles déjà en mémoire
        Object.values(modelCache).forEach((el) => el.setAttribute('visible', 'false'));

        // Si déjà en cache : affichage instantané sans loading
        if (modelCache[requestedGlb]) {
            hideLoadingBadge();
            modelCache[requestedGlb].setAttribute('visible', 'true');
            root.setAttribute('visible', 'true');
            render();
            refreshRaycasters();
            return;
        }

        // Nouveau modèle : affiche le badge "LOADING..." puis lance le chargement après une frame
        showLoadingBadge((model && model.name) || '3D MODEL', targetPos);
        render();

        setTimeout(() => {
            const newEl = document.createElement('a-entity');
            newEl.setAttribute('gltf-model', `../f1/assets/${requestedGlb}`);

            const baseRot = defaultModelEl.getAttribute('rotation');
            if (baseRot) {
                newEl.setAttribute('rotation', `${baseRot.x} ${baseRot.y} ${baseRot.z}`);
            }

            newEl.addEventListener('model-loaded', () => {
                normalizeModelScale(newEl, 1.15);
                newEl.setAttribute('visible', 'true');
                root.setAttribute('visible', 'true');
                hideLoadingBadge();
                refreshRaycasters();
                console.log('✅ Modèle chargé & normalisé :', requestedGlb);
            });

            newEl.addEventListener('model-error', (e) => {
                hideLoadingBadge();
                console.error('❌ Erreur chargement :', requestedGlb, e.detail);
            });

            newEl.setAttribute('visible', 'false');
            root.appendChild(newEl);
            modelCache[requestedGlb] = newEl;
        }, 40);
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

    // =========================================================================
    // 4. Définition des cartes du menu
    // =========================================================================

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

    // =========================================================================
    // 5. Rendu du canvas 2D
    // =========================================================================

    function render() {
        const font = UI_FONT;
        const canExplode = currentModelGlb === 'f1.glb';
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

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

        const glow = ctx.createRadialGradient(CANVAS_W * 0.35, CANVAS_H * 0.45, 60, CANVAS_W * 0.35, CANVAS_H * 0.45, 680);
        glow.addColorStop(0, UI_THEME.ultraLight);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        drawChamferedRect(ctx, 20, 20, CANVAS_W - 40, CANVAS_H - 40, 32);
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.fillStyle = UI_THEME.baseColor;
        ctx.fillRect(140, 17, 180, 6);
        ctx.fillRect(140, CANVAS_H - 23, 180, 6);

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

        mainCards.forEach((c) => {
            const isActive = activeTab === c.id;

            drawChamferedRect(ctx, c.x, c.y, c.w, c.h, 20);
            ctx.fillStyle = isActive ? UI_THEME.ultraLight : UI_THEME.bgDark;
            ctx.fill();
            ctx.strokeStyle = isActive ? UI_THEME.baseColor : UI_THEME.light;
            ctx.lineWidth = isActive ? 3.5 : 2;
            ctx.stroke();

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

        subCards.forEach((c) => {
            let isActive = false;
            let title = c.title;
            const isDisabled = c.id === 'explode' && !canExplode;

            if (c.id === 'explode') {
                isActive = isExploded && canExplode;
                title = isActive ? 'ASSEMBLE' : 'EXPLODE VIEW';
            } else if (c.id === 'rotate') {
                isActive = isAutoRotating;
            }

            ctx.save();
            if (isDisabled) ctx.globalAlpha = 0.35;

            drawChamferedRect(ctx, c.x, c.y, c.w, c.h, 14);
            ctx.fillStyle = isActive ? UI_THEME.ultraLight : UI_THEME.bgDark;
            ctx.fill();
            ctx.strokeStyle = isActive ? UI_THEME.baseColor : UI_THEME.light;
            ctx.lineWidth = isActive ? 3.5 : 2;
            ctx.stroke();

            ctx.fillStyle = isDisabled ? UI_THEME.light : UI_THEME.baseColor;
            ctx.fillRect(c.x + 18, c.y - 3, 138, 5);
            ctx.fillStyle = UI_THEME.light;
            ctx.font = `700 13px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText(isDisabled ? 'BASE MODEL ONLY' : 'SELECT SUB MODE', c.x + 24, c.y + 24);

            ctx.fillStyle = UI_THEME.text;
            ctx.font = `800 25px ${font}`;
            ctx.textAlign = 'left';
            ctx.fillText(title, c.x + 24, c.y + 78);

            ctx.save();
            ctx.globalAlpha = isDisabled ? 0.65 : 0.88;
            ctx.fillStyle = UI_THEME.text;
            ctx.font = `400 15px ${font}`;
            wrapText(ctx, c.desc, c.x + 236, c.y + 58, c.w - 256, 21);
            ctx.restore();

            ctx.restore();
        });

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

    // =========================================================================
    // 6. Contrôle d'ouverture / fermeture et actions des boutons
    // =========================================================================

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

    subCards.forEach((c) => {
        const hz = createHitZone(menuEntity, {
            x: c.x, y: c.y, w: c.w, h: c.h,
            canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
            onClick: () => {
                if (c.id === 'explode') {
                    if (currentModelGlb !== 'f1.glb') return;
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