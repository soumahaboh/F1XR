// js/qaMenu.js — Interface Q&A style sci-fi / Void Runner (visuel seul, sans actions)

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

function renderMenuCanvas(canvas) {
    const W = canvas.width;
    const H = canvas.height;
    const ctx = canvas.getContext('2d');
    const font = '"Segoe UI", Roboto, -apple-system, BlinkMacSystemFont, sans-serif';

    ctx.clearRect(0, 0, W, H);

    // 1. Fond sombre semi-transparent + lueur cyan subtile
    ctx.fillStyle = 'rgba(8, 15, 22, 0.78)';
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.65, H * 0.45, 40, W * 0.65, H * 0.45, W * 0.55);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0.14)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 2. Cadre extérieur fin cyan
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // 3. Titre en haut à gauche
    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 54px ${font}`;
    ctx.textAlign = 'left';
    ctx.fillText('FORMULE 1', 56, 108);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.font = `600 20px ${font}`;
    ctx.fillText('ARCHIVE INTERACTIVE', 58, 140);

    // 4. Colonne de boutons biseautés à gauche
    const buttons = ['HISTOIRE', 'MOTEUR', 'AERODYNAMIQUE', 'PNEUS', 'SECURITE'];
    const btnX = 56;
    const btnW = 360;
    const btnH = 74;
    const startY = 195;
    const gap = 22;

    buttons.forEach((label, i) => {
        const y = startY + i * (btnH + gap);
        const isFirst = i === 0;

        drawChamferedRect(ctx, btnX, y, btnW, btnH, 12);
        ctx.fillStyle = isFirst ? 'rgba(56, 189, 248, 0.22)' : 'rgba(15, 23, 42, 0.65)';
        ctx.fill();
        ctx.strokeStyle = isFirst ? '#38bdf8' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = isFirst ? 3 : 2;
        ctx.stroke();

        // Texte du bouton
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 24px ${font}`;
        ctx.textAlign = 'left';
        ctx.fillText(label, btnX + 26, y + 46);

        // Petit indicateur circulaire à droite
        ctx.beginPath();
        ctx.arc(btnX + btnW - 34, y + btnH / 2, 11, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        if (isFirst) {
            ctx.beginPath();
            ctx.arc(btnX + btnW - 34, y + btnH / 2, 5, 0, Math.PI * 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fill();
        }
    });

    // 5. Zone de lecture principale à droite
    const rightX = 500;
    const rightW = W - rightX - 64;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = `700 32px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText('BIENVENUE DANS', rightX + rightW / 2, 235);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 58px ${font}`;
    ctx.fillText('FORMULE 1', rightX + rightW / 2, 298);

    const sampleText =
        "Quand le championnat moderne de Formule 1 a-t-il ete cree ? Selectionne une categorie a gauche pour decouvrir l'histoire, la mecanique et les secrets aerodynamiques de la monoplace.";
    ctx.fillStyle = 'rgba(226, 232, 240, 0.90)';
    ctx.font = `400 26px ${font}`;
    ctx.textAlign = 'center';
    wrapText(ctx, sampleText, rightX + rightW / 2, 378, rightW - 40, 40);

    // 6. Bouton bas gauche : ← RETOUR
    const backX = 56;
    const backY = H - 108;
    const backW = 210;
    const backH = 60;
    drawChamferedRect(ctx, backX, backY, backW, backH, 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 22px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText('<-  RETOUR', backX + backW / 2, backY + 38);

    // 7. Bouton bas droit : VOIR LA REPONSE →
    const nextW = 330;
    const nextH = 74;
    const nextX = W - 64 - nextW;
    const nextY = H - 115;
    drawChamferedRect(ctx, nextX, nextY, nextW, nextH, 12);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 24px ${font}`;
    ctx.textAlign = 'center';
    ctx.fillText('VOIR LA REPONSE  ->', nextX + nextW / 2, nextY + 46);
}

export function initQaMenu({ sceneEl }) {
    if (!sceneEl) return null;

    const menuEntity = document.createElement('a-entity');
    menuEntity.setAttribute('id', 'qa-menu');
    // Placé juste derrière / à droite de la F1
    menuEntity.setAttribute('position', '0 1.25 -1.65');
    sceneEl.appendChild(menuEntity);

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 760;
    renderMenuCanvas(canvas);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const geo = new THREE.PlaneGeometry(1.75, 1.04);
    const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false
    });

    menuEntity.setObject3D('mesh', new THREE.Mesh(geo, mat));
    return menuEntity;
}