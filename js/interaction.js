// Composant Grip + Zoom (Manettes) & Pincement + Zoom (Hand Tracking) + A (rotation) + X (Reset View)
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
        this.rightTracking = document.getElementById('hand-right-tracking');
        this.leftTracking = document.getElementById('hand-left-tracking');

        this.initialPos = this.el.object3D.position.clone();
        this.initialQuat = this.el.object3D.quaternion.clone();
        this.initialScaleVec = this.el.object3D.scale.clone();

        this.activeHands = [];
        this.initialDist = 0;
        this.initialScale = this.el.object3D.scale.x;

        this.grabber = null;
        this.prevHandPos = new THREE.Vector3();
        this.prevHandQuat = new THREE.Quaternion();
        this.currHandPos = new THREE.Vector3();
        this.currHandQuat = new THREE.Quaternion();
        this.deltaPos = new THREE.Vector3();
        this.deltaQuat = new THREE.Quaternion();
        this.invPrevQuat = new THREE.Quaternion();

        this.thumbstickY = 0;

        this.onGrabStart = this.onGrabStart.bind(this);
        this.onGrabEnd = this.onGrabEnd.bind(this);
        this.onThumbstick = this.onThumbstick.bind(this);
        this.onAButtonDown = this.onAButtonDown.bind(this);
        this.onXButtonDown = this.onXButtonDown.bind(this);

        [this.rightHand, this.leftHand].forEach(hand => {
            if (!hand) return;
            hand.addEventListener('gripdown', this.onGrabStart);
            hand.addEventListener('gripup', this.onGrabEnd);
            hand.addEventListener('thumbstickmoved', this.onThumbstick);
        });

        [this.rightTracking, this.leftTracking].forEach(hand => {
            if (!hand) return;
            hand.addEventListener('pinchstarted', this.onGrabStart);
            hand.addEventListener('pinchended', this.onGrabEnd);
        });

        if (this.rightHand) {
            this.rightHand.addEventListener('abuttondown', this.onAButtonDown);
        }
        if (this.leftHand) {
            this.leftHand.addEventListener('xbuttondown', this.onXButtonDown);
        }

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
            hand.removeEventListener('gripdown', this.onGrabStart);
            hand.removeEventListener('gripup', this.onGrabEnd);
            hand.removeEventListener('thumbstickmoved', this.onThumbstick);
        });
        [this.rightTracking, this.leftTracking].forEach(hand => {
            if (!hand) return;
            hand.removeEventListener('pinchstarted', this.onGrabStart);
            hand.removeEventListener('pinchended', this.onGrabEnd);
        });
        if (this.rightHand) {
            this.rightHand.removeEventListener('abuttondown', this.onAButtonDown);
        }
        if (this.leftHand) {
            this.leftHand.removeEventListener('xbuttondown', this.onXButtonDown);
        }
    },

    onAButtonDown: function () {
        if (this.el.hasAttribute('auto-rotate')) {
            this.el.setAttribute('auto-rotate', `speed: ${this.data.defaultSpeed}`);
        }
    },

    onXButtonDown: function () {
        if (typeof window.resetF1View === 'function') {
            window.resetF1View();
        }
    },

    onGrabStart: function (evt) {
        const hand = evt.target;
        if (!this.activeHands.includes(hand)) {
            this.activeHands.push(hand);
        }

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

    onGrabEnd: function (evt) {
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

        if (this.thumbstickY !== 0) {
            const s = this.el.object3D.scale.x;
            const next = THREE.MathUtils.clamp(
                s + this.thumbstickY * this.data.zoomSpeed * dt,
                this.data.minScale,
                this.data.maxScale
            );
            this.el.object3D.scale.set(next, next, next);
        }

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