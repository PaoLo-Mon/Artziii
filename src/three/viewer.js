export async function createThreeViewer(box, buffer, ext, accent, isCurrent = () => true) {
  const THREE = await import("three");
  let object;

  if (ext === "stl") {
    const { STLLoader } = await import("three/addons/loaders/STLLoader.js");
    const geometry = new STLLoader().parse(buffer);
    geometry.computeVertexNormals();
    object = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(accent).lerp(new THREE.Color("#fff"), 0.3),
        roughness: 0.45,
        metalness: 0.1,
      }),
    );
  } else if (ext === "3mf") {
    const { ThreeMFLoader } = await import("three/addons/loaders/3MFLoader.js");
    object = new ThreeMFLoader().parse(buffer);
  } else {
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    object = (await new GLTFLoader().parseAsync(buffer, "")).scene;
  }

  if (!isCurrent()) return null;
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
  if (!isCurrent()) return null;
  return buildViewer(THREE, OrbitControls, box, object, ext);
}

function buildViewer(THREE, Orbit, box, object, ext) {
  box.replaceChildren();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
  box.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0.5, 4.6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x886677, 1.2));

  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const pivot = new THREE.Group();
  pivot.add(object);
  scene.add(pivot);
  if (ext === "stl" || ext === "3mf") object.rotation.x = -Math.PI / 2;
  pivot.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  object.position.sub(center);
  pivot.scale.setScalar(2.2 / (Math.max(size.x, size.y, size.z) || 1));

  const controls = new Orbit(camera, renderer.domElement);
  Object.assign(controls, {
    enableDamping: true,
    enablePan: false,
    enableZoom: true,
    autoRotate: false,
  });
  const originalCameraPosition = camera.position.clone();
  let resetTimer = 0;
  const resetView = () => {
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      camera.position.copy(originalCameraPosition);
      controls.target.set(0, 0, 0);
      camera.zoom = 1;
      camera.updateProjectionMatrix();
      controls.update();
    }, 220);
  };
  controls.addEventListener("end", resetView);

  const fit = () => {
    const width = box.clientWidth || 1;
    const height = box.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(box);
  fit();

  let animationFrame;
  const render = () => {
    animationFrame = requestAnimationFrame(render);
    controls.update();
    renderer.render(scene, camera);
  };
  render();

  return {
    dispose() {
      cancelAnimationFrame(animationFrame);
      clearTimeout(resetTimer);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
