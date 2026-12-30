// Composant Grip (déplacer/tourner) + Zoom (joystick & deux mains) + Touche A (rotation) + Touche X (Reset View)
AFRAME.registerComponent('xr-manipulate', {
    schema: {
        minScale: { type: 'number', default: 0.05 },
        maxScale: { type: 'number', default: 0.6 },
        zoomSpeed: { type: 'number', default: 0.25 },
        defaultSpeed: { type: 'number', default: 12 }
    },

    init: function () {
        this.rightHand = document.getElementById('hand-right');
        this.leftHand = document.getElementById('hand-left');

        // Sauvegarde de l'état de départ pour le Reset View
        this.initialPos = this.el.object3D.position.clone();
        this.initialQuat = this.el.object3D.quaternion.clone();
        this.initialScaleVec = this.el.object3D.scale.clone();

        this.activeHands = [];
        this.initialDist = 0;
        this.initialScale = this.el.object3D.scale.x;

        // Pour la manipulation à 1 main (delta position + rotation)
        this.grabber = null;
        this.prevHandPos = new THREE.Vector3();
        this.prevHandQuat = new THREE.Quaternion();
        this.currHandPos = new THREE.Vector3();
        this.currHandQuat = new THREE.Quaternion();
        this.deltaPos = new THREE.Vector3();
        this.deltaQuat = new THREE.Quaternion();
        this.invPrevQuat = new THREE.Quaternion();

        // Joystick zoom
        this.thumbstickY = 0;

        this.onGripDown = this.onGripDown.bind(this);
        this.onGripUp = this.onGripUp.bind(this);
        this.onThumbstick = this.onThumbstick.bind(this);
        this.onAButtonDown = this.onAButtonDown.bind(this);
        this.onXButtonDown = this.onXButtonDown.bind(this);

        [this.rightHand, this.leftHand].forEach(hand => {
            if (!hand) return;
            hand.addEventListener('gripdown', this.onGripDown);
            hand.addEventListener('gripup', this.onGripUp);
            hand.addEventListener('thumbstickmoved', this.onThumbstick);
        });

        if (this.rightHand) {
            this.rightHand.addEventListener('abuttondown', this.onAButtonDown);
        }

        if (this.leftHand) {
            this.leftHand.addEventListener('xbuttondown', this.onXButtonDown);
        }

        // Fonction globale appelable depuis le bouton UI "Reset View" ou la touche X
        window.resetF1View = () => {
            this.activeHands = [];
            this.grabber = null;
            this.el.object3D.position.copy(this.initialPos);
            this.el.object3D.quaternion.copy(this.initialQuat);
            this.el.object3D.scale.copy(this.initialScaleVec);
            if (this.el.hasAttribute('auto-rotate')) {
                this.el.setAttribute('auto-rotate', `speed: ${this.data.defaultSpeed}`);
            }
        };
    },

    remove: function () {
        [this.rightHand, this.leftHand].forEach(hand => {
            if (!hand) return;
            hand.removeEventListener('gripdown', this.onGripDown);
            hand.removeEventListener('gripup', this.onGripUp);
            hand.removeEventListener('thumbstickmoved', this.onThumbstick);
        });
        if (this.rightHand) {
            this.rightHand.removeEventListener('abuttondown', this.onAButtonDown);
        }
        if (this.leftHand) {
            this.leftHand.removeEventListener('xbuttondown', this.onXButtonDown);
        }
    },

    onAButtonDown: function () {
        // Simple appui sur A (droite) : relance la rotation douce
        if (this.el.hasAttribute('auto-rotate')) {
            this.el.setAttribute('auto-rotate', `speed: ${this.data.defaultSpeed}`);
        }
    },

    onXButtonDown: function () {
        // Simple appui sur X (gauche) : Reset View
        if (typeof window.resetF1View === 'function') {
            window.resetF1View();
        }
    },

    onGripDown: function (evt) {
        const hand = evt.target;
        if (!this.activeHands.includes(hand)) {
            this.activeHands.push(hand);
        }

        // Coupe l'auto-rotation dès qu'on attrape l'objet
        if (this.el.hasAttribute('auto-rotate')) {
            this.el.setAttribute('auto-rotate', 'speed: 0');
        }

        if (this.activeHands.length === 1) {
            this.grabber = hand;
            this.grabber.object3D.getWorldPosition(this.prevHandPos);
            this.grabber.object3D.getWorldQuaternion(this.prevHandQuat);
        } else if (this.activeHands.length === 2) {
            const p1 = new THREE.Vector3();
            const p2 = new THREE.Vector3();
            this.activeHands[0].object3D.getWorldPosition(p1);
            this.activeHands[1].object3D.getWorldPosition(p2);
            this.initialDist = Math.max(0.01, p1.distanceTo(p2));
            this.initialScale = this.el.object3D.scale.x;
        }
    },

    onGripUp: function (evt) {
        const hand = evt.target;
        this.activeHands = this.activeHands.filter(h => h !== hand);

        if (this.activeHands.length === 1) {
            this.grabber = this.activeHands[0];
            this.grabber.object3D.getWorldPosition(this.prevHandPos);
            this.grabber.object3D.getWorldQuaternion(this.prevHandQuat);
        } else {
            this.grabber = null;
        }
    },

    onThumbstick: function (evt) {
        this.thumbstickY = Math.abs(evt.detail.y) > 0.15 ? -evt.detail.y : 0;
    },

    tick: function (time, deltaTime) {
        const dt = Math.min(deltaTime / 1000, 0.05);

        // 1. Zoom au joystick
        if (this.thumbstickY !== 0) {
            const s = this.el.object3D.scale.x;
            const next = THREE.MathUtils.clamp(
                s + this.thumbstickY * this.data.zoomSpeed * dt,
                this.data.minScale,
                this.data.maxScale
            );
            this.el.object3D.scale.set(next, next, next);
        }

        // 2. Zoom à deux mains
        if (this.activeHands.length === 2) {
            const p1 = new THREE.Vector3();
            const p2 = new THREE.Vector3();
            this.activeHands[0].object3D.getWorldPosition(p1);
            this.activeHands[1].object3D.getWorldPosition(p2);
            const dist = p1.distanceTo(p2);
            const ratio = dist / this.initialDist;
            const next = THREE.MathUtils.clamp(
                this.initialScale * ratio,
                this.data.minScale,
                this.data.maxScale
            );
            this.el.object3D.scale.set(next, next, next);
            return;
        }

        // 3. Déplacement + Rotation à une main
        if (this.grabber) {
            this.grabber.object3D.getWorldPosition(this.currHandPos);
            this.grabber.object3D.getWorldQuaternion(this.currHandQuat);

            this.deltaPos.subVectors(this.currHandPos, this.prevHandPos);
            this.el.object3D.position.add(this.deltaPos);

            this.invPrevQuat.copy(this.prevHandQuat).invert();
            this.deltaQuat.copy(this.currHandQuat).multiply(this.invPrevQuat);
            this.el.object3D.quaternion.premultiply(this.deltaQuat);

            this.prevHandPos.copy(this.currHandPos);
            this.prevHandQuat.copy(this.currHandQuat);
        }
    }
});