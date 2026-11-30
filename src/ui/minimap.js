import { METABOLITES, REACTIONS, REGIONS } from '../data/pathways.js';
import { NODE_POSITIONS, COMPARTMENTS, REGION_PATCHES } from '../data/layout.js';

const PATH_COLORS = {
  glycolysis: '#f2e9d2', gluconeogenesis: '#9fc2e8', glycogen: '#e0b86a', ppp: '#c7aef2',
  shunt: '#f0a3a3', anaerobic: '#b8c4d0', amino: '#b8c4d0', oxidative: '#f0b58c', tca: '#f0a8c0', anaplerosis: '#e0cfa0',
  sugars: '#f0b8d4'
};

export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const xs = Object.values(NODE_POSITIONS).map((p) => p.x);
    const zs = Object.values(NODE_POSITIONS).map((p) => p.z);
    const pad = 18;
    this.minX = Math.min(...xs) - pad; this.maxX = Math.max(...xs) + pad;
    this.minZ = Math.min(...zs) - pad; this.maxZ = Math.max(...zs) + pad;
    const w = this.maxX - this.minX, h = this.maxZ - this.minZ;
    this.scale = Math.min(canvas.width / w, canvas.height / h);
    this.offX = (canvas.width - w * this.scale) / 2;
    this.offZ = (canvas.height - h * this.scale) / 2;
    this.visible = true;
  }

  toPx(x, z) {
    return [this.offX + (x - this.minX) * this.scale, this.offZ + (z - this.minZ) * this.scale];
  }

  draw(player, heading, state) {
    if (!this.visible) return;
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1f3a2a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const patch of REGION_PATCHES) {
      const [px, pz] = this.toPx(patch.center.x, patch.center.z);
      ctx.fillStyle = REGIONS[patch.region].uiColor + '33';
      ctx.beginPath(); ctx.arc(px, pz, patch.radius * this.scale, 0, Math.PI * 2); ctx.fill();
    }
    for (const c of COMPARTMENTS) {
      const [px, pz] = this.toPx(c.center.x, c.center.z);
      ctx.strokeStyle = '#d98c6a'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.arc(px, pz, c.radius * this.scale, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const r of REACTIONS) {
      const a = NODE_POSITIONS[r.from], b = NODE_POSITIONS[r.to];
      const [ax, az] = this.toPx(a.x, a.z), [bx, bz] = this.toPx(b.x, b.z);
      const hi = state.highlighted?.has(r.id);
      const blocked = state.blocked?.has(r.id);
      ctx.strokeStyle = blocked ? '#ff5c5c' : hi ? '#ffcc4d' : PATH_COLORS[r.pathway] || '#ccc';
      ctx.lineWidth = hi ? 3.5 : r.pathway === 'glycolysis' ? 2.5 : 1.6;
      if (blocked) ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(ax, az); ctx.lineTo(bx, bz); ctx.stroke();
      ctx.setLineDash([]);
      // arrowhead(s)
      const ang = Math.atan2(bz - az, bx - ax);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      this.arrowHead(mx, mz, ang, ctx.strokeStyle);
      if (r.reversible) this.arrowHead(mx, mz, ang + Math.PI, ctx.strokeStyle);
    }

    for (const m of METABOLITES) {
      const p = NODE_POSITIONS[m.id];
      const [px, pz] = this.toPx(p.x, p.z);
      const isTarget = state.beacon === m.id;
      const visited = state.visited?.has(m.id);
      ctx.fillStyle = isTarget ? '#ffcc4d' : visited ? '#7ad97a' : REGIONS[m.region].uiColor;
      ctx.beginPath(); ctx.arc(px, pz, isTarget ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0f1419'; ctx.lineWidth = 1; ctx.stroke();
      if (state.showLabels !== false) {
        ctx.fillStyle = '#eef2f6';
        ctx.font = '600 9px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(m.abbr, px + 5, pz + 3);
      }
    }

    // player
    const [px, pz] = this.toPx(player.x, player.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(Math.PI - heading); // heading 0 = +z (south, canvas down); PI = north (up)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();

    // compass
    ctx.fillStyle = '#eef2f6'; ctx.font = '700 11px "Segoe UI", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('N', 12, 14);
    ctx.beginPath(); ctx.moveTo(12, 18); ctx.lineTo(12, 30); ctx.strokeStyle = '#eef2f6'; ctx.stroke();
  }

  arrowHead(x, y, ang, color) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-3, 3.5); ctx.lineTo(-3, -3.5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
