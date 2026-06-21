export function initRegulatory() {
  const buttons = [...document.querySelectorAll("[data-summary]")];
  const detail = document.querySelector("#summary-detail");
  const viewer = document.querySelector("#cornerstone-viewer");
  const reset = document.querySelector("#dicom-reset");
  const invert = document.querySelector("#dicom-invert");
  const copy = {
    promise:
      "Reconstrução volumétrica rápida, experiência visual memorável e potencial para triagem longitudinal sem radiação ionizante.",
    limit:
      "Gás, osso, ruído e vieses do treinamento continuam impondo zonas de incerteza que precisam aparecer no produto.",
    proof:
      "Faltam estudos clínicos robustos, comparação com padrões de referência, impacto em desfechos e governança regulatória."
  };

  let enabled = false;
  let imageLoaded = false;
  let dragStart = null;

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      detail.textContent = copy[button.dataset.summary];
    });
  });

  initCornerstoneViewer();

  function initCornerstoneViewer() {
    if (!viewer || !window.cornerstone || !window.cornerstoneWADOImageLoader || !window.dicomParser) {
      showViewerMessage("CornerstoneJS não carregou neste navegador.");
      return;
    }

    cornerstoneWADOImageLoader.external.cornerstone = cornerstone;
    cornerstoneWADOImageLoader.external.dicomParser = dicomParser;
    cornerstoneWADOImageLoader.configure({
      useWebWorkers: false
    });

    cornerstone.enable(viewer);
    enabled = true;

    const imageId = "wadouri:./assets/dicom/tcia-us-liver.dcm";
    cornerstone
      .loadAndCacheImage(imageId)
      .then((image) => {
        imageLoaded = true;
        viewer.querySelector(".dicom-loading")?.remove();
        const viewport = cornerstone.getDefaultViewportForImage(viewer, image);
        viewport.scale = Math.min(viewer.clientWidth / image.width, viewer.clientHeight / image.height) * 0.82;
        viewport.translation.x = 0;
        viewport.translation.y = 0;
        cornerstone.displayImage(viewer, image, viewport);
        attachDicomControls();
      })
      .catch((error) => {
        console.error("Falha ao carregar DICOM TCIA", error);
        showViewerMessage("Não foi possível renderizar o DICOM TCIA. O arquivo está local, mas o codec pode não ser aceito pelo navegador.");
      });
  }

  function attachDicomControls() {
    viewer.addEventListener("pointerdown", (event) => {
      if (!imageLoaded) return;
      dragStart = { x: event.clientX, y: event.clientY, viewport: { ...cornerstone.getViewport(viewer).voi } };
      viewer.setPointerCapture?.(event.pointerId);
    });

    viewer.addEventListener("pointermove", (event) => {
      if (!dragStart || !imageLoaded) return;
      const viewport = cornerstone.getViewport(viewer);
      viewport.voi.windowWidth = Math.max(1, dragStart.viewport.windowWidth + (event.clientX - dragStart.x) * 3);
      viewport.voi.windowCenter = dragStart.viewport.windowCenter + (event.clientY - dragStart.y) * 3;
      cornerstone.setViewport(viewer, viewport);
    });

    window.addEventListener("pointerup", () => {
      dragStart = null;
    });

    viewer.addEventListener(
      "wheel",
      (event) => {
        if (!imageLoaded) return;
        event.preventDefault();
        const viewport = cornerstone.getViewport(viewer);
        viewport.scale *= event.deltaY < 0 ? 1.08 : 0.92;
        viewport.scale = Math.max(0.15, Math.min(8, viewport.scale));
        cornerstone.setViewport(viewer, viewport);
      },
      { passive: false }
    );

    reset?.addEventListener("click", () => {
      cornerstone.reset(viewer);
      cornerstone.fitToWindow(viewer);
    });

    invert?.addEventListener("click", () => {
      const viewport = cornerstone.getViewport(viewer);
      viewport.invert = !viewport.invert;
      cornerstone.setViewport(viewer, viewport);
    });
  }

  function showViewerMessage(text) {
    viewer.innerHTML = `<div class="dicom-loading">${text}</div>`;
  }

  window.addEventListener("resize", () => {
    if (enabled && imageLoaded) cornerstone.resize(viewer, true);
  });

  return {
    setActive(value) {
      if (value && enabled && imageLoaded) cornerstone.resize(viewer, true);
    },
    setProgress() {}
  };
}
