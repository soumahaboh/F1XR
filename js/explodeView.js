// js/explodeView.js
AFRAME.registerComponent('auto-explode', {
    schema: {
        distance: { type: 'number', default: 0.8 }, // Force de l'explosion (en mètres)
        speed: { type: 'number', default: 0.08 }    // Vitesse / fluidité de l'animation
    },

    init: function () {
        this.isExploded = false;
        this.progress = 0;        // 0 = assemblée, 1 = éclatée
        this.targetProgress = 0;
        this.parts = [];

        this.el.addEventListener('model-loaded', () => {
            this.setupParts();
        });
    },

    setupParts: function () {
        const model = this.el.getObject3D('mesh');
        if (!model) return;

        // 1. Calcule le centre global de la voiture au chargement
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const worldCenter = new THREE.Vector3();
        box.getCenter(worldCenter);

        this.parts = [];

        // 2. Parcourt toutes les pièces (meshes) du modèle
        model.traverse((node) => {
            if (node.isMesh && node.parent) {
                const originalPos = node.position.clone();

                // Centre réel de cette pièce
                const partBox = new THREE.Box3().setFromObject(node);
                const partWorldCenter = new THREE.Vector3();
                partBox.getCenter(partWorldCenter);

                // Direction vers l'extérieur (du centre de la voiture vers la pièce)
                const worldDir = partWorldCenter.sub(worldCenter);
                if (worldDir.lengthSq() === 0) {
                    worldDir.set(0, 1, 0);
                } else {
                    worldDir.normalize();
                }

                // Convertit le vecteur dans le repère LOCAL du parent de la pièce
                // -> Ainsi, même après avoir saisi/déplacé/tourné la F1 sur la table, elle éclate sur place !
                const targetWorldPos = partWorldCenter.add(worldDir.multiplyScalar(this.data.distance));
                const localTarget = node.parent.worldToLocal(targetWorldPos.clone());
                const localOffset = localTarget.sub(originalPos);

                this.parts.push({
                    mesh: node,
                    originalPos: originalPos,
                    offset: localOffset
                });
            }
        });

        console.log(`[auto-explode] Prêt ! ${this.parts.length} pièces indexées.`);
    },

    toggle: function () {
        this.isExploded = !this.isExploded;
        this.targetProgress = this.isExploded ? 1 : 0;
        return this.isExploded;
    },

    tick: function () {
        if (this.parts.length === 0) return;

        if (Math.abs(this.progress - this.targetProgress) < 0.001) return;

        this.progress += (this.targetProgress - this.progress) * this.data.speed;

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