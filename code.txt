// share/passthroughSlider.js — Slider sci-fi cyan partagé pour ajuster l'opacité du passthrough
// La valeur est mémorisée dans localStorage pour être appliquée à toutes les fenêtres (Home, F1XR, ADN, etc.)

const STORAGE_KEY = 'mr_passthrough_level'; // 0 = 100% passthrough (transparent), 1 = 100% sombre (VR)

export function getPassthroughLevel(defaultValue = 0.95) {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved !== null) {
            const val = parseFloat(saved);
            if (!Number.isNaN(val)) return Math.max(0, Math.min(1, val));
        }
    } catch (e) { }
    return defaultValue;
}

export function applyPassthroughLevel(level, dimSphereEl) {
    const clamped = Math.max(0, Math.min(1, level));
    try {
        localStorage.setItem(STORAGE_KEY, clamped.toFixed(2));
    } catch (e) { }

    const target = dimSphereEl || document.getElementById('dim-sphere');
    if (target) {
        target.setAttribute('material', 'opacity', clamped);
        target.setAttribute('visible', clamped > 0.01);
    }
    return clamped;
}

/**
 * Dessine un slider sci-fi cyan sur un canvas 2D existant
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} rect - { x, y, w, h }
 * @param {number} value - Valeur entre 0 et 1
 * @param {Object} opts - { label, hovered }
 */
export function drawSciFiSlider(ctx, rect, value, opts = {}) {
    const { x, y, w, h } = rect;
    const { label = 'PASSTHROUGH', hovered = false } = opts;
    const clamped = Math.max(0, Math.min(1, value));

    const arrowSize = Math.round(h * 0.62);
    const trackX = x + arrowSize + 14;
    const trackW = w - (arrowSize + 14) * 2;
    const trackH = Math.round(h * 0.48);
    const trackY = y + Math.round((h - trackH) / 2);
    const radius = trackH / 2;

    ctx.save();

    // Label au-dessus à gauche + pourcentage à droite
    if (label) {
        ctx.font = '700 13px "Open Sans", "Segoe UI", sans-serif';
        ctx.fillStyle = 'rgba(180, 240, 255, 0.85)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(label, trackX, trackY - 6);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#00f5ff';
        ctx.fillText(`${Math.round((1 - clamped) * 100)}%`, trackX + trackW, trackY - 6);
    }

    // Rail sombre métallique
    ctx.beginPath();
    ctx.roundRect(trackX, trackY, trackW, trackH, radius);
    ctx.fillStyle = 'rgba(10, 18, 26, 0.85)';
    ctx.fill();
    ctx.lineWidth = hovered ? 2.5 : 1.8;
    ctx.strokeStyle = hovered ? 'rgba(130, 248, 255, 0.95)' : 'rgba(200, 230, 240, 0.6)';
    ctx.stroke();

    // Petits accents métalliques en haut et en bas du rail (style de la référence)
    ctx.fillStyle = 'rgba(210, 235, 245, 0.75)';
    ctx.fillRect(trackX + 26, trackY - 4, trackW * 0.28, 3);
    ctx.fillRect(trackX + trackW * 0.62, trackY + trackH + 1, trackW * 0.28, 3);

    // Barre interne cyan lumineuse
    const fillW = Math.max(trackH, trackW * clamped);
    const grad = ctx.createLinearGradient(trackX, trackY, trackX, trackY + trackH);
    grad.addColorStop(0, '#c8ffff');
    grad.addColorStop(0.45, '#00f0ff');
    grad.addColorStop(1, '#0088aa');

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(trackX + 3, trackY + 3, Math.max(6, fillW - 6), trackH - 6, radius - 2);
    ctx.shadowColor = 'rgba(0, 240, 255, 0.95)';
    ctx.shadowBlur = hovered ? 16 : 10;
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // Flèche gauche (◀)
    const lx = x + arrowSize / 2;
    const cy = y + h / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 240, 255, 0.9)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#7ff7ff';
    ctx.beginPath();
    ctx.moveTo(lx - 8, cy);
    ctx.lineTo(lx + 7, cy - 10);
    ctx.lineTo(lx + 7, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Flèche droite (▶)
    const rx = x + w - arrowSize / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 240, 255, 0.9)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#7ff7ff';
    ctx.beginPath();
    ctx.moveTo(rx + 8, cy);
    ctx.lineTo(rx - 7, cy - 10);
    ctx.lineTo(rx - 7, cy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    return {
        leftArrow: { x, y, w: arrowSize + 10, h },
        track: { x: trackX, y: y, w: trackW, h },
        rightArrow: { x: x + w - (arrowSize + 10), y, w: arrowSize + 10, h }
    };
}