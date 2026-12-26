// js/explodeView.js
AFRAME.registerComponent('auto-explode', {
    schema: {
        distance: { type: 'number', default: 0.5 }, // Multiplicateur d'éclatement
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

        // 1. Calcule la boîte englobante et le centre de toute la voiture
        const box = new THREE.Box3().setFromObject(model);
        const worldCenter = new THREE.Vector3();
        box.getCenter(worldCenter);

        // 2. Récupère UNIQUEMENT les meshes individuels, et calcule leur position finale
        // en coordonnées MONDIALES converties proprement au moment de l'initialisation
        this.parts = [];
        const meshes = [];
        model.traverse((node) => {
            if (node.isMesh && node.parent) {
                meshes.push(node);
            }
        });

        meshes.forEach((node, index) => {
            const originalPos = node.position.clone();

            // Calcule le centre réel du mesh
            const partBox = new THREE.Box3().setFromObject(node);
            const partWorldCenter = new THREE.Vector3();
            partBox.getCenter(partWorldCenter);

            // Direction pure vers l'extérieur (du centre de la voiture vers cette pièce)
            const worldDir = partWorldCenter.clone().sub(worldCenter);
            if (worldDir.lengthSq() < 0.0001) {
                worldDir.set(0, 1, 0);
            } else {
                worldDir.normalize();
            }

            // Petite dispersion unique par pièce pour éviter que 2 pièces au même centre restent collées
            const jitter = new THREE.Vector3(
                Math.sin(index * 12.9898) * 0.08,
                Math.abs(Math.cos(index * 78.233)) * 0.08,
                Math.sin(index * 37.719) * 0.08
            );
            worldDir.add(jitter).normalize();

            // ASTUCE CLEF : on convertit un vecteur de longueur 1 dans le repère du parent
            // en mesurant l'écart entre le point (0,0,0) et le point (worldDir) dans ce parent.
            // -> Ça annule AUTOMATIQUEMENT les échelles bizarres (comme la roue arrière droite) !
            const invParentMatrix = new THREE.Matrix4().copy(node.parent.matrixWorld).invert();
            const localDir = worldDir.clone().transformDirection(invParentMatrix).normalize();

            // Récupère l'échelle réelle du parent pour ne jamais amplifier le déplacement
            const parentScale = new THREE.Vector3();
            node.parent.getWorldScale(parentScale);
            const avgScale = (Math.abs(parentScale.x) + Math.abs(parentScale.y) + Math.abs(parentScale.z)) / 3 || 1;

            this.parts.push({
                mesh: node,
                originalPos: originalPos,
                dir: localDir.divideScalar(avgScale)
            });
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