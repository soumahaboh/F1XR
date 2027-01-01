// js/homeMenu.js — Grille 4x4 mosaïque dans un cadre sci-fi cyan transparent + bouton Quitter + Slider Passthrough
// Préparé pour fonctionner en page unique (SPA) : appelle les modules (f1, ADN, ARN...) sans couper le passthrough.

import { getPassthroughLevel, applyPassthroughLevel, drawSciFiSlider } from '../../share/passthroughSlider.js?v=1';
import { UI_FONT, onFontReady } from '../../share/fonts.js';

function drawImageCover(ctx, img, x, y, w, h) {
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let sx = 0, sy = 0, sw = img.width, sh = img.height;

    if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) / 2;
    } else {
        sh = img.width / boxRatio;
        sy = (img.height - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// Forme sci-fi à coins biseautés (chamfered)
function drawChamferedRect(ctx, x, y, w, h, cut = 10) {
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

export function initHomeMenu({ sceneEl, onSelectItem, onExit }) {
    if (!sceneEl) return null;

    // Dimensions optimisées pour le FOV confortable de la Quest 3
    const CANVAS_W = 1480;
    const CANVAS_H = 980;
    const PLANE_W = 1.84;
    const PLANE_H = 1.22;

    // Marges du double cadre sci-fi et de la barre de boutons du bas
    const FRAME_X = 24;
    const FRAME_Y = 24;
    const FRAME_W = CANVAS_W - FRAME_X * 2;
    const FRAME_H = CANVAS_H - FRAME_Y * 2;

    const GRID_X = FRAME_X + 20;
    const GRID_Y = FRAME_Y + 20;
    const GRID_W = FRAME_W - 40;
    const GRID_H = 816; // Zone exacte pour la grille 4x4

    const COLS = 4;
    const VISIBLE_ROWS = 4;
    const cellW = GRID_W / COLS;
    const cellH = GRID_H / VISIBLE_ROWS;

    // Bouton "QUITTER" réduit, style sci-fi biseauté en bas à gauche
    const EXIT_BTN = {
        x: FRAME_X + 20,
        y: GRID_Y + GRID_H + 18,
        w: 210,
        h: 56
    };

    // Slider sci-fi "PASSTHROUGH" à côté du bouton QUITTER
    const SLIDER_RECT = {
        x: EXIT_BTN.x + EXIT_BTN.w + 48,
        y: EXIT_BTN.y,
        w: 420,
        h: EXIT_BTN.h
    };
    let dimLevel = getPassthroughLevel(0.95);
    let sliderHovered = false;
    applyPassthroughLevel(dimLevel);

    const menuEntity = document.createElement('a-entity');
    menuEntity.setAttribute('id', 'home-menu');
    menuEntity.setAttribute('position', '0 1.28 -1.65');
    sceneEl.appendChild(menuEntity);

    // Conteneur unique où seront affichées les fenêtres des modules (f1, ADN, ARN...)
    let moduleContainer = document.getElementById('module-container');
    if (!moduleContainer) {
        moduleContainer = document.createElement('a-entity');
        moduleContainer.setAttribute('id', 'module-container');
        moduleContainer.setAttribute('visible', 'false');
        sceneEl.appendChild(moduleContainer);
    }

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

    let items = [];
    const loadedImages = {};
    let scrollY = 0;
    let maxScrollY = 0;
    let hoveredIndex = -1;
    let exitHovered = false;
    let hitZones = [];
    let isOpen = true;
    let activeModuleItem = null;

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

    function createHitPlane(x, y, w, h, onEnter, onLeave, onClick) {
        const btn = document.createElement('a-plane');
        const worldW = (w / CANVAS_W) * PLANE_W;
        const worldH = (h / CANVAS_H) * PLANE_H;
        const worldX = ((x + w / 2) / CANVAS_W - 0.5) * PLANE_W;
        const worldY = (0.5 - (y + h / 2) / CANVAS_H) * PLANE_H;

        btn.setAttribute('width', worldW);
        btn.setAttribute('height', worldH);
        btn.setAttribute('position', `${worldX} ${worldY} 0.008`);
        btn.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
        if (isOpen) btn.classList.add('cliquable');

        btn.addEventListener('mouseenter', onEnter);
        btn.addEventListener('mouseleave', onLeave);
        btn.addEventListener('click', onClick);

        menuEntity.appendChild(btn);
        hitZones.push(btn);
    }

    function openModule(item) {
        activeModuleItem = item;
        close();
        moduleContainer.setAttribute('visible', 'true');

        // Notifie la page principale pour charger/afficher la fenêtre demandée (f1, ADN, ARN...)
        if (typeof onSelectItem === 'function') {
            onSelectItem(item, moduleContainer);
        }
        window.dispatchEvent(new CustomEvent('hub:open-module', {
            detail: { item, container: moduleContainer }
        }));
    }

    function returnHome() {
        activeModuleItem = null;
        moduleContainer.setAttribute('visible', 'false');
        dimLevel = getPassthroughLevel(dimLevel);
        applyPassthroughLevel(dimLevel);
        open();
    }

    function updateHitZones() {
        hitZones.forEach((hz) => hz.remove());
        hitZones = [];

        // Hitboxes des miniatures visibles
        items.forEach((item, index) => {
            const col = index % COLS;
            const row = Math.floor(index / COLS);
            const x = GRID_X + col * cellW;
            const y = GRID_Y + row * cellH - scrollY;

            if (y + cellH < GRID_Y || y > GRID_Y + GRID_H) return;

            const clippedTop = Math.max(y, GRID_Y);
            const clippedBottom = Math.min(y + cellH, GRID_Y + GRID_H);
            const visibleH = clippedBottom - clippedTop;
            if (visibleH <= 10) return;

            createHitPlane(
                x, clippedTop, cellW, visibleH,
                () => { hoveredIndex = index; render(); },
                () => { if (hoveredIndex === index) { hoveredIndex = -1; render(); } },
                () => { openModule(item); }
            );
        });

        // Hitbox du bouton QUITTER
        createHitPlane(
            EXIT_BTN.x, EXIT_BTN.y, EXIT_BTN.w, EXIT_BTN.h,
            () => { exitHovered = true; render(); },
            () => { exitHovered = false; render(); },
            () => {
                if (typeof onExit === 'function') {
                    onExit();
                } else if (sceneEl && typeof sceneEl.exitVR === 'function') {
                    sceneEl.exitVR();
                }
            }
        );

        // Hitboxes du Slider PASSTHROUGH
        const step = 0.1;
        // Flèche gauche (plus transparent / plus de passthrough)
        createHitPlane(
            SLIDER_RECT.x, SLIDER_RECT.y, 50, SLIDER_RECT.h,
            () => { sliderHovered = true; render(); },
            () => { sliderHovered = false; render(); },
            () => {
                dimLevel = applyPassthroughLevel(dimLevel - step);
                render();
            }
        );
        // Flèche droite (plus sombre / plus VR)
        createHitPlane(
            SLIDER_RECT.x + SLIDER_RECT.w - 50, SLIDER_RECT.y, 50, SLIDER_RECT.h,
            () => { sliderHovered = true; render(); },
            () => { sliderHovered = false; render(); },
            () => {
                dimLevel = applyPassthroughLevel(dimLevel + step);
                render();
            }
        );

        refreshRaycasters();
    }

    function drawExitButton() {
        const { x, y, w, h } = EXIT_BTN;

        ctx.save();
        drawChamferedRect(ctx, x, y, w, h, 10);
        ctx.fillStyle = exitHovered ? 'rgba(0, 220, 255, 0.22)' : 'rgba(5, 18, 28, 0.55)';
        ctx.fill();

        if (exitHovered) {
            ctx.shadowColor = 'rgba(0, 235, 255, 0.9)';
            ctx.shadowBlur = 12;
        }
        ctx.strokeStyle = exitHovered ? 'rgba(130, 245, 255, 1)' : 'rgba(0, 210, 235, 0.75)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Liseré interne très fin
        drawChamferedRect(ctx, x + 4, y + 4, w - 8, h - 8, 8);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(0, 210, 235, 0.32)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Flèche retour "←"
        const arrowX = x + 30;
        const arrowY = y + h / 2;
        ctx.fillStyle = '#e6fbff';
        ctx.beginPath();
        ctx.moveTo(arrowX - 10, arrowY);
        ctx.lineTo(arrowX + 2, arrowY - 8);
        ctx.lineTo(arrowX + 2, arrowY - 3);
        ctx.lineTo(arrowX + 14, arrowY - 3);
        ctx.lineTo(arrowX + 14, arrowY + 3);
        ctx.lineTo(arrowX + 2, arrowY + 3);
        ctx.lineTo(arrowX + 2, arrowY + 8);
        ctx.closePath();
        ctx.fill();

        // Texte "QUITTER"
        ctx.font = `600 22px ${UI_FONT}`;
        ctx.fillStyle = '#e6fbff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('QUITTER', x + w / 2 + 16, y + h / 2 + 1);
        ctx.restore();
    }

    function render() {
        // Fond totalement transparent
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // 1. Double cadre sci-fi cyan décalé
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 210, 235, 0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(FRAME_X + 10, FRAME_Y - 10, FRAME_W, FRAME_H);

        ctx.strokeStyle = 'rgba(80, 230, 255, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(FRAME_X, FRAME_Y, FRAME_W, FRAME_H);

        const corner = 26;
        ctx.strokeStyle = '#9ef7ff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(FRAME_X, FRAME_Y + corner); ctx.lineTo(FRAME_X, FRAME_Y); ctx.lineTo(FRAME_X + corner, FRAME_Y);
        ctx.moveTo(FRAME_X + FRAME_W - corner, FRAME_Y); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y + corner);
        ctx.moveTo(FRAME_X, FRAME_Y + FRAME_H - corner); ctx.lineTo(FRAME_X, FRAME_Y + FRAME_H); ctx.lineTo(FRAME_X + corner, FRAME_Y + FRAME_H);
        ctx.moveTo(FRAME_X + FRAME_W - corner, FRAME_Y + FRAME_H); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y + FRAME_H); ctx.lineTo(FRAME_X + FRAME_W, FRAME_Y + FRAME_H - corner);
        ctx.stroke();
        ctx.restore();

        // 2. Grille 4x4 mosaïque (zéro espace, coins droits, 100% image)
        ctx.save();
        ctx.beginPath();
        ctx.rect(GRID_X, GRID_Y, GRID_W, GRID_H);
        ctx.clip();

        items.forEach((item, index) => {
            const col = index % COLS;
            const row = Math.floor(index / COLS);
            const x = GRID_X + col * cellW;
            const y = GRID_Y + row * cellH - scrollY;

            if (y + cellH < GRID_Y - 20 || y > GRID_Y + GRID_H + 20) return;

            const isHovered = hoveredIndex === index;
            const scale = isHovered ? 0.94 : 1.0;
            const drawW = cellW * scale;
            const drawH = cellH * scale;
            const drawX = x + (cellW - drawW) / 2;
            const drawY = y + (cellH - drawH) / 2;

            ctx.save();
            ctx.beginPath();
            ctx.rect(drawX, drawY, drawW, drawH);
            ctx.clip();

            const img = loadedImages[item.thumb];
            if (img) {
                drawImageCover(ctx, img, drawX, drawY, drawW, drawH);
            } else {
                ctx.fillStyle = 'rgba(20, 30, 40, 0.35)';
                ctx.fillRect(drawX, drawY, drawW, drawH);
            }
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.rect(drawX, drawY, drawW, drawH);
            if (isHovered) {
                ctx.shadowColor = 'rgba(80, 235, 255, 0.95)';
                ctx.shadowBlur = 14;
                ctx.strokeStyle = 'rgba(150, 245, 255, 1)';
                ctx.lineWidth = 3;
            } else {
                ctx.strokeStyle = 'rgba(0, 210, 235, 0.18)';
                ctx.lineWidth = 1;
            }
            ctx.stroke();
            ctx.restore();
        });

        ctx.restore();

        // Fine ligne de séparation cyan entre la mosaïque et la barre du bouton
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 210, 235, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(GRID_X, GRID_Y + GRID_H);
        ctx.lineTo(GRID_X + GRID_W, GRID_Y + GRID_H);
        ctx.stroke();
        ctx.restore();

        // 3. Barre de défilement discrète si > 16 miniatures
        if (maxScrollY > 0) {
            const trackX = GRID_X + GRID_W + 6;
            const trackY = GRID_Y;
            const trackH = GRID_H;
            const trackW = 4;

            ctx.fillStyle = 'rgba(0, 210, 235, 0.18)';
            ctx.fillRect(trackX, trackY, trackW, trackH);

            const totalH = GRID_H + maxScrollY;
            const thumbH = Math.max(48, (GRID_H / totalH) * trackH);
            const thumbY = trackY + (scrollY / maxScrollY) * (trackH - thumbH);

            ctx.fillStyle = 'rgba(100, 235, 255, 0.8)';
            ctx.fillRect(trackX, thumbY, trackW, thumbH);
        }

        // 4. Bouton QUITTER + Slider PASSTHROUGH
        drawExitButton();
        drawSciFiSlider(ctx, SLIDER_RECT, dimLevel, {
            label: 'PASSTHROUGH',
            hovered: sliderHovered
        });

        texture.needsUpdate = true;
    }

    function loadCatalog() {
        fetch('data/catalog.json?v=' + Date.now())
            .then((res) => res.json())
            .then((data) => {
                items = [...data].sort((a, b) => new Date(b.date) - new Date(a.date));

                const totalRows = Math.ceil(items.length / COLS);
                const totalHeight = totalRows * cellH;
                maxScrollY = Math.max(0, totalHeight - GRID_H);
                scrollY = 0;

                items.forEach((item) => {
                    if (item.thumb && !loadedImages[item.thumb]) {
                        const img = new Image();
                        img.onload = () => {
                            loadedImages[item.thumb] = img;
                            render();
                        };
                        img.src = item.thumb;
                    }
                });

                render();
                updateHitZones();
            })
            .catch((err) => {
                console.error('Erreur chargement catalog.json :', err);
                render();
            });
    }

    function bindJoystickScroll() {
        ['hand-right', 'hand-left'].forEach((id) => {
            const ctrl = document.getElementById(id);
            if (!ctrl) return;
            ctrl.addEventListener('thumbstickmoved', (evt) => {
                if (!isOpen || maxScrollY <= 0) return;

                const axisY = evt.detail.y;
                if (Math.abs(axisY) < 0.15) return;

                scrollY = Math.max(0, Math.min(maxScrollY, scrollY + axisY * 22));
                render();
                updateHitZones();
            });
        });
    }

    function open() {
        isOpen = true;
        menuEntity.setAttribute('visible', 'true');
        render();
        setHitZonesActive(true);
    }

    function close() {
        isOpen = false;
        hoveredIndex = -1;
        exitHovered = false;
        sliderHovered = false;
        menuEntity.setAttribute('visible', 'false');
        setHitZonesActive(false);
    }

    // Permet à n'importe quel module (f1, ADN, ARN...) de revenir au menu Home sans recharger la page
    window.addEventListener('hub:return-home', returnHome);

    bindJoystickScroll();
    loadCatalog();
    onFontReady(() => render());

    return {
        el: menuEntity,
        moduleContainer,
        open,
        close,
        openModule,
        returnHome,
        getActiveModule: () => activeModuleItem
    };
}