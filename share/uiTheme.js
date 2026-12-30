// MR/shared/uiTheme.js — Typographie partagée pour Home, F1XR et les futurs projets

export const UI_FONT = '"Open Sans", "Segoe UI", Roboto, sans-serif';

export function fontSpec(weight, sizePx) {
    return `${weight} ${sizePx}px ${UI_FONT}`;
}

export function onFontReady(renderFn) {
    if (typeof renderFn !== 'function') return;
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => renderFn());
    }
}