import type { Point2D } from '../../../utils/graphGeometry';

export function drawRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

export function drawRoundedPolygon(
    ctx: CanvasRenderingContext2D,
    points: Point2D[],
    cornerRadius: number
) {
    if (points.length < 3) return;
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
        const prev = points[(i + points.length - 1) % points.length];
        const curr = points[i];
        const next = points[(i + 1) % points.length];

        const v1x = prev.x - curr.x;
        const v1y = prev.y - curr.y;
        const v2x = next.x - curr.x;
        const v2y = next.y - curr.y;
        const len1 = Math.hypot(v1x, v1y) || 1;
        const len2 = Math.hypot(v2x, v2y) || 1;

        const r = Math.min(cornerRadius, len1 * 0.22, len2 * 0.22);
        const startX = curr.x + (v1x / len1) * r;
        const startY = curr.y + (v1y / len1) * r;
        const endX = curr.x + (v2x / len2) * r;
        const endY = curr.y + (v2y / len2) * r;

        if (i === 0) ctx.moveTo(startX, startY);
        else ctx.lineTo(startX, startY);
        ctx.quadraticCurveTo(curr.x, curr.y, endX, endY);
    }
    ctx.closePath();
}

export function drawHexagon(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number
) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i - Math.PI / 2;
        const px = cx + Math.cos(angle) * radius;
        const py = cy + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

export function drawArrowHead(
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    targetRadius: number,
    size: number
) {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.hypot(dx, dy);
    if (dist < targetRadius + size + 2) return;

    const ux = dx / dist;
    const uy = dy / dist;

    const tipX = toX - ux * (targetRadius + 3);
    const tipY = toY - uy * (targetRadius + 3);

    const angle = Math.atan2(uy, ux);
    const wingAngle = Math.PI / 6;

    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
        tipX - size * Math.cos(angle - wingAngle),
        tipY - size * Math.sin(angle - wingAngle)
    );
    ctx.lineTo(
        tipX - size * Math.cos(angle + wingAngle),
        tipY - size * Math.sin(angle + wingAngle)
    );
    ctx.closePath();
    ctx.fill();
}

export function drawFolderGlyph(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string
) {
    const w = size * 1.15;
    const h = size * 0.82;
    const left = x - w / 2;
    const top = y - h / 2 + size * 0.08;

    ctx.beginPath();
    ctx.moveTo(left, top + h * 0.15);
    ctx.lineTo(left, top - h * 0.15);
    ctx.lineTo(left + w * 0.42, top - h * 0.15);
    ctx.lineTo(left + w * 0.54, top + h * 0.06);
    ctx.lineTo(left + w, top + h * 0.06);
    ctx.lineTo(left + w, top + h);
    ctx.lineTo(left, top + h);
    ctx.closePath();

    ctx.fillStyle = color;
    ctx.fill();
}