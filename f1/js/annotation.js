// js/annotation.js — Composant et chargement des annotations 3D de la F1
// Lit le thème global window.UI_THEME (exposé par share/uiTheme.js) avec des valeurs de secours
// pour que les points, lignes et étiquettes 3D suivent automatiquement BASE_COLOR.

// --- Composant A-Frame : oriente toujours un panneau face à la caméra (billboard) ---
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

/**
 * Récupère les couleurs du thème actif depuis window.UI_THEME.
 * Nettoie un éventuel canal alpha sur baseColor (ex: '#002fffc2' -> '#002fff')
 * car les attributs color d'A-Frame / Three.js n'acceptent que le format hex 6 caractères.
 */
function getAnnotationTheme() {
    const t = (typeof window !== 'undefined' && window.UI_THEME) ? window.UI_THEME : null;
    const rawBase = t?.baseColor || '#00f5ff';
    const cleanBase = rawBase.replace('#', '').slice(0, 6);

    return {
        accent: `#${cleanBase}`, // Point, ligne verticale et titre de l'étiquette
        text: t?.text || '#ffffff' // Texte descriptif de l'étiquette
    };
}

/**
 * Charge un fichier JSON d'annotations et les injecte dans un conteneur A-Frame.
 * @param {string} jsonUrl - Chemin vers le fichier annotation.json
 * @param {string} containerId - ID de l'entité parente (ex: 'f1-assemblee')
 */
window.loadAnnotations = async function (jsonUrl, containerId = 'f1-assemblee') {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Nettoie les anciennes annotations si on recharge un autre modèle 3D
    container.querySelectorAll('.f1-annotation').forEach(el => el.remove());

    const theme = getAnnotationTheme();

    try {
        const res = await fetch(jsonUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const items = await res.json();

        items.forEach(item => {
            const lineH = item.lineHeight ?? 0.45;
            const panelY = lineH + 0.17;

            // --- Entité racine de l'annotation positionnée sur la pièce ---
            const root = document.createElement('a-entity');
            root.setAttribute('id', `ann-${item.id}`);
            root.setAttribute('class', 'f1-annotation');
            root.setAttribute('position', item.position);

            // 1. Point lumineux (sphère) sur la pièce 3D
            const dot = document.createElement('a-sphere');
            dot.setAttribute('radius', '0.03');
            dot.setAttribute('color', theme.accent);
            root.appendChild(dot);

            // 2. Ligne verticale reliant la pièce à l'étiquette
            const line = document.createElement('a-entity');
            line.setAttribute('line', `start: 0 0 0; end: 0 ${lineH} 0; color: ${theme.accent}`);
            root.appendChild(line);

            // 3. Panneau de texte flottant (toujours face caméra via face-camera)
            const panel = document.createElement('a-entity');
            panel.setAttribute('position', `0 ${panelY} 0`);
            panel.setAttribute('face-camera', '');

            // Fond semi-transparent sombre pour la lisibilité du texte en VR
            const bg = document.createElement('a-plane');
            bg.setAttribute('width', '1.15');
            bg.setAttribute('height', '0.32');
            bg.setAttribute('color', '#000000');
            bg.setAttribute('material', 'opacity: 0.22; transparent: true; depthWrite: false; alphaTest: 0.01;');
            panel.appendChild(bg);

            // Titre de la pièce (couleur d'accent du thème)
            const title = document.createElement('a-text');
            title.setAttribute('value', item.label);
            title.setAttribute('color', theme.accent);
            title.setAttribute('align', 'center');
            title.setAttribute('width', '1.8');
            title.setAttribute('position', '0 0.06 0.03'); // Écarté du fond (0.01 -> 0.03)
            title.setAttribute('shader', 'msdf');
            title.setAttribute('negate', 'false');
            panel.appendChild(title);

            // Description courte (blanc fixe pour un contraste optimal)
            const desc = document.createElement('a-text');
            desc.setAttribute('value', item.description);
            desc.setAttribute('color', theme.text);
            desc.setAttribute('align', 'center');
            desc.setAttribute('width', '1.0');
            desc.setAttribute('wrap-count', '28');
            desc.setAttribute('position', '0 -0.05 0.03'); // Écarté du fond (0.01 -> 0.03)
            desc.setAttribute('shader', 'msdf');
            desc.setAttribute('negate', 'false');
            panel.appendChild(desc);

            root.appendChild(panel);
            container.appendChild(root);
        });
    } catch (err) {
        console.error('Erreur chargement annotations :', err);
    }
};

// --- Chargement automatique des annotations F1 dès que tous les modules (dont UI_THEME) sont prêts ---
window.addEventListener('load', () => {
    window.loadAnnotations('../f1/data/annotation.json', 'f1-assemblee');
});