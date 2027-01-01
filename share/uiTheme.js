// share/uiTheme.js — Système de thème à 3 niveaux générés depuis une seule couleur de base

const BASE_COLOR = '#002fffc2'; // <-- Change juste cette ligne (ex: '#00e676' pour vert)

function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

const { r, g, b } = hexToRgb(BASE_COLOR);

export const UI_THEME = {
    // 1. Couleur pure / forte (bordures actives, barres, titres d'accent, icônes, hover)
    baseColor: BASE_COLOR,

    // 2. Variante légère (bordures au repos, textes secondaires, fonds actifs)
    light: `rgba(${r}, ${g}, ${b}, 0.55)`,

    // 3. Variante très légère (fonds de cartes, lueurs discrètes, rail de slider, séparateurs)
    ultraLight: `rgba(${r}, ${g}, ${b}, 0.16)`,

    // Neutres fixes (lisibilité garantie en passthrough)
    text: '#ffffff',
    bgDark: 'rgba(4, 14, 22, 0.34)'
};

// Permet aussi l'accès depuis les scripts classiques (ex: annotation.js)
if (typeof window !== 'undefined') {
    window.UI_THEME = UI_THEME;
}