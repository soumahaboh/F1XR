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

        model.updateMatrixWorld(true);

        // 1. Calcule le centre global réel de la voiture
        const box = new THREE.Box3().setFromObject(model);
        const modelWorldCenter = new THREE.Vector3();
        box.getCenter(modelWorldCenter);

        // Convertit ce centre dans le repère du modèle lui-même
        const modelCenter = model.worldToLocal(modelWorldCenter.clone());

        this.parts = [];

        // 2. Parcourt tous les meshes et calcule leur VRAIE direction depuis le centre
        model.traverse((node) => {
            if (node.isMesh && node.parent) {
                const originalPos = node.position.clone();

                // Centre réel de cette pièce dans le repère du modèle
                const partBox = new THREE.Box3().setFromObject(node);
                const partWorldCenter = new THREE.Vector3();
                partBox.getCenter(partWorldCenter);
                const partCenter = model.worldToLocal(partWorldCenter);

                // Direction pure vers l'extérieur (longueur = 1 pour TOUTES les pièces)
                const dir = partCenter.sub(modelCenter);
                if (dir.lengthSq() < 0.0001) {
                    dir.set(0, 1, 0);
                } else {
                    dir.normalize();
                }

                // Convertit uniquement la DIRECTION (pas la position !) dans le repère du parent
                // -> Aucune dérive quand tu déplaces la F1 sur la table,
                // -> Aucune explosion de la roue arrière droite !
                const invParentQuat = new THREE.Quaternion();
                node.parent.getWorldQuaternion(invParentQuat).invert();
                const modelWorldQuat = new THREE.Quaternion();
                model.getWorldQuaternion(modelWorldQuat);

                const localDir = dir.clone().applyQuaternion(modelWorldQuat).applyQuaternion(invParentQuat).normalize();

                this.parts.push({
                    mesh: node,
                    originalPos: originalPos,
                    dir: localDir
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