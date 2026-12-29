// Composant Grip (déplacer/tourner) + Zoom (joystick & deux mains) sur #f1-root
AFRAME.registerComponent('xr-manipulate', {
    schema: {
        minScale: { type: 'number', default: 0.05 },
        maxScale: { type: 'number', default: 0.6 },
        zoomSpeed: { type: 'number', default: 0.25 }
    },

    init: function () {
        this.rightHand = document.getElementById('hand-right');
        this.leftHand = document.getElementById('hand-left');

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

        [this.rightHand, this.leftHand].forEach(hand => {
            if (!hand) return;
            hand.addEventListener('gripdown', this.onGripDown);
            hand.addEventListener('gripup', this.onGripUp);
            hand.addEventListener('thumbstickmoved', this.onThumbstick);
        });
    },

    remove: function () {
        [this.rightHand, this.leftHand].forEach(hand => {
            if (!hand) return;
            hand.removeEventListener('gripdown', this.onGripDown);
            hand.removeEventListener('gripup', this.onGripUp);
            hand.removeEventListener('thumbstickmoved', this.onThumbstick);
        });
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
            // Mode zoom à deux mains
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
            // Repasse en mode 1 main sur celle qui reste
            this.grabber = this.activeHands[0];
            this.grabber.object3D.getWorldPosition(this.prevHandPos);
            this.grabber.object3D.getWorldQuaternion(this.prevHandQuat);
        } else {
            this.grabber = null;
        }
    },

    onThumbstick: function (evt) {
        // Axe Y : vers le haut (négatif) = zoom in, vers le bas (positif) = zoom out
        this.thumbstickY = Math.abs(evt.detail.y) > 0.15 ? -evt.detail.y : 0;
    },

    tick: function (time, deltaTime) {
        const dt = Math.min(deltaTime / 1000, 0.05);

        // 1. Zoom au joystick (même sans tenir le Grip)
        if (this.thumbstickY !== 0) {
            const s = this.el.object3D.scale.x;
            const next = THREE.MathUtils.clamp(
                s + this.thumbstickY * this.data.zoomSpeed * dt,
                this.data.minScale,
                this.data.maxScale
            );
            this.el.object3D.scale.set(next, next, next);
        }

        // 2. Zoom à deux mains (les 2 grips enfoncés)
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

            // Déplacement
            this.deltaPos.subVectors(this.currHandPos, this.prevHandPos);
            this.el.object3D.position.add(this.deltaPos);

            // Rotation
            this.invPrevQuat.copy(this.prevHandQuat).invert();
            this.deltaQuat.copy(this.currHandQuat).multiply(this.invPrevQuat);
            this.el.object3D.quaternion.premultiply(this.deltaQuat);

            this.prevHandPos.copy(this.currHandPos);
            this.prevHandQuat.copy(this.currHandQuat);
        }
    }
});