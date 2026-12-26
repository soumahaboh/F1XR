// js/explodeView.js
AFRAME.registerComponent('auto-explode', {
    schema: {
        distance: { type: 'number', default: 0.5 }, // Distance de départ
        speed: { type: 'number', default: 0.1 }     // Fluidité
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

        // 1. Centre moyen en coordonnées locales
        const center = new THREE.Vector3();
        let count = 0;

        model.traverse((node) => {
            if (node.isMesh) {
                center.add(node.position);
                count++;
            }
        });

        if (count > 0) center.divideScalar(count);

        // 2. Sauvegarde de la position d'origine et de la direction normalisée (unitaire)
        model.traverse((node) => {
            if (node.isMesh && node.parent) {
                const originalPos = node.position.clone();
                const dir = originalPos.clone().sub(center);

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

                // Compense l'échelle du parent (corrige la roue arrière droite)
                const parentScale = new THREE.Vector3();
                node.parent.getWorldScale(parentScale);
                const rootScale = new THREE.Vector3();
                model.getWorldScale(rootScale);

                let scaleFactor = 1;
                if (parentScale.x > 0 && rootScale.x > 0) {
                    scaleFactor = rootScale.x / parentScale.x;
                }

                this.parts.push({
                    mesh: node,
                    originalPos: originalPos,
                    dir: dir.multiplyScalar(scaleFactor)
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

    adjustDistance: function (delta) {
        // Arrondit à 1 décimale pour éviter les bugs 0.30000000004 en JavaScript
        const next = Math.max(0.1, Math.round((this.data.distance + delta) * 10) / 10);
        this.el.setAttribute('auto-explode', 'distance', next);
        return next;
    },

    tick: function () {
        if (this.parts.length === 0) return;

        if (Math.abs(this.progress - this.targetProgress) < 0.001) {
            this.progress = this.targetProgress;
        } else {
            this.progress += (this.targetProgress - this.progress) * this.data.speed;
        }

        const factor = this.data.distance * this.progress;

        for (let i = 0; i < this.parts.length; i++) {
            const p = this.parts[i];
            p.mesh.position.set(
                p.originalPos.x + p.dir.x * factor,
                p.originalPos.y + p.dir.y * factor,
                p.originalPos.z + p.dir.z * factor
            );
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
                const dist = explodeComp.data.distance.toFixed(1);
                textEl.setAttribute('value', exploded ? `Assembler (${dist})` : `Vue eclatee (${dist})`);
            }
        });
    }
});

// Boutons - et + pour ajuster de 0.1 en temps réel
AFRAME.registerComponent('explode-step', {
    schema: {
        target: { type: 'selector' },
        delta: { type: 'number', default: 0.1 },
        label: { type: 'selector' }
    },

    init: function () {
        this.el.addEventListener('click', () => {
            if (!this.data.target) return;
            const explodeComp = this.data.target.components['auto-explode'];
            if (!explodeComp) return;

            const newDist = explodeComp.adjustDistance(this.data.delta);

            // Met à jour le texte du bouton principal pour que tu voies le chiffre exact
            if (this.data.label) {
                const textEl = this.data.label.querySelector('a-text');
                if (textEl) {
                    const state = explodeComp.isExploded ? 'Assembler' : 'Vue eclatee';
                    textEl.setAttribute('value', `${state} (${newDist.toFixed(1)})`);
                }
            }
        });
    }
});