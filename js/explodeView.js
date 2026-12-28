// js/explodeView.js — Version optimisée Meta Quest 3 (Sphère de Fibonacci directe en JS, zéro JSON)
AFRAME.registerComponent('auto-explode', {
    schema: {
        speed: { type: 'number', default: 1.0 },
        radius: { type: 'number', default: 1.2 } // Rayon de la sphère d'éclatement (en mètres)
    },

    init: function () {
        this.isExploded = false;
        this.isPlaying = false;
        this.progress = 0; // 0 = assemblée, 1 = éclatée
        this.pieces = [];

        this.el.addEventListener('model-loaded', () => {
            const mesh = this.el.getObject3D('mesh');
            if (!mesh) return;

            // 1. Récupérer uniquement les vrais objets (meshes) de la voiture
            const meshes = [];
            mesh.traverse((child) => {
                if (child.isMesh) {
                    meshes.push(child);
                }
            });

            this.pieces = [];
            const total = meshes.length;
            const goldenAngle = 2.399963229728653; // Angle d'or en radians

            // 2. Calculer une direction sphérique 100 % uniforme (Sphère de Fibonacci)
            meshes.forEach((child, i) => {
                const yNorm = 1 - (i / Math.max(total - 1, 1)) * 2;
                const r = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
                const theta = i * goldenAngle;

                const dir = new THREE.Vector3(
                    Math.cos(theta) * r,
                    yNorm,
                    Math.sin(theta) * r
                ).normalize();

                const origin = child.position.clone();
                const exploded = origin.clone().add(dir.multiplyScalar(this.data.radius));

                this.pieces.push({
                    mesh: child,
                    origin: origin,
                    exploded: exploded
                });
            });

            console.log(`[auto-explode] Prêt ! ${this.pieces.length} pièce(s) en Sphère de Fibonacci.`);
        });
    },

    toggle: function () {
        if (this.pieces.length === 0) return this.isExploded;

        this.isExploded = !this.isExploded;
        this.isPlaying = true;
        return this.isExploded;
    },

    tick: function (time, delta) {
        // Zéro calcul CPU quand l'animation est à l'arrêt
        if (!this.isPlaying || this.pieces.length === 0) return;

        const step = (delta / 1000) * this.data.speed;
        const target = this.isExploded ? 1 : 0;

        if (this.isExploded) {
            this.progress = Math.min(1, this.progress + step);
        } else {
            this.progress = Math.max(0, this.progress - step);
        }

        // Interpolation fluide (ease in-out)
        const t = this.progress * this.progress * (3 - 2 * this.progress);

        for (let i = 0; i < this.pieces.length; i++) {
            const p = this.pieces[i];
            p.mesh.position.lerpVectors(p.origin, p.exploded, t);
        }

        if (this.progress === target) {
            this.isPlaying = false;
        }
    }
});

// Bouton principal : Vue éclatée / Assembler
AFRAME.registerComponent('explode-button', {
    schema: {
        target: { type: 'selector' }
    },

    init: function () {
        this.el.addEventListener('click', () => {
            if (!this.data.target) return;
            const explodeComp = this.data.target.components['auto-explode'];
            if (!explodeComp) return;

            const exploded = explodeComp.toggle();
            const textEl = this.el.querySelector('a-text');
            if (textEl) {
                textEl.setAttribute('value', exploded ? 'Assembler' : 'Vue eclatee');
            }
        });
    }
});