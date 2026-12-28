// js/explodeView.js
AFRAME.registerComponent('auto-explode', {
    schema: {
        speed: { type: 'number', default: 1.0 } // Vitesse de lecture de l'animation
    },

    init: function () {
        this.isExploded = false;
        this.mixer = null;
        this.actions = [];

        this.el.addEventListener('model-loaded', (e) => {
            const mesh = this.el.getObject3D('mesh');
            const animations = e.detail.model.animations;

            if (!mesh || !animations || animations.length === 0) {
                console.warn('[auto-explode] Aucune animation trouvée dans le .glb !');
                return;
            }

            this.mixer = new THREE.AnimationMixer(mesh);
            this.actions = animations.map((clip) => {
                const action = this.mixer.clipAction(clip);
                action.setLoop(THREE.LoopOnce);
                action.clampWhenFinished = true; // Reste figé à la fin (frame 40)
                return action;
            });

            console.log(`[auto-explode] Prêt ! ${this.actions.length} piste(s) d'animation Blender chargée(s).`);
        });
    },

    toggle: function () {
        if (!this.mixer || this.actions.length === 0) return this.isExploded;

        this.isExploded = !this.isExploded;

        this.actions.forEach((action) => {
            action.paused = false;
            action.timeScale = this.isExploded ? this.data.speed : -this.data.speed;
            action.play();
        });

        return this.isExploded;
    },

    tick: function (time, delta) {
        if (this.mixer) {
            this.mixer.update(delta / 1000);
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