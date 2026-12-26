// js/explodeView.js
AFRAME.registerComponent('auto-explode', {
    schema: {
        distance: { type: 'number', default: 0.15 }, // Distance d'éclatement (en unités locales du modèle)
        speed: { type: 'number', default: 0.08 }     // Fluidité
    },

    init: function () {
        this.isExploded = false;
        this.progress = 0;
        this.targetProgress = 0;
        this.parts = [];

        this.el.addEventListener('model-loaded', () => {
            this.setupParts();
        });
    },

    setupParts: function () {
        const model = this.el.getObject3D('mesh');
        if (!model) return;

        this.parts = [];

        // 1. Parcourt toutes les pièces (meshes) et mémorise leur position LOCALE exacte
        // On calcule aussi le centre moyen directement à partir des positions locales
        const center = new THREE.Vector3();
        let count = 0;

        model.traverse((node) => {
            if (node.isMesh) {
                center.add(node.position);
                count++;
            }
        });

        if (count > 0) {
            center.divideScalar(count);
        }

        // 2. Calcule une direction locale simple vers l'extérieur pour chaque pièce
        model.traverse((node) => {
            if (node.isMesh) {
                const originalPos = node.position.clone();
                const dir = originalPos.clone().sub(center);

                // Si la pièce est pile au centre (ou a une position 0,0,0), on utilise le centre de sa géométrie
                if (dir.lengthSq() < 0.0001 && node.geometry) {
                    node.geometry.computeBoundingBox();
                    const geoCenter = new THREE.Vector3();
                    node.geometry.boundingBox.getCenter(geoCenter);
                    dir.copy(geoCenter).sub(center);
                }

                if (dir.lengthSq() < 0.0001) {
                    dir.set(0, 1, 0);
                } else {
                    dir.normalize();
                }

                this.parts.push({
                    mesh: node,
                    originalPos: originalPos,
                    offset: dir.multiplyScalar(this.data.distance)
                });
            }
        });

        console.log(`[auto-explode] Prêt ! ${this.parts.length} pièces indexées (mode local pur).`);
    },

    toggle: function () {
        this.isExploded = !this.isExploded;
        this.targetProgress = this.isExploded ? 1 : 0;
        return this.isExploded;
    },

    tick: function () {
        if (this.parts.length === 0) return;

        if (Math.abs(this.progress - this.targetProgress) < 0.001) {
            // Verrouille proprement la position finale exacte (évite toute micro-dérive)
            this.progress = this.targetProgress;
        } else {
            this.progress += (this.targetProgress - this.progress) * this.data.speed;
        }

        for (let i = 0; i < this.parts.length; i++) {
            const p = this.parts[i];
            p.mesh.position.set(
                p.originalPos.x + p.offset.x * this.progress,
                p.originalPos.y + p.offset.y * this.progress,
                p.originalPos.z + p.offset.z * this.progress
            );
        }
    }
});

// Composant pour le bouton flottant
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