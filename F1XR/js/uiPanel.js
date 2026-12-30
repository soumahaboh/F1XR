// js/uiPanel.js — Panneau et boutons style Cosmic XR (fond transparent, bords arrondis, texte blanc)
function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

// 1. Panneau d'informations global
AFRAME.registerComponent('glass-panel', {
    schema: {
        width: { type: 'number', default: 0.72 },
        height: { type: 'number', default: 0.80 }
    },

    init: function () {
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 1138;
        const ctx = canvas.getContext('2d');

        this.drawPanel(ctx, canvas.width, canvas.height);

        const texture = new THREE.CanvasTexture(canvas);
        texture.anisotropy = 8;

        const geo = new THREE.PlaneGeometry(this.data.width, this.data.height);
        const mat = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            depthWrite: false
        });

        this.el.setObject3D('mesh', new THREE.Mesh(geo, mat));
    },

    drawPanel: function (ctx, W, H) {
        ctx.clearRect(0, 0, W, H);

        drawRoundRect(ctx, 20, 20, W - 40, H - 40, 44);
        ctx.fillStyle = 'rgba(6, 8, 12, 0.38)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.stroke();

        const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 64px ${font}`;
        ctx.fillText('Formule 1', 72, 124);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = `30px ${font}`;
        ctx.fillText('Lorem ipsum dolor sit amet, consectetur', 72, 188);
        ctx.fillText('adipiscing elit, sed do eiusmod tempor', 72, 232);
        ctx.fillText('incididunt ut labore et dolore magna aliqua.', 72, 276);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(72, 330);
        ctx.lineTo(W - 72, 330);
        ctx.stroke();

        const stats = [
            { label: 'VITESSE MAX', value: '372', unit: 'km/h', x: 72, y: 405 },
            { label: 'PRIX MINIMUM', value: '15M', unit: '$', x: 540, y: 405 },
            { label: 'PREMIERE SORTIE', value: '1950', unit: '', x: 72, y: 585 },
            { label: 'INVENTEUR', value: 'Lorem', unit: '', x: 540, y: 585 }
        ];

        stats.forEach((s) => {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.font = `600 22px ${font}`;
            ctx.fillText(s.label, s.x, s.y);

            ctx.fillStyle = '#ffffff';
            ctx.font = `bold 64px ${font}`;
            ctx.fillText(s.value, s.x, s.y + 72);

            if (s.unit) {
                const valWidth = ctx.measureText(s.value).width;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
                ctx.font = `30px ${font}`;
                ctx.fillText(s.unit, s.x + valWidth + 12, s.y + 70);
            }
        });

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(72, 725);
        ctx.lineTo(W - 72, 725);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 22px ${font}`;
        ctx.fillText('TECHNOLOGIE MOTEUR', 72, 790);

        ctx.fillStyle = '#ffffff';
        ctx.font = `32px ${font}`;
        ctx.fillText('V6 Turbo Hybride — 1.6L (1000+ ch)', 72, 842);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 22px ${font}`;
        ctx.fillText('CONDITIONS DE TEST', 72, 932);

        ctx.fillStyle = '#ffffff';
        ctx.font = `32px ${font}`;
        ctx.fillText('Circuit sec — 22 C — Asphalte standard', 72, 984);
    }
});

// 2. Bouton arrondi style dock Cosmic XR
AFRAME.registerComponent('dock-button', {
    schema: {
        label: { type: 'string', default: 'Bouton' },
        width: { type: 'number', default: 0.22 },
        height: { type: 'number', default: 0.085 },
        highlight: { type: 'boolean', default: false }
    },

    init: function () {
        this.canvas = document.createElement('canvas');
        this.canvas.width = 512;
        this.canvas.height = 192;
        this.ctx = this.canvas.getContext('2d');
        this.hovered = false;

        this.texture = new THREE.CanvasTexture(this.canvas);
        this.texture.anisotropy = 8;

        const geo = new THREE.PlaneGeometry(this.data.width, this.data.height);
        const mat = new THREE.MeshBasicMaterial({
            map: this.texture,
            transparent: true,
            depthWrite: false
        });

        this.el.setObject3D('mesh', new THREE.Mesh(geo, mat));
        this.draw();

        this.el.addEventListener('mouseenter', () => {
            this.hovered = true;
            this.draw();
        });
        this.el.addEventListener('mouseleave', () => {
            this.hovered = false;
            this.draw();
        });
    },

    draw: function () {
        const ctx = this.ctx;
        const W = this.canvas.width;
        const H = this.canvas.height;
        ctx.clearRect(0, 0, W, H);

        drawRoundRect(ctx, 10, 10, W - 20, H - 20, 42);
        if (this.hovered) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        } else if (this.data.highlight) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        } else {
            ctx.fillStyle = 'rgba(12, 16, 22, 0.58)';
        }
        ctx.fill();

        ctx.lineWidth = this.hovered ? 4 : 2.5;
        ctx.strokeStyle = this.hovered
            ? 'rgba(255, 255, 255, 0.85)'
            : 'rgba(255, 255, 255, 0.30)';
        ctx.stroke();

        const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.font = `600 40px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.data.label, W / 2, H / 2 + 2);

        this.texture.needsUpdate = true;
    }
});

// 3. Fond du dock (pilule large derrière les boutons)
AFRAME.registerComponent('dock-bg', {
    schema: {
        width: { type: 'number', default: 1.24 },
        height: { type: 'number', default: 0.14 }
    },

    init: function () {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 144;
        const ctx = canvas.getContext('2d');

        drawRoundRect(ctx, 8, 8, canvas.width - 16, canvas.height - 16, 64);
        ctx.fillStyle = 'rgba(6, 8, 12, 0.45)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.stroke();

        const texture = new THREE.CanvasTexture(canvas);
        const geo = new THREE.PlaneGeometry(this.data.width, this.data.height);
        const mat = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true,
            depthWrite: false
        });

        this.el.setObject3D('mesh', new THREE.Mesh(geo, mat));
    }
});

// 4. Actions rapides des boutons du dock
document.addEventListener('DOMContentLoaded', () => {
    const sceneEl = document.querySelector('a-scene');
    const f1Root = document.getElementById('f1-root');
    const infoPanel = document.getElementById('info-panel');
    const btnInfo = document.getElementById('btn-info');
    const btnMenu = document.getElementById('btn-menu');
    const btnQuit = document.getElementById('btn-quit');

    if (btnInfo && infoPanel) {
        btnInfo.addEventListener('click', () => {
            const visible = infoPanel.getAttribute('visible') !== false;
            infoPanel.setAttribute('visible', !visible);
        });
    }

    if (btnMenu && f1Root) {
        btnMenu.addEventListener('click', () => {
            f1Root.setAttribute('position', '0 0.85 -1.0');
            f1Root.setAttribute('auto-rotate', 'active', true);
            if (infoPanel) infoPanel.setAttribute('visible', true);
        });
    }

    if (btnQuit && sceneEl) {
        btnQuit.addEventListener('click', () => {
            if (sceneEl.is('vr-mode') || sceneEl.is('ar-mode')) {
                sceneEl.exitVR();
            }
        });
    }
});