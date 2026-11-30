import * as THREE from '../vendor/three.module.min.js';

/* A live, lit 3D dumbbell for the hero — built from primitives, no assets. */
export function initHero3D(container, options = {}) {
  if (!container) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const width = container.clientWidth || 520;
  const height = container.clientHeight || 520;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (error) {
    return;
  }
  if (!renderer.getContext()) return;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0, 0.4, 8.2);

  /* ---- studio environment so the chrome actually reflects something ---- */
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 1024;
  envCanvas.height = 512;
  const ctx = envCanvas.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 0, 512);
  base.addColorStop(0, '#3a4150');
  base.addColorStop(0.45, '#14161c');
  base.addColorStop(1, '#050506');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(140, 0, 90, 260);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(720, 20, 46, 200);
  ctx.fillStyle = 'rgba(255,120,60,0.85)';
  ctx.beginPath();
  ctx.ellipse(880, 330, 120, 90, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,160,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(250, 400, 150, 70, 0, 0, Math.PI * 2);
  ctx.fill();

  const envTexture = new THREE.CanvasTexture(envCanvas);
  envTexture.mapping = THREE.EquirectangularReflectionMapping;
  envTexture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  scene.environment = pmrem.fromEquirectangular(envTexture).texture;
  envTexture.dispose();
  pmrem.dispose();

  /* ---- materials ---- */
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dde6, metalness: 1, roughness: 0.16 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2b2f37, metalness: 0.9, roughness: 0.3 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x14161a, metalness: 0.2, roughness: 0.75 });
  const accent = new THREE.MeshStandardMaterial({
    color: 0xff5a1f, metalness: 0.65, roughness: 0.28,
    emissive: new THREE.Color(0x541a05), emissiveIntensity: 0.55,
  });

  const group = new THREE.Group();
  group.rotation.set(0.18, -0.5, -0.12);
  scene.add(group);

  /* bar */
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.4, 40), chrome);
  bar.rotation.z = Math.PI / 2;
  group.add(bar);

  /* knurled centre sleeve */
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.3, 32), darkSteel);
  sleeve.rotation.z = Math.PI / 2;
  group.add(sleeve);

  /* plates + collars on both sides */
  const plateSpecs = [
    [0.96, 0.3, 1.62],
    [0.74, 0.24, 1.99],
  ];
  const collarSpecs = [2.2];
  [-1, 1].forEach((side) => {
    plateSpecs.forEach(([radius, depth, offset]) => {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 48), chrome);
      plate.rotation.z = Math.PI / 2;
      plate.position.x = side * offset;
      plate.scale.set(1, 1, 0.98);
      group.add(plate);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.42, radius * 0.42, depth + 0.02, 32), darkSteel);
      hub.rotation.z = Math.PI / 2;
      hub.position.x = side * offset;
      group.add(hub);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.72, 0.012, 8, 60), accent);
      ring.position.x = side * (offset + depth / 2 + 0.001);
      ring.rotation.y = Math.PI / 2;
      group.add(ring);
    });
    collarSpecs.forEach((offset) => {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 24), accent);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = side * offset;
      group.add(collar);
    });
  });

  /* orbiting rings for depth */
  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(2.75, 0.008, 8, 120),
    new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.4 })
  );
  ringA.rotation.set(1.35, 0.2, 0.5);
  scene.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(3.25, 0.005, 8, 120),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 })
  );
  ringB.rotation.set(1.1, -0.35, -0.3);
  scene.add(ringB);

  /* chalk dust */
  const dustGeo = new THREE.BufferGeometry();
  const dustCount = 90;
  const positions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xffb896, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false })
  );
  scene.add(dust);

  /* lights */
  scene.add(new THREE.AmbientLight(0x8891a3, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 3.1);
  key.position.set(4, 6, 6);
  scene.add(key);
  const warm = new THREE.PointLight(0xff5a1f, 60, 22, 2);
  warm.position.set(-4.5, -1.5, 3.5);
  scene.add(warm);
  const cool = new THREE.PointLight(0x6f8dff, 35, 24, 2);
  cool.position.set(5, 2.5, -5);
  scene.add(cool);
  const rim = new THREE.DirectionalLight(0xffd5bd, 1.4);
  rim.position.set(-2, 4, -6);
  scene.add(rim);

  /* pointer parallax */
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointerMove = (event) => {
    const rect = container.getBoundingClientRect();
    pointer.tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    pointer.ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const clock = new THREE.Clock();
  let frame = 0;

  function render() {
    frame = requestAnimationFrame(render);
    const t = clock.getElapsedTime();
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    const motion = reduceMotion ? 0 : 1;
    group.rotation.y = -0.5 + Math.sin(t * 0.28) * 0.32 * motion + pointer.x * 0.45;
    group.rotation.x = 0.18 + Math.sin(t * 0.42) * 0.08 * motion - pointer.y * 0.24;
    group.rotation.z = -0.12 + Math.sin(t * 0.2) * 0.05 * motion;
    group.position.y = Math.sin(t * 0.7) * 0.07 * motion;

    ringA.rotation.z = t * 0.12 * motion;
    ringB.rotation.z = -t * 0.08 * motion;
    dust.rotation.y = t * 0.03 * motion;

    renderer.render(scene, camera);
  }
  render();

  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(container);
  } else {
    window.addEventListener('resize', resize);
  }

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
    } else {
      clock.getDelta();
      render();
    }
  };
  document.addEventListener('visibilitychange', onVisibility);

  if (options.reducedMotion) {
    cancelAnimationFrame(frame);
    renderer.render(scene, camera);
  }
}
