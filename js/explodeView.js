// js/explodeView.js — Version optimisée Meta Quest 3
AFRAME.registerComponent('auto-explode', {
    schema: {
        speed: { type: 'number', default: 1.0 }
    },

    init: function () {
        this.isExploded = false;
        this.isPlaying = false;
        this.mixer = null;
        this.actions = [];
        this.duration = 0;

        this.el.addEventListener('model-loaded', (e) => {
            const mesh = this.el.getObject3D('mesh');
            const animations = e.detail.model.animations;

            if (!mesh || !animations || animations.length === 0) return;

            this.mixer = new THREE.AnimationMixer(mesh);
            this.actions = animations.map((clip) => {
                this.duration = Math.max(this.duration, clip.duration);
                const action = this.mixer.clipAction(clip);
                action.setLoop(THREE.LoopOnce);
                action.clampWhenFinished = true;
                return action;
            });

            // Dès que l'animation finit, on coupe le mixer pour libérer le CPU du Quest
            this.mixer.addEventListener('finished', () => {
                this.isPlaying = false;
            });

            console.log(`[auto-explode] Prêt (mode éco Quest) ! ${this.actions.length} piste(s).`);
        });
    },

    toggle: function () {
        if (!this.mixer || this.actions.length === 0) return this.isExploded;

        this.isExploded = !this.isExploded;
        this.isPlaying = true;

        this.actions.forEach((action) => {
            action.paused = false;
            action.timeScale = this.isExploded ? this.data.speed : -this.data.speed;
            action.play();
        });

        return this.isExploded;
    },

    tick: function (time, delta) {
        // Ne calcule RIEN tant que l'utilisateur n'a pas cliqué sur Explode View
        if (this.mixer && this.isPlaying) {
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