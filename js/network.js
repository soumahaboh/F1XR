// js/network.js — Constellation spatiale 3D pour les Q&A (méthode vanille A-Frame / Three.js)

const CATEGORY_COLORS = {
    histoire: '#facc15',   // Jaune
    moteur: '#38bdf8',     // Cyan
    aero: '#f43f5e',       // Rouge / Rose
    default: '#a855f7'     // Violet
};

function createBackgroundConstellation(parent) {
    // 1 seul draw call pour les points de fond (ultra léger sur Meta Quest 3)
    const count = 80;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 3.4;     // Largeur X
        positions[i * 3 + 1] = (Math.random() - 0.5) * 1.8; // Hauteur Y
        positions[i * 3 + 2] = (Math.random() - 0.5) * 0.5; // Profondeur Z
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.015,
        transparent: true,
        opacity: 0.35
    });

    parent.object3D.add(new THREE.Points(geo, mat));
}

function drawLineBetween(parent, p1, p2, colorHex, opacity = 0.4) {
    const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(p1.x, p1.y, p1.z),
        new THREE.Vector3(p2.x, p2.y, p2.z)
    ]);
    const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity
    });
    const line = new THREE.Line(geo, mat);
    parent.object3D.add(line);
    return line;
}

export async function initNetwork({ sceneEl, jsonPath = 'data/f1.json', onSelectNode }) {
    if (!sceneEl) return;

    // 1. Conteneur du réseau flottant DERRIÈRE la F1
    const networkRoot = document.createElement('a-entity');
    networkRoot.setAttribute('id', 'qa-network');
    networkRoot.setAttribute('position', '0 1.25 -1.85');
    sceneEl.appendChild(networkRoot);

    createBackgroundConstellation(networkRoot);

    // 2. Chargement du JSON
    let data;
    try {
        const res = await fetch(jsonPath);
        data = await res.json();
    } catch (err) {
        console.error('Erreur chargement JSON network:', err);
        return;
    }

    const items = data.qa || [];
    const lines = [];

    // 3. Création des paires de points (Question <-> Réponse)
    items.forEach((item, i) => {
        const color = CATEGORY_COLORS[item.cat] || CATEGORY_COLORS.default;

        // Position en arc de cercle derrière la F1
        const angle = ((i / Math.max(1, items.length - 1)) - 0.5) * Math.PI * 0.75;
        const radius = 1.15;

        const qPos = {
            x: Math.sin(angle) * radius,
            y: Math.cos(i * 1.7) * 0.35,
            z: (Math.cos(angle) - 1) * 0.25
        };

        const rPos = {
            x: qPos.x + (Math.random() - 0.5) * 0.28,
            y: qPos.y + (Math.random() > 0.5 ? 0.28 : -0.28),
            z: qPos.z - 0.12
        };

        // Ligne qui relie la Question à sa Réponse
        const line = drawLineBetween(networkRoot, qPos, rPos, color, 0.35);
        lines.push(line);

        // Point QUESTION (sphère colorée, plus grosse)
        const qNode = document.createElement('a-sphere');
        qNode.setAttribute('position', `${qPos.x} ${qPos.y} ${qPos.z}`);
        qNode.setAttribute('radius', '0.048');
        qNode.setAttribute('color', color);
        qNode.setAttribute('material', `emissive: ${color}; emissiveIntensity: 0.45;`);
        qNode.classList.add('cliquable');
        networkRoot.appendChild(qNode);

        // Point RÉPONSE (sphère blanche, plus petite)
        const rNode = document.createElement('a-sphere');
        rNode.setAttribute('position', `${rPos.x} ${rPos.y} ${rPos.z}`);
        rNode.setAttribute('radius', '0.032');
        rNode.setAttribute('color', '#ffffff');
        rNode.setAttribute('material', 'emissive: #ffffff; emissiveIntensity: 0.3; opacity: 0.85; transparent: true;');
        rNode.classList.add('cliquable');
        networkRoot.appendChild(rNode);

        // Clic sur une QUESTION
        qNode.addEventListener('click', () => {
            // On met en valeur la ligne de cette paire
            lines.forEach((l) => (l.material.opacity = 0.2));
            line.material.opacity = 1.0;

            if (onSelectNode) {
                onSelectNode({ type: 'question', text: item.q, index: i, color });
            }
        });

        // Clic sur une RÉPONSE
        rNode.addEventListener('click', () => {
            lines.forEach((l) => (l.material.opacity = 0.2));
            line.material.opacity = 1.0;

            if (onSelectNode) {
                onSelectNode({ type: 'reponse', text: item.r, index: i, color });
            }
        });
    });

    // Rafraîchir les raycasters pour que les nouveaux points soient cliquables
    ['hand-right', 'hand-left'].forEach((id) => {
        const hand = document.getElementById(id);
        if (hand && hand.components && hand.components.raycaster) {
            hand.components.raycaster.refreshObjects();
        }
    });

    return networkRoot;
}