// js/f1QuestionCards.js — Pop-up Q&A en cartes verticales avec défilement horizontal fluide (420 ms)
// Chaque carte possède son propre bouton "SEE ANSWER" en bas pour ouvrir f1AnswerCard.

import { UI_FONT, onFontReady } from '../../share/fonts.js';
import { UI_THEME } from '../../share/uiTheme.js';

// --- Données par défaut (remplacées dès qu'un JSON est branché) ---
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

/**
 * Découpe un texte en plusieurs lignes pour qu'il reste dans la largeur maxWidth du canvas.
 */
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

/**
 * Trace un rectangle à coins arrondis sur le canvas 2D.
 */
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

/**
 * Crée un plan A-Frame invisible superposé au canvas pour capter les clics (raycaster VR/souris).
 */
function createHitZone(parent, { x, y, w, h, canvasW, canvasH, planeW, planeH, onClick }) {
    const btn = document.createElement('a-plane');
    // Conversion des coordonnées pixels (canvas 2D) vers les coordonnées mètres (plan 3D)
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

/**
 * Initialise le panneau des cartes Questions & Réponses dans la scène A-Frame.
 */
export function initF1QuestionCards({ sceneEl, cards = PLACEHOLDER_CARDS, onSeeAnswer = null }) {
    if (!sceneEl) return null;

    // --- Dimensions du canvas 2D et du panneau 3D ---
    const CANVAS_W = 1400;
    const CANVAS_H = 780;
    const PLANE_W = 1.85;
    const PLANE_H = 1.03;
    const VISIBLE_COUNT = 4; // Nombre de cartes affichées simultanément

    // --- Entité A-Frame principale du panneau ---
    const cardsEntity = document.createElement('a-entity');
    cardsEntity.setAttribute('id', 'f1-question-cards');
    cardsEntity.setAttribute('position', '0 1.25 -1.42'); // Devant f1Menu (-1.65)
    cardsEntity.setAttribute('visible', 'false');
    sceneEl.appendChild(cardsEntity);

    // --- Texture dynamique générée depuis un canvas 2D ---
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
    cardsEntity.setObject3D('mesh', new THREE.Mesh(geo, mat));

    // --- Dimensions des cartes (partagées entre le dessin et les hit zones) ---
    const cardW = 266;
    const cardH = 420;
    const gap = 26;
    const step = cardW + gap;
    const totalW = VISIBLE_COUNT * cardW + (VISIBLE_COUNT - 1) * gap;
    const startX = (CANVAS_W - totalW) / 2;
    const cardY = 200;

    // --- Dimensions du bouton "SEE ANSWER" en bas de chaque carte ---
    const cardBtnW = cardW - 44;
    const cardBtnH = 48;
    const cardBtnOffsetY = cardH - 68;

    // --- État de défilement et d'animation ---
    let targetIndex = 0;       // Index cible de la 1re carte visible (entier)
    let scrollOffset = 0;      // Position courante interpolée (décimale)
    let animStartVal = 0;      // Position au lancement de l'animation
    let animStartTime = 0;     // Timestamp de départ (performance.now)
    let animTimer = null;      // Identifiant du setInterval actif
    const ANIM_DURATION = 420; // Durée du glissement en ms

    const maxScroll = Math.max(0, cards.length - VISIBLE_COUNT);
    const hitZones = [];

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
     * Active ou désactive les hit zones (classe CSS .cliquable).
     */
    function setInteractive(active) {
        hitZones.forEach((el) => {
            if (active) el.classList.add('cliquable');
            else el.classList.remove('cliquable');
        });
        refreshRaycasters();
    }

    /**
     * Anime le glissement horizontal des cartes vers targetIndex (ease-out cubic).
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
            const eased = 1 - Math.pow(1 - t, 3); // Décélération douce en fin de course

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

    /**
     * Redessine l'intégralité du panneau Q&A sur le canvas 2D.
     */
    function render() {
        const font = UI_FONT;
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // 1. Fond sombre teinté (masque le menu MODE SELECT derrière)
        ctx.fillStyle = UI_THEME.bgPopup;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Lueur radiale discrète en bas à droite
        const glow = ctx.createRadialGradient(CANVAS_W * 0.85, CANVAS_H * 0.85, 30, CANVAS_W * 0.85, CANVAS_H * 0.85, 420);
        glow.addColorStop(0, UI_THEME.ultraLight);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Bordure extérieure principale du panneau
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, CANVAS_W - 4, CANVAS_H - 4);

        // 2. En-tête (titre principal, ligne de séparation et sous-titre)
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `800 44px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('QUESTIONS & ANSWERS', CANVAS_W / 2, 92);

        ctx.strokeStyle = UI_THEME.light;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(CANVAS_W / 2 - 270, 114);
        ctx.lineTo(CANVAS_W / 2 + 270, 114);
        ctx.stroke();

        //ctx.fillStyle = UI_THEME.text;
        //ctx.font = `700 28px ${font}`;
        //ctx.fillText('Explore the deck:', CANVAS_W / 2, 162);

        // 3. Bouton de fermeture "CLOSE X" en haut à droite
        const closeX = CANVAS_W - 150;
        const closeY = 34;
        const closeW = 114;
        const closeH = 50;
        drawRoundedRect(ctx, closeX, closeY, closeW, closeH, 8);
        ctx.fillStyle = UI_THEME.ultraLight;
        ctx.fill();
        ctx.strokeStyle = UI_THEME.baseColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `700 20px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('CLOSE X', closeX + closeW / 2, closeY + 32);

        // 4. Zone de défilement découpée (clip) pour masquer les cartes hors cadre
        ctx.save();
        ctx.beginPath();
        ctx.rect(startX - 4, cardY - 6, totalW + 8, cardH + 12);
        ctx.clip();

        cards.forEach((card, i) => {
            const x = startX + (i - scrollOffset) * step;

            // Ignore les cartes complètement hors de la zone visible
            if (x + cardW < startX - 20 || x > startX + totalW + 20) return;

            // Cadre de la carte
            drawRoundedRect(ctx, x, cardY, cardW, cardH, 10);
            ctx.fillStyle = UI_THEME.bgDark;
            ctx.fill();
            ctx.strokeStyle = UI_THEME.light;
            ctx.lineWidth = 2.5;
            ctx.stroke();

            // Titre de la carte (numéro grand et confortable)
            ctx.fillStyle = UI_THEME.text;
            ctx.font = `800 56px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(card.title, x + cardW / 2, cardY + 64);

            // Ligne de séparation sous le titre
            ctx.strokeStyle = UI_THEME.light;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(x + 36, cardY + 80);
            ctx.lineTo(x + cardW - 36, cardY + 80);
            ctx.stroke();

            // Corps de la question
            ctx.save();
            ctx.globalAlpha = 0.9;
            ctx.fillStyle = UI_THEME.text;
            ctx.font = `400 21px ${font}`;
            wrapText(ctx, card.body, x + cardW / 2, cardY + 124, cardW - 44, 32);
            ctx.restore();

            // Bouton "SEE ANSWER ->" en bas de la carte
            const bx = x + 22;
            const by = cardY + cardBtnOffsetY;
            drawRoundedRect(ctx, bx, by, cardBtnW, cardBtnH, 8);
            ctx.fillStyle = UI_THEME.ultraLight;
            ctx.fill();
            ctx.strokeStyle = UI_THEME.baseColor;
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = UI_THEME.text;
            ctx.font = `700 20px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText('ANSWER', bx + cardBtnW / 2, by + 31);
        });

        ctx.restore();

        // 5. Flèches de navigation gauche (<) et droite (>)
        const arrowY = cardY + cardH / 2 - 42;
        const arrowW = 58;
        const arrowH = 84;

        // Flèche gauche (<) — désactivée visuellement quand on est au début
        drawRoundedRect(ctx, 26, arrowY, arrowW, arrowH, 10);
        ctx.fillStyle = targetIndex > 0 ? UI_THEME.ultraLight : UI_THEME.bgDark;
        ctx.fill();
        ctx.strokeStyle = targetIndex > 0 ? UI_THEME.baseColor : UI_THEME.ultraLight;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = targetIndex > 0 ? 1 : 0.35;
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `800 38px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('<', 26 + arrowW / 2, arrowY + 55);
        ctx.restore();

        // Flèche droite (>) — désactivée visuellement quand on est à la fin
        const rightArrowX = CANVAS_W - 26 - arrowW;
        drawRoundedRect(ctx, rightArrowX, arrowY, arrowW, arrowH, 10);
        ctx.fillStyle = targetIndex < maxScroll ? UI_THEME.ultraLight : UI_THEME.bgDark;
        ctx.fill();
        ctx.strokeStyle = targetIndex < maxScroll ? UI_THEME.baseColor : UI_THEME.ultraLight;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.save();
        ctx.globalAlpha = targetIndex < maxScroll ? 1 : 0.35;
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `800 38px ${font}`;
        ctx.textAlign = 'center';
        ctx.fillText('>', rightArrowX + arrowW / 2, arrowY + 55);
        ctx.restore();

        // 6. Barre de progression / scroll horizontale en bas
        const trackX = startX;
        const trackY = cardY + cardH + 54;
        const trackW = totalW;
        const trackH = 12;

        // Rail de fond
        drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 6);
        ctx.fillStyle = UI_THEME.ultraLight;
        ctx.fill();

        // Curseur actif (synchronisé avec scrollOffset)
        const thumbRatio = Math.min(1, VISIBLE_COUNT / Math.max(1, cards.length));
        const thumbW = Math.max(80, trackW * thumbRatio);
        const scrollProgress = maxScroll > 0 ? scrollOffset / maxScroll : 0;
        const thumbX = trackX + scrollProgress * (trackW - thumbW);

        drawRoundedRect(ctx, thumbX, trackY, thumbW, trackH, 6);
        ctx.fillStyle = UI_THEME.baseColor;
        ctx.fill();

        // Indicateur texte (ex: "1–4 / 6")
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = UI_THEME.text;
        ctx.font = `600 20px ${font}`;
        ctx.textAlign = 'center';
        const firstShown = targetIndex + 1;
        const lastShown = Math.min(cards.length, targetIndex + VISIBLE_COUNT);
        ctx.fillText(`${firstShown}–${lastShown} / ${cards.length}`, CANVAS_W / 2, trackY + 46);
        ctx.restore();

        texture.needsUpdate = true;
    }

    /**
     * Ouvre le panneau, réinitialise le scroll au début et active les interactions.
     */
    function open() {
        targetIndex = 0;
        scrollOffset = 0;
        if (animTimer) {
            clearInterval(animTimer);
            animTimer = null;
        }
        cardsEntity.setAttribute('visible', 'true');
        setInteractive(true);
        render();
    }

    /**
     * Ferme le panneau, stoppe l'animation en cours et désactive les interactions.
     */
    function close() {
        if (animTimer) {
            clearInterval(animTimer);
            animTimer = null;
        }
        cardsEntity.setAttribute('visible', 'false');
        setInteractive(false);
    }

    // --- Création des zones cliquables (Hit Zones) ---

    // Bouton CLOSE X
    hitZones.push(createHitZone(cardsEntity, {
        x: CANVAS_W - 150, y: 34, w: 114, h: 50,
        canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
        onClick: close
    }));

    // Flèche gauche (<)
    hitZones.push(createHitZone(cardsEntity, {
        x: 26, y: cardY + cardH / 2 - 42, w: 58, h: 84,
        canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
        onClick: () => {
            if (targetIndex > 0) {
                targetIndex--;
                startAnimation();
            }
        }
    }));

    // Flèche droite (>)
    hitZones.push(createHitZone(cardsEntity, {
        x: CANVAS_W - 26 - 58, y: cardY + cardH / 2 - 42, w: 58, h: 84,
        canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
        onClick: () => {
            if (targetIndex < maxScroll) {
                targetIndex++;
                startAnimation();
            }
        }
    }));

    // Boutons "SEE ANSWER" des 4 cartes actuellement visibles
    for (let i = 0; i < VISIBLE_COUNT; i++) {
        const bx = startX + i * step + 22;
        const by = cardY + cardBtnOffsetY;
        hitZones.push(createHitZone(cardsEntity, {
            x: bx, y: by, w: cardBtnW, h: cardBtnH,
            canvasW: CANVAS_W, canvasH: CANVAS_H, planeW: PLANE_W, planeH: PLANE_H,
            onClick: () => {
                const cardIndex = targetIndex + i;
                const card = cards[cardIndex];
                if (card && typeof onSeeAnswer === 'function') {
                    onSeeAnswer({ card, index: cardIndex });
                }
            }
        }));
    }

    // Premier rendu immédiat + re-rendu dès que la police est chargée
    render();
    onFontReady(() => render());

    return { el: cardsEntity, open, close };
}