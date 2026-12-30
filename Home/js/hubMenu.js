// js/hubMenu.js — Menu principal (Hub) : grille 4x4 scrollable, 100% image, effet hover tactile


function drawRoundedRect(ctx, x, y, w, h, r = 12) {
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

// Equivalent de object-fit: cover sur Canvas 2D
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

export function initHubMenu({ sceneEl, onSelectItem }) {
    if (!sceneEl) return null;

    // Dimensions optimisées pour le FOV confortable de la Quest 3 (~56° horizontal)
    const CANVAS_W = 1440;
    const CANVAS_H = 880;
    const PLANE_W = 1.80;
    const PLANE_H = 1.10;

    // Paramètres de la grille 4x4
    const COLS = 4;
    const VISIBLE_ROWS = 4;
    const PAD_X = 36;
    const PAD_Y = 36;
    const GAP_X = 20;
    const GAP_Y = 18;
    const SCROLLBAR_SPACE = 20;

    const gridW = CANVAS_W - PAD_X * 2 - SCROLLBAR_SPACE;
    const gridH = CANVAS_H - PAD_Y * 2;
    const cellW = (gridW - GAP_X * (COLS - 1)) / COLS;
    const cellH = (gridH - GAP_Y * (VISIBLE_ROWS - 1)) / VISIBLE_ROWS;

    const menuEntity = document.createElement('a-entity');
    menuEntity.setAttribute('id', 'hub-menu');
    menuEntity.setAttribute('position', '0 1.28 -1.65');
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

    let items = [];
    const loadedImages = {};
    let scrollY = 0;
    let maxScrollY = 0;
    let hoveredIndex = -1;
    let hitZones = [];

    function refreshRaycasters() {
        ['hand-right', 'hand-left', 'hand-right-tracking', 'hand-left-tracking'].forEach((id) => {
            const h = document.getElementById(id);
            if (h && h.components && h.components.raycaster) {
                h.components.raycaster.refreshObjects();
            }
        });
    }

    function updateHitZones() {
        hitZones.forEach((hz) => hz.remove());
        hitZones = [];

        items.forEach((item, index) => {
            const col = index % COLS;
            const row = Math.floor(index / COLS);
            const x = PAD_X + col * (cellW + GAP_X);
            const y = PAD_Y + row * (cellH + GAP_Y) - scrollY;

            // Ne crée la hitbox que si la carte est visible dans la fenêtre
            if (y + cellH < PAD_Y || y > CANVAS_H - PAD_Y) return;

            const clippedTop = Math.max(y, PAD_Y);
            const clippedBottom = Math.min(y + cellH, CANVAS_H - PAD_Y);
            const visibleH = clippedBottom - clippedTop;
            if (visibleH <= 10) return;

            const btn = document.createElement('a-plane');
            const worldW = (cellW / CANVAS_W) * PLANE_W;
            const worldH = (visibleH / CANVAS_H) * PLANE_H;
            const worldX = ((x + cellW / 2) / CANVAS_W - 0.5) * PLANE_W;
            const worldY = (0.5 - (clippedTop + visibleH / 2) / CANVAS_H) * PLANE_H;

            btn.setAttribute('width', worldW);
            btn.setAttribute('height', worldH);
            btn.setAttribute('position', `${worldX} ${worldY} 0.008`);
            btn.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false;');
            btn.classList.add('cliquable');

            btn.addEventListener('mouseenter', () => {
                hoveredIndex = index;
                render();
            });
            btn.addEventListener('mouseleave', () => {
                if (hoveredIndex === index) {
                    hoveredIndex = -1;
                    render();
                }
            });
            btn.addEventListener('click', () => {
                if (typeof onSelectItem === 'function') {
                    onSelectItem(item);
                }
            });

            menuEntity.appendChild(btn);
            hitZones.push(btn);
        });

        refreshRaycasters();
    }

    function render() {
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // Cadre principal sombre translucide aux coins arrondis
        drawRoundedRect(ctx, 4, 4, CANVAS_W - 8, CANVAS_H - 8, 28);
        ctx.fillStyle = 'rgba(5, 12, 20, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Zone de découpe (clipping) pour que les cartes disparaissent proprement au scroll
        ctx.save();
        drawRoundedRect(ctx, PAD_X - 6, PAD_Y - 6, gridW + 12, gridH + 12, 14);
        ctx.clip();

        items.forEach((item, index) => {
            const col = index % COLS;
            const row = Math.floor(index / COLS);
            const x = PAD_X + col * (cellW + GAP_X);
            const y = PAD_Y + row * (cellH + GAP_Y) - scrollY;

            // Ignore les cartes hors champ
            if (y + cellH < PAD_Y - 20 || y > CANVAS_H - PAD_Y + 20) return;

            const isHovered = hoveredIndex === index;
            // Effet d'enfoncement léger au survol (échelle réduite vers le centre)
            const scale = isHovered ? 0.94 : 1.0;
            const drawW = cellW * scale;
            const drawH = cellH * scale;
            const drawX = x + (cellW - drawW) / 2;
            const drawY = y + (cellH - drawH) / 2;

            ctx.save();
            drawRoundedRect(ctx, drawX, drawY, drawW, drawH, 12);
            ctx.clip();

            const img = loadedImages[item.thumb];
            if (img) {
                drawImageCover(ctx, img, drawX, drawY, drawW, drawH);
            } else {
                // Fond neutre en attendant le chargement de la miniature
                ctx.fillStyle = 'rgba(18, 30, 44, 0.9)';
                ctx.fillRect(drawX, drawY, drawW, drawH);
            }
            ctx.restore();

            // Bordure de carte : liseré lumineux fin au survol, contour discret au repos
            ctx.save();
            drawRoundedRect(ctx, drawX, drawY, drawW, drawH, 12);
            if (isHovered) {
                ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
                ctx.shadowBlur = 14;
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
                ctx.lineWidth = 3;
            } else {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
                ctx.lineWidth = 1.5;
            }
            ctx.stroke();
            ctx.restore();
        });

        ctx.restore();

        // Barre de défilement discrète à droite (visible uniquement s'il y a plus de 16 objets)
        if (maxScrollY > 0) {
            const trackX = CANVAS_W - PAD_X + 6;
            const trackY = PAD_Y;
            const trackH = gridH;
            const trackW = 6;

            drawRoundedRect(ctx, trackX, trackY, trackW, trackH, 3);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
            ctx.fill();

            const totalH = gridH + maxScrollY;
            const thumbH = Math.max(48, (gridH / totalH) * trackH);
            const thumbY = trackY + (scrollY / maxScrollY) * (trackH - thumbH);

            drawRoundedRect(ctx, trackX, thumbY, trackW, thumbH, 3);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.fill();
        }

        texture.needsUpdate = true;
    }

    function loadCatalog() {
        fetch('data/catalog.json?v=' + Date.now())
            .then((res) => res.json())
            .then((data) => {
                // Tri automatique du plus récent au plus ancien
                items = [...data].sort((a, b) => new Date(b.date) - new Date(a.date));

                const totalRows = Math.ceil(items.length / COLS);
                const totalHeight = totalRows * cellH + Math.max(0, totalRows - 1) * GAP_Y;
                maxScrollY = Math.max(0, totalHeight - gridH);
                scrollY = 0;

                // Précharge les miniatures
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

    // Écoute du joystick (droit ou gauche) pour scroller verticalement
    function bindJoystickScroll() {
        ['hand-right', 'hand-left'].forEach((id) => {
            const ctrl = document.getElementById(id);
            if (!ctrl) return;
            ctrl.addEventListener('thumbstickmoved', (evt) => {
                if (menuEntity.getAttribute('visible') === 'false') return;
                if (maxScrollY <= 0) return;

                const axisY = evt.detail.y;
                if (Math.abs(axisY) < 0.15) return;

                scrollY = Math.max(0, Math.min(maxScrollY, scrollY + axisY * 22));
                render();
                updateHitZones();
            });
        });
    }

    bindJoystickScroll();
    loadCatalog();

    return {
        el: menuEntity,
        open: () => {
            menuEntity.setAttribute('visible', 'true');
            render();
            updateHitZones();
        },
        close: () => {
            hoveredIndex = -1;
            menuEntity.setAttribute('visible', 'false');
        }
    };
}