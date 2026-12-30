// js/explodeView.js — Algorithme radial par boîte englobante (chaque mesh individuel)
AFRAME.registerComponent('auto-explode', {
    schema: {
        speed: { type: 'number', default: 1.0 },
        factor: { type: 'number', default: 2.2 } // Distance d'éclatement augmentée (ajuste selon ton goût : 1.5, 2.2, 3.0...)
    },

    init: function () {
        this.isExploded = false;
        this.isPlaying = false;
        this.progress = 0; // 0 = assemblée, 1 = éclatée
        this.pieces = [];

        this.el.addEventListener('model-loaded', () => {
            const mesh = this.el.getObject3D('mesh');
            if (!mesh) return;

            mesh.updateMatrixWorld(true);

            // 1. Boîte virtuelle globale autour de la F1
            const boxF1 = new THREE.Box3().setFromObject(mesh);
            const centreF1 = new THREE.Vector3();
            boxF1.getCenter(centreF1);

            // 2. Récupérer TOUS les meshes individuels (même imbriqués dans des groupes)
            const meshes = [];
            mesh.traverse((child) => {
                if (child.isMesh) {
                    meshes.push(child);
                }
            });

            this.pieces = [];

            meshes.forEach((child) => {
                // Vrai centre géométrique de cette pièce précise
                const boxPiece = new THREE.Box3().setFromObject(child);
                if (boxPiece.isEmpty()) return;

                const centrePiece = new THREE.Vector3();
                boxPiece.getCenter(centrePiece);

                // Vecteur radial : Centre de la F1 -> Centre de la pièce
                const vecteurWorld = new THREE.Vector3().subVectors(centrePiece, centreF1);
                if (vecteurWorld.lengthSq() < 0.00001) return;

                // Déplacement cible amplifié par le coefficient d'écartement
                const deplacementWorld = vecteurWorld.multiplyScalar(this.data.factor);

                // Conversion dans le repère local du parent de la pièce
                const parent = child.parent;
                const posActuelleWorld = new THREE.Vector3();
                child.getWorldPosition(posActuelleWorld);

                const posCibleWorld = posActuelleWorld.clone().add(deplacementWorld);
                const posCibleLocal = parent.worldToLocal(posCibleWorld.clone());

                this.pieces.push({
                    mesh: child,
                    origin: child.position.clone(),
                    exploded: posCibleLocal
                });
            });

            console.log(`[auto-explode] Prêt ! ${this.pieces.length} pièce(s) individuelle(s) calibrée(s).`);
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

        this.progress = this.isExploded
            ? Math.min(1, this.progress + step)
            : Math.max(0, this.progress - step);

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