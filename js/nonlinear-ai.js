export function initNonlinear() {
  const canvas = document.querySelector("#nonlinear-canvas");
  const ctx = canvas.getContext("2d");
  const slider = document.querySelector("#heterogeneity");
  const aiButtons = [...document.querySelectorAll("[data-ai]")];
  const viewButtons = [...document.querySelectorAll("[data-view]")];
  const estimate = document.querySelector("#time-estimate");
  let w = 0;
  let h = 0;
  let active = true;
  let progress = 0;
  let heterogeneity = Number(slider.value) / 100;
  let ai = false;
  let view = "raw";

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(320, rect.width);
    h = Math.max(320, rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(time) {
    const t = time * 0.001;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(2, 8, 17, 0.88)";
    ctx.fillRect(0, 0, w, h);
    drawField(t);
    drawWavePackets(t);
    if (view !== "raw") drawMap(t);
    if (view === "organs") drawSegments(t);
    drawAiLayer(t);
    drawReadouts();
  }

  function drawField(t) {
    const cols = Math.ceil(w / 22);
    const rows = Math.ceil(h / 22);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const n = Math.sin(x * 0.8 + y * 1.1 + t) * Math.cos(y * 0.45 + t * 0.8);
        const intensity = (n * 0.5 + 0.5) * heterogeneity;
        ctx.fillStyle = `rgba(54, 124, 255, ${0.02 + intensity * 0.08})`;
        ctx.fillRect(x * 22, y * 22, 23, 23);
      }
    }
  }

  function drawWavePackets(t) {
    const lines = ai ? 14 : 24 + Math.round(heterogeneity * 22);
    ctx.save();
    ctx.lineWidth = 1.1;
    for (let i = 0; i < lines; i++) {
      const y0 = h * (0.18 + (i / lines) * 0.62);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 10) {
        const distortion = Math.sin(x * 0.018 + i * 0.7 + t * 2.2) * heterogeneity * 44;
        const phaseLag = Math.sin(x * 0.041 + t + i) * heterogeneity * 18;
        const correction = ai ? Math.sin(x * 0.01 + i) * 7 : distortion + phaseLag;
        const y = y0 + correction;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const chaos = ai ? 0.18 : 0.12 + heterogeneity * 0.34;
      ctx.strokeStyle = i % 5 === 0 ? `rgba(245, 182, 66, ${chaos})` : `rgba(81, 215, 255, ${chaos})`;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMap(t) {
    const cx = w * 0.55;
    const cy = h * 0.5;
    const radius = Math.min(w, h) * 0.34;
    const cells = 22;
    ctx.save();
    for (let y = -cells; y <= cells; y++) {
      for (let x = -cells; x <= cells; x++) {
        const px = cx + (x / cells) * radius;
        const py = cy + (y / cells) * radius * 1.2;
        const d = Math.hypot(x / cells, y / cells);
        if (d > 1) continue;
        const signal = Math.sin(x * 0.5 + t) * Math.cos(y * 0.4 - t);
        const clean = ai ? 0.78 : 0.36;
        const alpha = Math.max(0.03, (1 - d) * clean);
        const hue = signal > 0 ? "88, 230, 191" : "54, 124, 255";
        ctx.fillStyle = `rgba(${hue}, ${alpha})`;
        ctx.fillRect(px, py, radius / cells + 1, radius / cells + 1);
      }
    }
    ctx.restore();
  }

  function drawSegments(t) {
    const cx = w * 0.55;
    const cy = h * 0.5;
    const scale = Math.min(w, h) * 0.36;
    const organs = [
      { x: -0.16, y: -0.18, rx: 0.18, ry: 0.12, color: "88, 230, 191", label: "pulmão" },
      { x: 0.16, y: -0.18, rx: 0.18, ry: 0.12, color: "88, 230, 191", label: "pulmão" },
      { x: 0.02, y: 0.02, rx: 0.14, ry: 0.12, color: "255, 95, 109", label: "coração" },
      { x: -0.08, y: 0.26, rx: 0.24, ry: 0.11, color: "245, 182, 66", label: "fígado" }
    ];
    ctx.save();
    for (const organ of organs) {
      const certainty = ai ? 0.78 : 0.38;
      ctx.fillStyle = `rgba(${organ.color}, ${certainty})`;
      ctx.strokeStyle = `rgba(${organ.color}, 0.95)`;
      ctx.beginPath();
      ctx.ellipse(cx + organ.x * scale, cy + organ.y * scale * 1.25, organ.rx * scale, organ.ry * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(235, 248, 255, 0.86)";
      ctx.font = "700 11px ui-monospace, Consolas";
      ctx.fillText(organ.label, cx + organ.x * scale - 18, cy + organ.y * scale * 1.25 + 4);
    }
    ctx.restore();
  }

  function drawAiLayer(t) {
    if (!ai) return;
    ctx.save();
    const x = w * (0.22 + ((t * 0.1) % 0.58));
    const gradient = ctx.createLinearGradient(x - 80, 0, x + 80, 0);
    gradient.addColorStop(0, "rgba(88, 230, 191, 0)");
    gradient.addColorStop(0.5, "rgba(88, 230, 191, 0.26)");
    gradient.addColorStop(1, "rgba(88, 230, 191, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 100, h * 0.11, 200, h * 0.78);
    ctx.strokeStyle = "rgba(88, 230, 191, 0.55)";
    ctx.setLineDash([8, 12]);
    ctx.strokeRect(w * 0.18, h * 0.12, w * 0.64, h * 0.76);
    ctx.fillStyle = "rgba(88, 230, 191, 0.9)";
    ctx.font = "800 12px ui-monospace, Consolas";
    ctx.fillText("camada IA: aproximação inversa + confiança", w * 0.2, h * 0.16);
    ctx.restore();
  }

  function drawReadouts() {
    ctx.save();
    ctx.fillStyle = "rgba(2, 9, 18, 0.72)";
    ctx.strokeStyle = "rgba(81, 215, 255, 0.22)";
    roundRect(ctx, 18, 18, 176, 82, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#9fb6c8";
    ctx.font = "700 11px ui-monospace, Consolas";
    ctx.fillText("distorção de fase", 34, 44);
    ctx.fillText("ruído RF", 34, 72);
    ctx.fillStyle = ai ? "#58e6bf" : "#f5b642";
    ctx.fillRect(132, 36, 42 + heterogeneity * 20, 8);
    ctx.fillRect(132, 64, (ai ? 28 : 68) * heterogeneity + 18, 8);
    ctx.restore();
  }

  function updateEstimate() {
    estimate.textContent = ai ? "minutos supervisionados" : "horas ou dias";
    estimate.style.color = ai ? "#58e6bf" : "#f5b642";
  }

  slider.addEventListener("input", () => {
    heterogeneity = Number(slider.value) / 100;
  });

  aiButtons.forEach((button) => {
    button.addEventListener("click", () => {
      ai = button.dataset.ai === "on";
      aiButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      updateEstimate();
    });
  });

  viewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      view = button.dataset.view;
      viewButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
    });
  });

  function render(time) {
    if (active) draw(time);
    requestAnimationFrame(render);
  }

  window.addEventListener("resize", resize);
  resize();
  updateEstimate();
  requestAnimationFrame(render);
  return {
    setActive(value) {
      active = value;
    },
    setProgress(value) {
      progress = Math.max(0, Math.min(1, value));
    }
  };
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
}
