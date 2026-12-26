// js/uiPanel.js — Panneau style Cosmic XR (fond transparent, bords arrondis, texte blanc)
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

    roundRect: function (ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    },

    drawPanel: function (ctx, W, H) {
        ctx.clearRect(0, 0, W, H);

        // 1. Cadre transparent avec voile sombre subtil et bords arrondis
        this.roundRect(ctx, 20, 20, W - 40, H - 40, 44);
        ctx.fillStyle = 'rgba(6, 8, 12, 0.38)';
        ctx.fill();

        // 2. Fine bordure blanche translucide
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.stroke();

        const font = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

        // 3. Titre principal (style Cosmic XR)
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold 64px ${font}`;
        ctx.fillText('Formule 1', 72, 124);

        // 4. Courte description en blanc doux
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = `30px ${font}`;
        ctx.fillText('Lorem ipsum dolor sit amet, consectetur', 72, 188);
        ctx.fillText('adipiscing elit, sed do eiusmod tempor', 72, 232);
        ctx.fillText('incididunt ut labore et dolore magna aliqua.', 72, 276);

        // Fine ligne de séparation
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(72, 330);
        ctx.lineTo(W - 72, 330);
        ctx.stroke();

        // 5. Chiffres clés sans sous-cartes lourdes (façon Cosmic XR)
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

        // Fine ligne de séparation
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(72, 725);
        ctx.lineTo(W - 72, 725);
        ctx.stroke();

        // 6. Technologie moteur
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 22px ${font}`;
        ctx.fillText('TECHNOLOGIE MOTEUR', 72, 790);

        ctx.fillStyle = '#ffffff';
        ctx.font = `32px ${font}`;
        ctx.fillText('V6 Turbo Hybride — 1.6L (1000+ ch)', 72, 842);

        // 7. Conditions de test
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.font = `600 22px ${font}`;
        ctx.fillText('CONDITIONS DE TEST', 72, 932);

        ctx.fillStyle = '#ffffff';
        ctx.font = `32px ${font}`;
        ctx.fillText('Circuit sec — 22 C — Asphalte standard', 72, 984);
    }
});

// Bouton de calibrage pour assombrir le passthrough en direct
AFRAME.registerComponent('dim-cycle', {
    schema: {
        target: { type: 'selector' }
    },

    init: function () {
        // Plafonné à 1.0 (100% = noir opaque, maximum possible en WebGL)
        this.levels = [0.0, 0.50, 0.70, 0.85, 0.90, 0.95, 1.0];
        this.index = 3; // démarre sur 0.85 (85%)

        this.applyLevel();

        this.el.addEventListener('click', () => {
            this.index = (this.index + 1) % this.levels.length;
            this.applyLevel();
        });
    },

    applyLevel: function () {
        const opacity = this.levels[this.index];
        if (this.data.target) {
            this.data.target.setAttribute('material', 'opacity', opacity);
            this.data.target.setAttribute('visible', opacity > 0);
        }
        const textEl = this.el.querySelector('a-text');
        if (textEl) {
            textEl.setAttribute('value', `Fond sombre : ${Math.round(opacity * 100)}%`);
        }
    }
});