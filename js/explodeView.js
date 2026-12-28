// js/explodeView.js — Version optimisée Meta Quest 3 (JSON positions + correspondance de noms)
AFRAME.registerComponent('auto-explode', {
    schema: {
        speed: { type: 'number', default: 1.0 },
        jsonUrl: { type: 'string', default: './data/positions.json' }
    },

    init: function () {
        this.isExploded = false;
        this.isPlaying = false;
        this.progress = 0; // 0 = assemblée, 1 = éclatée
        this.pieces = [];

        this.el.addEventListener('model-loaded', async () => {
            const mesh = this.el.getObject3D('mesh');
            if (!mesh) return;

            try {
                const res = await fetch(this.data.jsonUrl);
                if (!res.ok) throw new Error(`HTTP ${res.status} sur ${this.data.jsonUrl}`);
                const positions = await res.json();

                this.pieces = [];
                const normaliser = (nom) => (nom || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

                // Table de correspondance insensible aux points / underscores
                const mapPositions = {};
                for (const key in positions) {
                    mapPositions[normaliser(key)] = positions[key];
                }

                const exemplesGLB = [];
                mesh.traverse((child) => {
                    if (child.isMesh) {
                        if (exemplesGLB.length < 3) exemplesGLB.push(child.name);

                        const data =
                            positions[child.name] ||
                            mapPositions[normaliser(child.name)] ||
                            (child.parent && (positions[child.parent.name] || mapPositions[normaliser(child.parent.name)]));

                        if (data) {
                            this.pieces.push({
                                mesh: child,
                                origin: new THREE.Vector3(...data.origin),
                                exploded: new THREE.Vector3(...data.exploded)
                            });
                        }
                    }
                });

                console.log(`[auto-explode] Prêt (JSON mode éco Quest) ! ${this.pieces.length} pièce(s) chargée(s).`);
                if (this.pieces.length === 0) {
                    console.log('Exemples noms GLB :', exemplesGLB);
                    console.log('Exemples clés JSON :', Object.keys(positions).slice(0, 3));
                }
            } catch (err) {
                console.error('[auto-explode] Erreur de chargement du JSON :', err);
            }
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

        // Coupure automatique dès qu'on atteint 0 ou 1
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