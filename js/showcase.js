// js/showcase.js
AFRAME.registerComponent('auto-rotate', {
    schema: {
        speed: { type: 'number', default: 12 }, // degrés par seconde
        active: { type: 'boolean', default: true }
    },

    tick: function (time, delta) {
        if (!this.data.active) return;
        const rot = this.el.getAttribute('rotation');
        rot.y += (this.data.speed * delta) / 1000;
        this.el.setAttribute('rotation', rot);
    }
});