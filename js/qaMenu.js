// js/qaMenu.js — Menu Q&A style sci-fi / Void Runner
// Ouvre le pop-up horizontal (qaPopup.js) au clic sur "Explore Q&A"

import { initQaPopup } from './qaPopup.js';

const SAMPLE_QA = [
    {
        q: "When was the modern Formula 1 World Championship created?",
        a: "The modern Formula 1 World Championship began in 1950 at Silverstone, UK. Giuseppe Farina won the very first Drivers' title driving an Alfa Romeo."
    },
    {
        q: "Why do Formula 1 cars have upside-down wings?",
        a: "Unlike airplanes that generate lift, F1 wings push the car downward onto the track (downforce), allowing much higher cornering speeds without losing grip."
    },
    {
        q: "What is the role of the Halo safety device?",
        a: "Introduced in 2018, the titanium Halo protects the driver's head from flying debris and large impacts during crashes. It can withstand the weight of a London bus."
    }
];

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

// Convertit une zone (x, y, w, h) du canvas (1280x760) en position 3D sur le plan (1.75m x 1.04m)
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

    // Pop-up horizontal Q&A (s'ouvre devant le menu au clic sur "Explore Q&A")
    const qaPopup = initQaPopup({ sceneEl });

    // État du menu
    let activeTab = 'home'; // 'home' | 'qa' | 'models' | 'exploded'
    let qaIndex = 0;
    let showAnswer = false;
    let seeAnswerHit = null;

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

    const nextW = 330;
    const nextH = 74;
    const nextX = CANVAS_W - 64 - nextW;
    const nextY = CANVAS_H - 115;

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

        // 1. Fond sombre semi-transparent + lueur cyan
        ctx.fillStyle = 'rgba(8, 15, 22, 0.78)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const glow = ctx.createRadialGradient(CANVAS_W * 0.65, CANVAS_H * 0.45, 40, CANVAS_W * 0.65, CANVAS_H * 0.45, CANVAS_W * 0.55);
        glow.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // 2. Cadre extérieur fin cyan
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, CANVAS_W - 4, CANVAS_H - 4);

        // 3. Titre en haut à gauche
        ctx.fillStyle = '#38bdf8';
        ctx.font = `900 54px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText('FORMULA 1', 56, 108);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 20px ${font}`;
        ctx.fillText('INTERACTIVE ARCHIVE', 58, 140);

        // 4. Colonne de boutons à gauche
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

        // 5. Zone de contenu à droite selon l'onglet actif
        const rightX = 500;
        const rightW = CANVAS_W - rightX - 64;
        const centerX = rightX + rightW / 2;

        ctx.textAlign = 'center';

        if (activeTab === 'qa') {
            const item = SAMPLE_QA[qaIndex];
            ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.font = `700 24px ${font}`;
            ctx.fillText(`QUESTION ${qaIndex + 1} / ${SAMPLE_QA.length}`, centerX, 225);

            ctx.fillStyle = '#38bdf8';
            ctx.font = `800 36px ${font}`;
            wrapText(ctx, item.q, centerX, 290, rightW - 30, 46);

            if (showAnswer) {
                ctx.fillStyle = 'rgba(226, 232, 240, 0.95)';
                ctx.font = `400 26px ${font}`;
                wrapText(ctx, item.a, centerX, 420, rightW - 30, 38);
            }
        } else if (activeTab === 'models') {
            ctx.fillStyle = '#38bdf8';
            ctx.font = `900 46px ${font}`;
            ctx.fillText('3D MODELS', centerX, 270);
            ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
            ctx.font = `400 26px ${font}`;
            wrapText(ctx, 'More interactive 3D models coming soon (DNA, Jet Engine, Solar System).', centerX, 345, rightW - 40, 40);
        } else if (activeTab === 'exploded') {
            ctx.fillStyle = '#38bdf8';
            ctx.font = `900 46px ${font}`;
            ctx.fillText('EXPLODED VIEW', centerX, 270);
            ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
            ctx.font = `400 26px ${font}`;
            wrapText(ctx, 'Exploded view toggle will be connected here.', centerX, 345, rightW - 40, 40);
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
                'Select "Explore Q&A" on the left to start exploring questions and answers about Formula 1.',
                centerX,
                388,
                rightW - 40,
                40
            );
        }

        // 6. Bouton bas gauche : ← QUIT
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

        // 7. Bouton bas droit : SEE ANSWER -> (visible UNIQUEMENT dans Explore Q&A)
        if (activeTab === 'qa') {
            drawChamferedRect(ctx, nextX, nextY, nextW, nextH, 12);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = `800 24px ${font}`;
            ctx.textAlign = 'center';
            ctx.fillText(showAnswer ? 'NEXT QUESTION  ->' : 'SEE ANSWER  ->', nextX + nextW / 2, nextY + 46);

            if (seeAnswerHit) seeAnswerHit.classList.add('cliquable');
        } else {
            if (seeAnswerHit) seeAnswerHit.classList.remove('cliquable');
        }

        texture.needsUpdate = true;
        refreshRaycasters();
    }

    // Zones cliquables pour les 4 boutons à gauche
    buttons.forEach((b, i) => {
        const y = startY + i * (btnH + gap);
        createHitZone(menuEntity, {
            x: btnX, y, w: btnW, h: btnH,
            onClick: () => {
                activeTab = b.id;
                if (b.id === 'qa') {
                    showAnswer = false;
                    if (qaPopup) qaPopup.open();
                } else {
                    if (qaPopup) qaPopup.close();
                }
                render();
            }
        });
    });

    // Zone cliquable pour SEE ANSWER / NEXT QUESTION
    seeAnswerHit = createHitZone(menuEntity, {
        x: nextX, y: nextY, w: nextW, h: nextH,
        onClick: () => {
            if (activeTab !== 'qa') return;
            if (!showAnswer) {
                showAnswer = true;
            } else {
                qaIndex = (qaIndex + 1) % SAMPLE_QA.length;
                showAnswer = false;
            }
            render();
        }
    });

    render();
    return menuEntity;
}