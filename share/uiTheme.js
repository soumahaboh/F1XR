// share/uiTheme.js — Système de thème à 3 niveaux générés depuis une seule couleur de base

const BASE_COLOR = '#5569c0'; // <-- Fonctionne aussi avec '#002fffc2' grâce au slice(0, 6)

function hexToRgb(hex) {
    const clean = hex.replace('#', '').slice(0, 6);
    const num = parseInt(clean, 16);
    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

const { r, g, b } = hexToRgb(BASE_COLOR);

export const UI_THEME = {
    // 1. Couleur pure / forte
    baseColor: BASE_COLOR,

    // 2. Variante légère
    light: `rgba(${r}, ${g}, ${b}, 0.55)`,

    // 3. Variante très légère
    ultraLight: `rgba(${r}, ${g}, ${b}, 0.16)`,

    // Neutres & fonds
    text: '#ffffff',
    bgDark: 'rgba(4, 14, 22, 0.34)', // Pour les fenêtres principales (Home, MODE SELECT)
    bgPopup: `rgba(${Math.round(r * 0.08)}, ${Math.round(g * 0.08)}, ${Math.round(b * 0.08)}, 0.92)` // Fond sombre teinté pour les pop-ups
};

if (typeof window !== 'undefined') {
    window.UI_THEME = UI_THEME;
}

