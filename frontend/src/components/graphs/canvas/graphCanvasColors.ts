export function hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) {
        return `rgba(148, 163, 184, ${alpha})`;
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function adjustHexColor(hex: string, amount: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) {
        return amount >= 0 ? '#93c5fd' : '#1e3a8a';
    }
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);

    const nr = amount >= 0 ? r + (255 - r) * amount : r * (1 + amount);
    const ng = amount >= 0 ? g + (255 - g) * amount : g * (1 + amount);
    const nb = amount >= 0 ? b + (255 - b) * amount : b * (1 + amount);

    return `#${clamp(nr).toString(16).padStart(2, '0')}${clamp(ng)
        .toString(16)
        .padStart(2, '0')}${clamp(nb).toString(16).padStart(2, '0')}`;
}