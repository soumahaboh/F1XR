// js/explodeView.js — Version optimisée Meta Quest 3 (JSON positions + noms normalisés + barycentre centré)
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

                // Transforme "f1_2026_w17.001" et "f1_2026_w17_1" en "f12026w171"
                const normaliser = (nom) => {
                    if (!nom) return '';
                    return nom
                        .toLowerCase()
                        .replace(/[\._]0+(\d+)$/, '$1') // .001 ou _001 -> 1
                        .replace(/[^a-z0-9]/g, '');
                };

                const mapPositions = {};
                for (const key in positions) {
                    mapPositions[normaliser(key)] = positions[key];
                }

                this.pieces = [];
                const dejaAjoutes = new Set();
                const sommeDelta = new THREE.Vector3(0, 0, 0);

                mesh.traverse((child) => {
                    if (child === mesh || dejaAjoutes.has(child.uuid)) return;

                    const data = positions[child.name] || mapPositions[normaliser(child.name)];
                    if (data) {
                        const originJSON = new THREE.Vector3(...data.origin);
                        const explodedJSON = new THREE.Vector3(...data.exploded);
                        const delta = new THREE.Vector3().subVectors(explodedJSON, originJSON);

                        sommeDelta.add(delta);
                        this.pieces.push({
                            mesh: child,
                            origin: child.position.clone(),
                            delta: delta
                        });
                        dejaAjoutes.add(child.uuid);
                    }
                });

                // Recentre l'explosion pour éliminer tout glissement vers l'avant/arrière
                if (this.pieces.length > 0) {
                    const moyenneDelta = sommeDelta.divideScalar(this.pieces.length);
                    for (const p of this.pieces) {
                        p.delta.sub(moyenneDelta);
                        p.exploded = p.origin.clone().add(p.delta);
                    }
                }

                console.log(`[auto-explode] Prêt ! ${this.pieces.length} pièce(s) centrée(s).`);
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