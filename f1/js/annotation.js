// js/annotation.js — Composant et chargement des annotations 3D de la F1 (style épuré : point + ligne + nom)

// Composant qui force les étiquettes à toujours faire face à la caméra
if (!AFRAME.components['face-camera']) {
    AFRAME.registerComponent('face-camera', {
        init: function () {
            this.camPos = new THREE.Vector3();
        },
        tick: function () {
            const cam = this.el.sceneEl.camera;
            if (!cam) return;
            cam.getWorldPosition(this.camPos);
            this.el.object3D.lookAt(this.camPos);
        }
    });
}

// Charge un fichier JSON d'annotations et les injecte dans un conteneur A-Frame
window.loadAnnotations = async function (jsonUrl, containerId = 'f1-assemblee') {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Nettoie d'anciennes annotations si on recharge un autre modèle plus tard
    container.querySelectorAll('.f1-annotation').forEach(el => el.remove());

    try {
        const res = await fetch(jsonUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const items = await res.json();

        items.forEach(item => {
            const lineH = item.lineHeight ?? 0.45;
            const labelY = lineH + 0.08;

            const root = document.createElement('a-entity');
            root.setAttribute('id', `ann-${item.id}`);
            root.setAttribute('class', 'f1-annotation');
            root.setAttribute('position', item.position);

            // Point cyan sur la pièce
            const dot = document.createElement('a-sphere');
            dot.setAttribute('radius', '0.025');
            dot.setAttribute('color', '#00f5ff');
            root.appendChild(dot);

            // Ligne verticale vers le nom
            const line = document.createElement('a-entity');
            line.setAttribute('line', `start: 0 0 0; end: 0 ${lineH} 0; color: #00f5ff`);
            root.appendChild(line);

            // Nom seul (sans carte ni fond) face à la caméra
            const label = document.createElement('a-text');
            label.setAttribute('value', item.label);
            label.setAttribute('color', '#ffffff');
            label.setAttribute('align', 'center');
            label.setAttribute('width', '2.0');
            label.setAttribute('position', `0 ${labelY} 0`);
            label.setAttribute('face-camera', '');
            root.appendChild(label);

            container.appendChild(root);
        });
    } catch (err) {
        console.error('Erreur chargement annotations :', err);
    }
};

// Chargement automatique des annotations F1 dès que la scène est prête
document.addEventListener('DOMContentLoaded', () => {
    window.loadAnnotations('../f1/data/annotation.json', 'f1-assemblee');
});