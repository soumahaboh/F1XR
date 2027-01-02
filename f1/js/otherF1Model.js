// js/otherF1Model.js — Carrousel horizontal de sélection des modèles 3D F1 avec glissement fluide (420 ms)
// Utilise UI_THEME (3 niveaux + bgPopup) avec fond quadrillé style HUD et cartes teintées selon BASE_COLOR.

import { UI_FONT, onFontReady } from '../../share/fonts.js';
import { UI_THEME } from '../../share/uiTheme.js';

/**
 * Initialise le panneau carrousel des modèles 3D F1 dans la scène A-Frame.
 */
export function initOtherF1Model({ sceneEl, onSelectModel }) {
    // --- Dimensions du canvas 2D et nombre de cartes visibles en même temps ---
    const W = 1280;
    const H = 560;
    const VISIBLE_COUNT = 3;

    // --- Catalogue des modèles 3D ---
    const models = [
        { id: 'f1_default', name: 'F1 Concept', glb: 'f1.glb', thumb: '', status: 'READY', author: 'Auteur F1 Concept' },
        { id: 'cadillac', name: 'Cadillac', glb: 'cadillac.glb', thumb: '../f1/assets/cadillac.png', status: 'READY', author: 'Auteur Cadillac' },
        { id: 'alpine_a521', name: 'Alpine A521', glb: 'generico.glb', thumb: '../f1/assets/generico.png', status: 'READY', author: 'Auteur Alpine' },
        { id: 'lotus', name: 'Lotus', glb: 'lotus.glb', thumb: '../f1/assets/lotus.png', status: 'READY', author: 'Auteur Lotus' },
        { id: 'mclaren', name: 'McLaren', glb: 'mclaren.glb', thumb: '../f1/assets/mclaren.png', status: 'READY', author: 'Auteur McLaren' },
        { id: 'mclaren2', name: 'McLaren #2', glb: 'mclaren2.glb', thumb: '../f1/assets/mclaren2.jpg', status: 'READY', author: 'Auteur McLaren #2' }
    ];


    // --- État de défilement et d'animation ---
    let targetIndex = 0;       // Index cible de la 1re carte visible (entier)
    let scrollOffset = 0;      // Position courante interpolée (décimale)
    let animStartVal = 0;      // Position au départ de l'animation
    let animStartTime = 0;     // Timestamp de départ (performance.now)
    let animTimer = null;      // Identifiant du setInterval actif
    const ANIM_DURATION = 420; // Durée du glissement en ms
    let isOpen = false;        // Indique si le panneau est actuellement affiché
    const maxStart = Math.max(0, models.length - VISIBLE_COUNT);

    // --- Préchargement et mise en cache des images miniatures ---
    const thumbCache = {};
    models.forEach((m) => {
        if (!thumbCache[m.thumb]) {
            const img = new Image();
            img.src = m.thumb;
            img.onload = () => render();
            thumbCache[m.thumb] = img;
        }
    });

    // --- Canvas 2D et texture dynamique Three.js ---
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const texture = new window.THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    // --- Plan A-Frame portant la texture du carrousel ---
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
        depthTest: false,  // Reste lisible devant les autres panneaux
        depthWrite: false,
        side: 'double'
    });
    sceneEl.appendChild(panel);

    // Applique la texture canvas au mesh Three.js une fois l'entité chargée
    panel.addEventListener('loaded', () => {
        const mesh = panel.getObject3D('mesh');
        if (mesh) {
            mesh.material.map = texture;
            mesh.material.needsUpdate = true;
            mesh.renderOrder = 20; // Priorité d'affichage au premier plan
        }
    });

    /**
     * Force les contrôleurs VR à recalculer la liste des objets cliquables.
     */
    function refreshRaycasters() {
        ['hand-right', 'hand-left'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    /**
     * Trace un rectangle à coins coupés / biseautés sur le canvas 2D.
     */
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

    /**
     * Anime le défilement horizontal des cartes vers targetIndex (courbe ease-out cubic).
     */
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
            const eased = 1 - Math.pow(1 - t, 3); // Décélération douce à la fin

            scrollOffset = animStartVal + (targetIndex - animStartVal) * eased;
            render();

            if (t >= 1) {
                scrollOffset = targetIndex;
                render();
                clearInterval(animTimer);
                animTimer = null;
            }
        }, 16); // ~60 FPS, compatible WebXR/VR
    }

    // Liste dynamique des zones cliquables (reconstruite à chaque render)
    let hitZones = [];

    /**
     * Redessine l'intégralité du carrousel sur le canvas 2D.
     */
    function render() {
        hitZones = [];
        const font = UI_FONT;

        ctx.clearRect(0, 0, W, H);

        // 1. Fond principal sombre teinté (UI_THEME.bgPopup) + grille technique identique à f1AnswerCard
        ctx.save();
        drawChamferRect(4, 4, W - 8, H - 8, 22);
        ctx.fillStyle = UI_THEME.bgPopup;
        ctx.fill();
        ctx.clip(); // Découpe la grille à l'intérieur du cadre biseauté

        // Grille technique de fond (allégée pour laisser ressortir les F1)
        ctx.save();
        ctx.globalAlpha = 0.25; // <-- 0.2 encore plus discret, 0 pour retirer complètement
        ctx.strokeStyle = UI_THEME.ultraLight;
        ctx.lineWidth = 1.5;
        const stepGrid = 44;
        for (let gx = 4; gx < W - 4; gx += stepGrid) {
            ctx.beginPath();
            ctx.moveTo(gx, 4);
            ctx.lineTo(gx, H - 4);
            ctx.stroke();
        }
        for (let gy = 4; gy < H - 4; gy += stepGrid) {
            ctx.beginPath();
            ctx.moveTo(4, gy);
            ctx.lineTo(W - 4, gy);
            ctx.stroke();
        }
        ctx.restore();

        // Lueur radiale centrale discrète
        const glow = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, W * 0.55);
        glow.addColorStop(0, UI_THEME.ultraLight);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(4, 4, W - 8, H - 8);
        ctx.restore();

        // Contour extérieur principal
        drawChamferRect(4, 4, W - 8, H - 8, 22);
        ctx.lineWidth = 3;
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.stroke();

        // 2. Titre principal en blanc
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `700 32px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText('3D MODELS', 44, 60);

        // 3. Bouton Fermer (✕) en haut à droite
        const closeBox = { x: W - 96, y: 24, w: 56, h: 48 };
        drawChamferRect(closeBox.x, closeBox.y, closeBox.w, closeBox.h, 8);
        ctx.fillStyle = UI_THEME.ultraLight;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.stroke();
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `700 26px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('✕', closeBox.x + closeBox.w / 2, closeBox.y + 33);
        hitZones.push({ ...closeBox, action: 'close' });

        // Ligne de séparation sous l'en-tête en blanc légèrement plus épais
        ctx.beginPath();
        ctx.moveTo(40, 88);
        ctx.lineTo(W - 40, 88);
        ctx.strokeStyle = UI_THEME.text;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // 4. Flèches de navigation gauche (‹) et droite (›)
        const arrowW = 64;
        const arrowH = 140;
        const arrowY = 230;
        const canPrev = targetIndex > 0;
        const canNext = targetIndex < maxStart;

        // Flèche gauche (‹)
        const prevBox = { x: 24, y: arrowY, w: arrowW, h: arrowH };
        drawChamferRect(prevBox.x, prevBox.y, prevBox.w, prevBox.h, 12);
        ctx.fillStyle = canPrev ? UI_THEME.ultraLight : 'rgba(0, 0, 0, 0.25)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = canPrev ? UI_THEME.baseColor : UI_THEME.ultraLight;
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = canPrev ? 1 : 0.35;
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `900 42px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('‹', prevBox.x + prevBox.w / 2, prevBox.y + arrowH / 2 + 14);
        ctx.restore();
        if (canPrev) hitZones.push({ ...prevBox, action: 'prev' });

        // Flèche droite (›)
        const nextBox = { x: W - 24 - arrowW, y: arrowY, w: arrowW, h: arrowH };
        drawChamferRect(nextBox.x, nextBox.y, nextBox.w, nextBox.h, 12);
        ctx.fillStyle = canNext ? UI_THEME.ultraLight : 'rgba(0, 0, 0, 0.25)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = canNext ? UI_THEME.baseColor : UI_THEME.ultraLight;
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = canNext ? 1 : 0.35;
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `900 42px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('›', nextBox.x + nextBox.w / 2, nextBox.y + arrowH / 2 + 14);
        ctx.restore();
        if (canNext) hitZones.push({ ...nextBox, action: 'next' });

        // 5. Zone de défilement découpée (clip) pour les cartes de modèles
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

            // Ignore les cartes complètement hors de la zone visible
            if (x + cardW < areaX - 20 || x > areaX + areaW + 20) return;

            // Cadre de la carte transparent (contour uniquement, sans fond)
            drawChamferRect(x, y, cardW, cardH, 16);
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = UI_THEME.light;
            ctx.stroke();




            // Miniature du véhicule (ou nom en fallback si l'image n'est pas encore chargée)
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
                ctx.fillStyle = model.status === 'READY' ? UI_THEME.baseColor : UI_THEME.light;
                ctx.font = `900 28px ${font}`;
                ctx.textAlign = 'center';
                ctx.fillText(model.name, x + cardW / 2, y + thumbH / 2 + 10);
            }

            // Nom du modèle en bas de la carte
            ctx.fillStyle = UI_THEME.text;
            ctx.font = `700 24px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(model.name, x + cardW / 2, y + cardH - 28);

            // Zone cliquable limitée à la partie visible dans la fenêtre découpée
            const hitX = Math.max(areaX, x);
            const hitRight = Math.min(areaX + areaW, x + cardW);
            if (hitRight > hitX) {
                hitZones.push({ x: hitX, y, w: hitRight - hitX, h: cardH, action: 'select', model });
            }
        });

        ctx.restore();

        // 6. Indicateur de position en bas (ex: "1 - 3 / 6")
        const endShown = Math.min(models.length, targetIndex + VISIBLE_COUNT);
        ctx.save();
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `600 18px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${targetIndex + 1} - ${endShown} / ${models.length}`, W / 2, H - 24);
        ctx.restore();

        texture.needsUpdate = true;
    }

    // --- Gestion des clics sur le plan via les coordonnées UV ---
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

    /**
     * Ouvre le carrousel face à la caméra et active les interactions.
     */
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

    /**
     * Ferme le carrousel, stoppe l'animation en cours et désactive les interactions.
     */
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

    // Premier rendu immédiat + re-rendu dès que la police est chargée
    render();
    onFontReady(() => render());

    return { open, close, el: panel };
}