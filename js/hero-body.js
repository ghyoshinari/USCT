export function initHero() {
  const canvas = document.querySelector("#hero-canvas");
  const resetButton = document.querySelector("#hero-reset");
  const autoButton = document.querySelector("#hero-auto");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!window.THREE || !THREE.GLTFLoader || !THREE.OrbitControls) {
    return initHeroFallback(canvas);
  }

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x030915, 5, 14);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0.15, 1.1, 4.2);

  const controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.minDistance = 2.35;
  controls.maxDistance = 6.2;
  controls.maxPolarAngle = Math.PI * 0.86;
  controls.minPolarAngle = Math.PI * 0.1;
  controls.target.set(0, 0.9, 0);

  const key = new THREE.DirectionalLight(0x9aefff, 2.2);
  key.position.set(3, 4, 4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x58e6bf, 1.25);
  rim.position.set(-3.5, 2.8, -2.5);
  scene.add(rim);

  const fill = new THREE.HemisphereLight(0xc9f7ff, 0x07111f, 1.5);
  scene.add(fill);

  const chamber = createScanChamber();
  scene.add(chamber);

  const floor = createFloor();
  scene.add(floor);

  const loader = new THREE.GLTFLoader();
  let body = null;
  let active = true;
  let autoRotate = !reduceMotion;
  let progress = 0;
  let disposed = false;
  let loadError = false;

  const arrayBuffer = base64ToArrayBuffer(window.CESIUM_MAN_GLB_BASE64 || "");
  loader.parse(
    arrayBuffer,
    "",
    (gltf) => {
      body = gltf.scene;
      body.name = "Cesium Man";
      body.traverse((node) => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.frustumCulled = false;
        if (node.material) {
          node.material.metalness = Math.min(node.material.metalness || 0, 0.18);
          node.material.roughness = Math.max(node.material.roughness || 0.5, 0.42);
        }
      });
      normalizeModel(body);
      scene.add(body);
    },
    (error) => {
      loadError = true;
      console.error("Falha ao carregar CesiumMan.glb", error);
    }
  );

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(320, rect.width);
    const height = Math.max(320, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function render(time) {
    if (disposed) return;
    if (active) {
      const t = time * 0.001;
      if (body && autoRotate) body.rotation.y += 0.004;
      chamber.rotation.y = t * 0.08;
      chamber.material.opacity = 0.11 + Math.sin(t * 1.4) * 0.025 + progress * 0.03;
      floor.material.opacity = 0.16 + Math.sin(t * 1.2) * 0.03;
      controls.update();
      renderer.render(scene, camera);
      if (loadError) drawFallbackNotice(canvas);
    }
    requestAnimationFrame(render);
  }

  resetButton?.addEventListener("click", () => {
    camera.position.set(0.15, 1.1, 4.2);
    controls.target.set(0, 0.9, 0);
    controls.update();
    if (body) body.rotation.set(0, 0, 0);
  });

  autoButton?.addEventListener("click", () => {
    autoRotate = !autoRotate;
    autoButton.classList.toggle("active", autoRotate);
  });

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(render);

  return {
    setActive(value) {
      active = value;
    },
    setProgress(value) {
      progress = Math.max(0, Math.min(1, value));
    },
    dispose() {
      disposed = true;
      renderer.dispose();
    }
  };
}

function createScanChamber() {
  const geometry = new THREE.CylinderGeometry(1.12, 1.12, 2.85, 96, 1, true);
  const material = new THREE.MeshPhysicalMaterial({
    color: 0x51d7ff,
    transparent: true,
    opacity: 0.12,
    roughness: 0.1,
    metalness: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const chamber = new THREE.Mesh(geometry, material);
  chamber.position.y = 0.9;
  return chamber;
}

function createFloor() {
  const geometry = new THREE.RingGeometry(0.78, 1.24, 96);
  const material = new THREE.MeshBasicMaterial({
    color: 0x58e6bf,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const floor = new THREE.Mesh(geometry, material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.52;
  return floor;
}

function normalizeModel(model) {
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const scale = 2.35 / Math.max(size.x, size.y, size.z);
  model.scale.setScalar(scale);
  model.position.sub(center.multiplyScalar(scale));
  model.position.y += 0.45;
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const length = binary.length;
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function initHeroFallback(canvas) {
  const ctx = canvas.getContext("2d");
  let active = true;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(320, Math.floor(rect.width * dpr));
    canvas.height = Math.max(320, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render() {
    if (active) drawFallbackNotice(canvas);
    requestAnimationFrame(render);
  }

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(render);
  return {
    setActive(value) {
      active = value;
    },
    setProgress() {}
  };
}

function drawFallbackNotice(canvas) {
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, rect.width, rect.height);
  ctx.fillStyle = "rgba(2, 8, 17, 0.92)";
  ctx.fillRect(0, 0, rect.width, rect.height);
  ctx.fillStyle = "#dff8ff";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WebGL não carregou o modelo 3D neste navegador.", rect.width / 2, rect.height / 2);
}
