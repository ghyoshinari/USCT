export class BodyModel {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.mode = options.mode || "hero";
    this.axis = "axial";
    this.playing = true;
    this.active = true;
    this.rotation = options.rotation || -0.26;
    this.sliceAmount = 0;
    this.progress = 0;
    this.dragging = false;
    this.pointerX = 0;
    this.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.organs = [
      { y: -0.18, x: -0.13, z: 0.02, rx: 0.15, ry: 0.12, color: "#58e6bf", label: "pulmão" },
      { y: -0.18, x: 0.13, z: 0.02, rx: 0.15, ry: 0.12, color: "#58e6bf", label: "pulmão" },
      { y: 0.03, x: 0.04, z: 0.06, rx: 0.13, ry: 0.12, color: "#ff5f6d", label: "coração" },
      { y: 0.28, x: -0.07, z: 0.04, rx: 0.18, ry: 0.11, color: "#f5b642", label: "fígado" },
      { y: 0.48, x: 0.02, z: 0.06, rx: 0.18, ry: 0.15, color: "#367cff", label: "abdome" }
    ];
    this.resize = this.resize.bind(this);
    this.render = this.render.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    window.addEventListener("resize", this.resize);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    this.resize();
    requestAnimationFrame(this.render);
  }

  setAxis(axis) {
    this.axis = axis;
  }

  setPlaying(value) {
    this.playing = value;
  }

  setActive(value) {
    this.active = value;
  }

  setProgress(value) {
    this.progress = Math.max(0, Math.min(1, value));
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(320, rect.width);
    this.h = Math.max(320, rect.height);
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  onPointerDown(event) {
    this.dragging = true;
    this.pointerX = event.clientX;
    this.canvas.setPointerCapture?.(event.pointerId);
  }

  onPointerMove(event) {
    if (!this.dragging) return;
    const delta = event.clientX - this.pointerX;
    this.pointerX = event.clientX;
    this.rotation += delta * 0.009;
  }

  onPointerUp() {
    this.dragging = false;
  }

  project(point) {
    const s = Math.sin(this.rotation);
    const c = Math.cos(this.rotation);
    const x = point.x * c - point.z * s;
    const z = point.x * s + point.z * c;
    const scale = Math.min(this.w, this.h) * (this.mode === "compact" ? 0.24 : 0.34);
    const perspective = 1 + z * 0.2;
    return {
      x: this.w * 0.5 + x * scale * perspective,
      y: this.h * 0.52 + point.y * scale * 1.42,
      z,
      scale: scale * perspective
    };
  }

  bodyRadius(y) {
    const head = Math.exp(-Math.pow((y + 0.92) / 0.18, 2)) * 0.21;
    const neck = Math.exp(-Math.pow((y + 0.62) / 0.12, 2)) * 0.1;
    const chest = Math.exp(-Math.pow((y + 0.2) / 0.38, 2)) * 0.43;
    const pelvis = Math.exp(-Math.pow((y - 0.38) / 0.28, 2)) * 0.34;
    const legs = y > 0.48 ? Math.max(0.12, 0.25 - (y - 0.48) * 0.2) : 0;
    return Math.max(head, neck, chest, pelvis, legs);
  }

  drawGrid() {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = "rgba(81, 215, 255, 0.07)";
    ctx.lineWidth = 1;
    for (let i = -7; i <= 7; i++) {
      const x = this.w * 0.5 + i * this.w * 0.055;
      ctx.beginPath();
      ctx.moveTo(x, this.h * 0.14);
      ctx.lineTo(x, this.h * 0.9);
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const y = this.h * (0.16 + i * 0.085);
      ctx.beginPath();
      ctx.moveTo(this.w * 0.18, y);
      ctx.lineTo(this.w * 0.82, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawChamber() {
    const ctx = this.ctx;
    const cx = this.w * 0.5;
    const cy = this.h * 0.52;
    const rx = Math.min(this.w, this.h) * 0.28;
    const ry = Math.min(this.w, this.h) * 0.47;
    ctx.save();
    ctx.strokeStyle = "rgba(81, 215, 255, 0.26)";
    ctx.fillStyle = "rgba(81, 215, 255, 0.025)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([6, 12]);
    ctx.strokeStyle = "rgba(88, 230, 191, 0.16)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * 1.08, ry * 0.98, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  sliceOffset(y, radius) {
    const amount = this.mode === "limits" ? 0.16 : this.sliceAmount * (0.28 + this.progress * 0.25);
    const phase = Math.sin((y + 1.1) * 10);
    if (this.axis === "axial") return { x: 0, y: phase * amount * 12, z: 0 };
    if (this.axis === "coronal") return { x: phase * amount * radius, y: 0, z: 0 };
    return { x: 0, y: 0, z: phase * amount * radius };
  }

  drawBody() {
    const ctx = this.ctx;
    const slices = [];
    const count = this.mode === "compact" ? 34 : 58;
    for (let i = 0; i < count; i++) {
      const y = -1.03 + (i / (count - 1)) * 2.04;
      const radius = this.bodyRadius(y);
      if (radius < 0.04) continue;
      const off = this.sliceOffset(y, radius);
      const p = this.project({ x: off.x, y: y + off.y * 0.01, z: off.z });
      slices.push({ y, radius, p, off });
    }
    slices.sort((a, b) => a.p.z - b.p.z);
    for (const slice of slices) {
      const alpha = this.mode === "limits" ? 0.48 : 0.55;
      const rx = slice.radius * slice.p.scale;
      const ry = Math.max(3, rx * 0.19);
      const gradient = ctx.createLinearGradient(slice.p.x - rx, slice.p.y, slice.p.x + rx, slice.p.y);
      gradient.addColorStop(0, `rgba(55, 124, 255, ${alpha * 0.35})`);
      gradient.addColorStop(0.5, `rgba(161, 240, 255, ${alpha})`);
      gradient.addColorStop(1, `rgba(88, 230, 191, ${alpha * 0.35})`);
      ctx.fillStyle = gradient;
      ctx.strokeStyle = "rgba(211, 248, 255, 0.25)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(slice.p.x, slice.p.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  drawLimbs() {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = "rgba(139, 225, 255, 0.38)";
    ctx.lineWidth = Math.min(this.w, this.h) * 0.025;
    ctx.lineCap = "round";
    const lines = [
      [{ x: -0.37, y: -0.18, z: 0 }, { x: -0.68, y: 0.22, z: 0.04 }],
      [{ x: 0.37, y: -0.18, z: 0 }, { x: 0.68, y: 0.22, z: 0.04 }],
      [{ x: -0.15, y: 0.55, z: 0 }, { x: -0.19, y: 1.05, z: 0.04 }],
      [{ x: 0.15, y: 0.55, z: 0 }, { x: 0.19, y: 1.05, z: 0.04 }]
    ];
    for (const line of lines) {
      const a = this.project(line[0]);
      const b = this.project(line[1]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawOrgans() {
    if (this.mode === "compact") return;
    const ctx = this.ctx;
    ctx.save();
    for (const organ of this.organs) {
      const p = this.project(organ);
      const visible = this.mode === "limits" ? 0.48 : 0.62;
      ctx.fillStyle = hexToRgba(organ.color, visible);
      ctx.strokeStyle = hexToRgba(organ.color, 0.9);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, organ.rx * p.scale, organ.ry * p.scale, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawLimits() {
    if (this.mode !== "limits") return;
    const ctx = this.ctx;
    const zones = [
      { x: -0.16, y: -0.22, z: 0.1, rx: 0.2, ry: 0.16, color: "#f5b642" },
      { x: 0.16, y: -0.22, z: 0.1, rx: 0.2, ry: 0.16, color: "#f5b642" },
      { x: 0.02, y: 0.4, z: 0.05, rx: 0.29, ry: 0.18, color: "#ff5f6d" },
      { x: 0, y: -0.92, z: 0.04, rx: 0.24, ry: 0.2, color: "#ff5f6d" }
    ];
    ctx.save();
    for (const zone of zones) {
      const p = this.project(zone);
      const r = Math.max(zone.rx, zone.ry) * p.scale * 1.4;
      const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      gradient.addColorStop(0, hexToRgba(zone.color, 0.42));
      gradient.addColorStop(1, hexToRgba(zone.color, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, zone.rx * p.scale, zone.ry * p.scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(zone.color, 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    const bg = ctx.createRadialGradient(this.w * 0.55, this.h * 0.35, 20, this.w * 0.5, this.h * 0.5, this.w * 0.72);
    bg.addColorStop(0, "rgba(55, 124, 255, 0.16)");
    bg.addColorStop(0.55, "rgba(3, 13, 25, 0.2)");
    bg.addColorStop(1, "rgba(2, 7, 15, 0.7)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.w, this.h);
    this.drawGrid();
    if (this.mode !== "compact") this.drawChamber();
    this.drawLimbs();
    this.drawBody();
    this.drawOrgans();
    this.drawLimits();
  }

  render(time) {
    if (this.active) {
      if (!this.dragging && this.playing && !this.reduceMotion) {
        this.rotation += 0.0024;
      }
      const cycle = this.reduceMotion ? 0.35 : (Math.sin(time * 0.00125) + 1) * 0.5;
      this.sliceAmount = this.playing ? cycle : this.sliceAmount;
      this.draw();
    }
    requestAnimationFrame(this.render);
  }
}

export function hexToRgba(hex, alpha) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
