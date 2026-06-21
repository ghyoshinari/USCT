export function initUsct() {
  const canvas = document.querySelector("#usct-canvas");
  const ctx = canvas.getContext("2d");
  const note = document.querySelector("#usct-note");
  const facts = [...document.querySelectorAll("[data-usct-note]")];
  let w = 0;
  let h = 0;
  let active = true;
  let scrollProgress = 0;
  let visualProgress = 0;
  let targetProgress = 0;
  let manualUntil = 0;
  let selected = "probe";
  const notes = {
    probe:
      "A sonda manual cria uma janela local: util, portatil, mas dependente de angulo, operador e campo de visao limitado.",
    ring:
      "A abertura total mede emissoes e recepcoes por multiplas trajetorias, transformando aquisicao em problema volumetrico.",
    cmut:
      "Matrizes CMUT prometem alta densidade de elementos. Mais canais significam mais informacao, mas tambem mais reconstrucao."
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(320, rect.width);
    h = Math.max(320, rect.height);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBody(cx, cy, scale) {
    ctx.save();
    ctx.strokeStyle = "rgba(213, 245, 255, 0.34)";
    ctx.fillStyle = "rgba(88, 230, 191, 0.08)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy - scale * 0.34, scale * 0.12, scale * 0.14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx, cy, scale * 0.26, scale * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(88, 230, 191, 0.18)";
    for (let i = 0; i < 8; i += 1) {
      const y = cy - scale * 0.36 + i * scale * 0.1;
      ctx.beginPath();
      ctx.ellipse(cx, y, scale * (0.08 + i * 0.022), scale * 0.018, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(time) {
    ctx.clearRect(0, 0, w, h);
    const t = time * 0.001;
    const autoTarget = 0.5 - Math.cos(t * 0.72) * 0.5;
    const intended = Date.now() < manualUntil ? targetProgress : autoTarget;
    visualProgress += (intended - visualProgress) * 0.045;

    const cx = w * (0.38 + visualProgress * 0.16);
    const cy = h * 0.51;
    const scale = Math.min(w, h) * 0.46;

    ctx.fillStyle = "rgba(2, 9, 18, 0.72)";
    ctx.fillRect(0, 0, w, h);
    drawAcousticGrid(t, visualProgress);
    drawBody(cx, cy, scale);
    drawProbe(t, cx, cy, scale, 1 - visualProgress);
    drawRing(t, cx, cy, scale, visualProgress);
    drawStageTag(visualProgress);
  }

  function drawProbe(t, cx, cy, scale, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, alpha);
    ctx.translate(w * 0.18, h * 0.5);
    ctx.rotate(-0.28);
    ctx.fillStyle = "rgba(81, 215, 255, 0.16)";
    ctx.strokeStyle = "rgba(81, 215, 255, 0.76)";
    roundRect(ctx, -30, -82, 60, 164, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(237, 247, 255, 0.72)";
    roundRect(ctx, -42, 76, 84, 24, 8);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = Math.max(0.08, alpha);
    for (let i = 0; i < 11; i += 1) {
      const phase = (i / 10 - 0.5) * 1.05;
      const pulse = 0.42 + Math.sin(t * 3.2 + i * 0.7) * 0.24;
      ctx.strokeStyle = `rgba(81, 215, 255, ${0.18 + pulse * 0.26})`;
      ctx.lineWidth = 1.3 + pulse;
      ctx.beginPath();
      ctx.moveTo(w * 0.23, h * 0.45 + i * 10);
      ctx.quadraticCurveTo(cx - scale * 0.3, cy + phase * scale * 0.3, cx - scale * 0.05, cy + phase * scale * 0.2);
      ctx.stroke();
    }
    ctx.restore();
    label("Sonda manual", w * 0.1, h * 0.2, alpha);
  }

  function drawRing(t, cx, cy, scale, alpha) {
    const rx = scale * 0.44;
    const ry = scale * 0.56;
    ctx.save();
    ctx.globalAlpha = Math.max(0.08, alpha);
    ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(88, 230, 191, 0.62)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 96; i += 1) {
      const a = (i / 96) * Math.PI * 2;
      const x = Math.cos(a) * rx;
      const y = Math.sin(a) * ry;
      const pulse = 0.45 + Math.sin(t * 4 + i * 0.45) * 0.28;
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(245, 182, 66, ${0.54 + pulse * 0.36})`
          : `rgba(81, 215, 255, ${0.34 + pulse * 0.34})`;
      ctx.beginPath();
      ctx.arc(x, y, (i % 4 === 0 ? 2.6 : 1.5) + pulse * 1.2, 0, Math.PI * 2);
      ctx.fill();

      if (i % 6 === 0) {
        const travel = 0.5 + Math.sin(t * 2.8 + i) * 0.22;
        ctx.strokeStyle = `rgba(81, 215, 255, ${0.1 + 0.16 * pulse})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(Math.cos(a + Math.PI) * rx * travel, Math.sin(a + Math.PI) * ry * travel);
        ctx.stroke();
      }
    }
    ctx.restore();
    label("Anel 360 graus", cx + scale * 0.34, cy - scale * 0.45, alpha);
    label("CMUTs densos", cx - scale * 0.48, cy + scale * 0.49, alpha);
  }

  function drawAcousticGrid(t, amount) {
    ctx.save();
    ctx.globalAlpha = 0.18 + amount * 0.34;
    ctx.strokeStyle = "rgba(81, 215, 255, 0.16)";
    ctx.lineWidth = 1;
    const spacing = 42 - amount * 16;
    for (let x = -w; x < w * 2; x += spacing) {
      ctx.beginPath();
      for (let y = 0; y <= h; y += 18) {
        const wobble = Math.sin(y * 0.035 + t * 2 + x * 0.01) * 12 * amount * Math.max(0.25, scrollProgress);
        const px = x + wobble + ((t * 22) % spacing);
        if (y === 0) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStageTag(amount) {
    const text =
      amount < 0.42 ? "modo B: janela local" : amount < 0.72 ? "morph: abertura total" : "USCT: trajetorias 360 graus";
    ctx.save();
    ctx.fillStyle = "rgba(2, 9, 18, 0.78)";
    ctx.strokeStyle = "rgba(88, 230, 191, 0.26)";
    roundRect(ctx, Math.max(18, w - 270), 18, 242, 38, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#dff8ff";
    ctx.font = "800 12px ui-monospace, Consolas";
    ctx.fillText(text, Math.max(32, w - 256), 42);
    ctx.restore();
  }

  function label(text, x, y, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.fillStyle = "rgba(2, 9, 18, 0.72)";
    ctx.strokeStyle = "rgba(81, 215, 255, 0.24)";
    roundRect(ctx, x, y, 142, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#dff8ff";
    ctx.font = "700 12px ui-monospace, Consolas";
    ctx.fillText(text, x + 12, y + 22);
    ctx.restore();
  }

  function render(time) {
    if (active) draw(time);
    requestAnimationFrame(render);
  }

  facts.forEach((button) => {
    button.addEventListener("click", () => {
      selected = button.dataset.usctNote;
      targetProgress = selected === "probe" ? 0 : 1;
      manualUntil = Date.now() + 6500;
      facts.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      note.textContent = notes[selected];
    });
  });

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(render);
  return {
    setActive(value) {
      active = value;
    },
    setProgress(value) {
      scrollProgress = Math.max(0, Math.min(1, value));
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
