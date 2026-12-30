// Composant Grip + Zoom (Manettes) & Pincement + Zoom + Rotation (Hand Tracking) + A (rotation) + X (Reset View)
AFRAME.registerComponent('xr-manipulate', {
    schema: {
        minScale: { type: 'number', default: 0.05 },
        maxScale: { type: 'number', default: 0.6 },
        zoomSpeed: { type: 'number', default: 0.25 },
        defaultSpeed: { type: 'number', default: 12 },
        handRotateSpeed: { type: 'number', default: 2.2 }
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
        this.pinchPositions = new Map();
        this.initialDist = 0;
        this.initialScale = this.el.object3D.scale.x;
        this.prevPinchAngleY = null;

        this.grabber = null;
        this.isPinchGrab = false;
        this.prevHandPos = new THREE.Vector3();
        this.prevHandQuat = new THREE.Quaternion();
        this.currHandPos = new THREE.Vector3();
        this.currHandQuat = new THREE.Quaternion();
        this.deltaPos = new THREE.Vector3();
        this.deltaQuat = new THREE.Quaternion();
        this.invPrevQuat = new THREE.Quaternion();

        this.thumbstickY = 0;

        this.onControllerGrabStart = this.onControllerGrabStart.bind(this);
        this.onControllerGrabEnd = this.onControllerGrabEnd.bind(this);
        this.onPinchStart = this.onPinchStart.bind(this);
        this.onPinchMove = this.onPinchMove.bind(this);
        this.onPinchEnd = this.onPinchEnd.bind(this);
        this.onThumbstick = this.onThumbstick.bind(this);
        this.onAButtonDown = this.onAButtonDown.bind(this);
        this.onXButtonDown = this.onXButtonDown.bind(this);

        // 1. Manettes
        [this.rightHand, this.leftHand].forEach(hand => {
            if (!hand) return;
            hand.addEventListener('gripdown', this.onControllerGrabStart);
            hand.addEventListener('gripup', this.onControllerGrabEnd);
            hand.addEventListener('thumbstickmoved', this.onThumbstick);
        });

        // 2. Hand Tracking
        [this.rightTracking, this.leftTracking].forEach(hand => {
            if (!hand) return;
            hand.addEventListener('pinchstarted', this.onPinchStart);
            hand.addEventListener('pinchmoved', this.onPinchMove);
            hand.addEventListener('pinchended', this.onPinchEnd);
        });

        if (this.rightHand) {
            this.rightHand.addEventListener('abuttondown', this.onAButtonDown);
        }
        if (this.leftHand) {
            this.leftHand.addEventListener('xbuttondown', this.onXButtonDown);
        }

        window.resetF1View = () => {
            this.activeHands = [];
            this.pinchPositions.clear();
            this.grabber = null;
            this.prevPinchAngleY = null;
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
            hand.removeEventListener('gripdown', this.onControllerGrabStart);
            hand.removeEventListener('gripup', this.onControllerGrabEnd);
            hand.removeEventListener('thumbstickmoved', this.onThumbstick);
        });
        [this.rightTracking, this.leftTracking].forEach(hand => {
            if (!hand) return;
            hand.removeEventListener('pinchstarted', this.onPinchStart);
            hand.removeEventListener('pinchmoved', this.onPinchMove);
            hand.removeEventListener('pinchended', this.onPinchEnd);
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

    // --- MANETTES ---
    onControllerGrabStart: function (evt) {
        const hand = evt.target;
        this.isPinchGrab = false;
        if (!this.activeHands.includes(hand)) this.activeHands.push(hand);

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

    onControllerGrabEnd: function (evt) {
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

    // --- HAND TRACKING (MAINS NUES) ---
    onPinchStart: function (evt) {
        const hand = evt.target;
        const pos = evt.detail && evt.detail.position
            ? new THREE.Vector3(evt.detail.position.x, evt.detail.position.y, evt.detail.position.z)
            : null;
        if (!pos) return;

        this.isPinchGrab = true;
        this.pinchPositions.set(hand, pos);

        if (this.el.hasAttribute('auto-rotate')) {
            this.el.setAttribute('auto-rotate', 'speed: 0');
        }

        if (this.pinchPositions.size === 1) {
            this.grabber = hand;
            this.prevHandPos.copy(pos);
            this.prevPinchAngleY = null;
        } else if (this.pinchPositions.size === 2) {
            const pts = Array.from(this.pinchPositions.values());
            this.initialDist = Math.max(0.01, pts[0].distanceTo(pts[1]));
            this.initialScale = this.el.object3D.scale.x;
            // Angle initial entre les deux mains (pour la rotation façon volant)
            this.prevPinchAngleY = Math.atan2(pts[1].z - pts[0].z, pts[1].x - pts[0].x);
        }
    },

    onPinchMove: function (evt) {
        const hand = evt.target;
        if (!this.pinchPositions.has(hand)) return;
        const pos = evt.detail && evt.detail.position
            ? new THREE.Vector3(evt.detail.position.x, evt.detail.position.y, evt.detail.position.z)
            : null;
        if (!pos) return;

        this.pinchPositions.set(hand, pos);
    },

    onPinchEnd: function (evt) {
        const hand = evt.target;
        this.pinchPositions.delete(hand);
        this.prevPinchAngleY = null;

        if (this.pinchPositions.size === 1) {
            const [remainingHand, remainingPos] = this.pinchPositions.entries().next().value;
            this.grabber = remainingHand;
            this.prevHandPos.copy(remainingPos);
        } else if (this.pinchPositions.size === 0) {
            this.grabber = null;
            this.isPinchGrab = false;
        }
    },

    onThumbstick: function (evt) {
        this.thumbstickY = Math.abs(evt.detail.y) > 0.15 ? -evt.detail.y : 0;
    },

    tick: function (time, deltaTime) {
        const dt = Math.min(deltaTime / 1000, 0.05);

        // 1. Zoom au joystick (manettes)
        if (this.thumbstickY !== 0) {
            const s = this.el.object3D.scale.x;
            const next = THREE.MathUtils.clamp(
                s + this.thumbstickY * this.data.zoomSpeed * dt,
                this.data.minScale,
                this.data.maxScale
            );
            this.el.object3D.scale.set(next, next, next);
        }

        // 2. Hand Tracking actif (pincement 1 ou 2 mains)
        if (this.isPinchGrab && this.pinchPositions.size > 0) {
            if (this.pinchPositions.size === 2) {
                const pts = Array.from(this.pinchPositions.values());
                // Zoom
                const dist = pts[0].distanceTo(pts[1]);
                const ratio = dist / this.initialDist;
                const next = THREE.MathUtils.clamp(
                    this.initialScale * ratio,
                    this.data.minScale,
                    this.data.maxScale
                );
                this.el.object3D.scale.set(next, next, next);

                // Rotation sur l'axe Y façon plateau/volant
                const currAngleY = Math.atan2(pts[1].z - pts[0].z, pts[1].x - pts[0].x);
                if (this.prevPinchAngleY !== null) {
                    let deltaAngle = currAngleY - this.prevPinchAngleY;
                    if (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
                    if (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;
                    this.el.object3D.rotation.y -= deltaAngle;
                }
                this.prevPinchAngleY = currAngleY;
            } else if (this.pinchPositions.size === 1 && this.grabber) {
                const curr = this.pinchPositions.get(this.grabber);
                if (curr) {
                    this.deltaPos.subVectors(curr, this.prevHandPos);
                    this.el.object3D.position.add(this.deltaPos);
                    // Légère rotation horizontale en même temps si on glisse la main
                    this.el.object3D.rotation.y += this.deltaPos.x * this.data.handRotateSpeed;
                    this.prevHandPos.copy(curr);
                }
            }
            return;
        }

        // 3. Manettes (2 grips = zoom, 1 grip = déplacement + rotation)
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