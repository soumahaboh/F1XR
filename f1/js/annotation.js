// js/annotation.js — Annotations 3D de la F1 avec étiquettes CanvasTexture ultra nettes
// Remplace <a-text> (sujet aux contours noirs à distance) par un Canvas 2D haute résolution.

// --- Composant A-Frame : oriente toujours un panneau face à la caméra (billboard) ---
if (!AFRAME.components['face-camera']) {
    AFRAME.registerComponent('face-camera', {
        init: function () {
            this.camPos = new THREE.Vector3();
        },
        tick: function () {
            const cam = this.el.sceneEl.camera;
            if (!cam) return;
            cam.getWorldPosition(this.camPos);
            this.el.object3D.lookAt(this.camPos);
        }
    });
}

/**
 * Récupère les couleurs du thème actif depuis window.UI_THEME.
 */
function getAnnotationTheme() {
    const t = (typeof window !== 'undefined' && window.UI_THEME) ? window.UI_THEME : null;
    const rawBase = t?.baseColor || '#00f5ff';
    const cleanBase = rawBase.replace('#', '').slice(0, 6);

    return {
        accent: `#${cleanBase}`,
        text: t?.text || '#ffffff'
    };
}

/**
 * Découpe un texte sur plusieurs lignes pour qu'il tienne dans maxWidth.
 */
function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = (text || '').split(' ');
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

function createAnnotationPanel(label, description, theme) {
    const W = 512;
    const H = 160;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Ombre portée noire douce pour détacher le texte du menu derrière
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;

    // Titre de la pièce (couleur d'accent du thème + fin contour noir pour le contraste)
    ctx.font = 'bold 42px sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.strokeText(label || '', W / 2, 46);
    ctx.fillStyle = theme.accent;
    ctx.fillText(label || '', W / 2, 46);

    // Description courte (blanc + fin contour noir)
    ctx.font = '600 26px sans-serif';
    ctx.lineWidth = 3;
    ctx.fillStyle = theme.text;
    wrapCanvasText(ctx, description || '', W / 2, 96, W - 40, 32);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;

    const plane = document.createElement('a-plane');
    plane.setAttribute('width', '1.15');
    plane.setAttribute('height', '0.36');
    plane.setAttribute('material', 'shader: flat; transparent: true; depthWrite: false; side: double;');

    plane.addEventListener('loaded', () => {
        const mesh = plane.getObject3D('mesh');
        if (mesh) {
            mesh.material.map = texture;
            mesh.material.needsUpdate = true;
            mesh.renderOrder = 10; // Garantit que l'étiquette passe devant le menu en fond
        }
    });

    return plane;
}
/**
 * Charge un fichier JSON d'annotations et les injecte dans un conteneur A-Frame.
 */
window.loadAnnotations = async function (jsonUrl, containerId = 'f1-assemblee') {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.querySelectorAll('.f1-annotation').forEach(el => el.remove());

    const theme = getAnnotationTheme();

    try {
        const res = await fetch(jsonUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const items = await res.json();

        items.forEach(item => {
            const lineH = item.lineHeight ?? 0.45;
            const panelY = lineH + 0.17;

            const root = document.createElement('a-entity');
            root.setAttribute('id', `ann-${item.id}`);
            root.setAttribute('class', 'f1-annotation');
            root.setAttribute('position', item.position);

            // 1. Point lumineux sur la pièce 3D
            const dot = document.createElement('a-sphere');
            dot.setAttribute('radius', '0.03');
            dot.setAttribute('color', theme.accent);
            root.appendChild(dot);

            // 2. Ligne verticale
            const line = document.createElement('a-entity');
            line.setAttribute('line', `start: 0 0 0; end: 0 ${lineH} 0; color: ${theme.accent}`);
            root.appendChild(line);

            // 3. Étiquette Canvas 2D (face caméra)
            const panel = document.createElement('a-entity');
            panel.setAttribute('position', `0 ${panelY} 0`);
            panel.setAttribute('face-camera', '');

            const labelPlane = createAnnotationPanel(item.label, item.description, theme);
            panel.appendChild(labelPlane);

            root.appendChild(panel);
            container.appendChild(root);
        });
    } catch (err) {
        console.error('Erreur chargement annotations :', err);
    }
};

// --- Chargement automatique dès que tous les modules (dont UI_THEME) sont prêts ---
window.addEventListener('load', () => {
    window.loadAnnotations('../f1/data/annotation.json', 'f1-assemblee');
});