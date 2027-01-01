// js/annotation.js — Composant et chargement des annotations 3D de la F1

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
            const panelY = lineH + 0.17;

            const root = document.createElement('a-entity');
            root.setAttribute('id', `ann-${item.id}`);
            root.setAttribute('class', 'f1-annotation');
            root.setAttribute('position', item.position);

            // Point cyan sur la pièce
            const dot = document.createElement('a-sphere');
            dot.setAttribute('radius', '0.03');
            dot.setAttribute('color', '#00f5ff');
            root.appendChild(dot);

            // Ligne verticale vers l'étiquette
            const line = document.createElement('a-entity');
            line.setAttribute('line', `start: 0 0 0; end: 0 ${lineH} 0; color: #00f5ff`);
            root.appendChild(line);

            // Panneau de texte flottant (face caméra)
            const panel = document.createElement('a-entity');
            panel.setAttribute('position', `0 ${panelY} 0`);
            panel.setAttribute('face-camera', '');

            const bg = document.createElement('a-plane');
            bg.setAttribute('width', '1.15');
            bg.setAttribute('height', '0.32');
            bg.setAttribute('color', '#000000');
            bg.setAttribute('material', 'opacity: 0.22; transparent: true; depthWrite: false;');
            panel.appendChild(bg);

            const title = document.createElement('a-text');
            title.setAttribute('value', item.label);
            title.setAttribute('color', '#00f5ff');
            title.setAttribute('align', 'center');
            title.setAttribute('width', '1.8');
            title.setAttribute('position', '0 0.06 0.01');
            panel.appendChild(title);

            const desc = document.createElement('a-text');
            desc.setAttribute('value', item.description);
            desc.setAttribute('color', '#e0ffff');
            desc.setAttribute('align', 'center');
            desc.setAttribute('width', '1.0');
            desc.setAttribute('wrap-count', '28');
            desc.setAttribute('position', '0 -0.05 0.01');
            panel.appendChild(desc);

            root.appendChild(panel);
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