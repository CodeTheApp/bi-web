import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { design, mulberry, SHAPES, type TileDesign } from "@/shared/lib/cobogo";

export type CobogoStage = {
  progress: number;
  setPhoto: (photo?: string) => void;
  destroy: () => void;
};

type Tile = {
  mesh: THREE.Mesh;
  front: THREE.MeshPhysicalMaterial;
  x: number;
  y: number;
  column: number;
  row: number;
  order: number;
  intro: number;
  wobble: number;
  light: number;
  flip: number;
  vanish: number;
  hold: number;
};

/** As peças cerâmicas do hero original viram em ondas e revelam a foto do projeto. */
export function cobogo(el: HTMLElement, hero: HTMLElement): CobogoStage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  renderer.setClearColor(0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();

  const mouse = new THREE.Vector2();
  const mouseSmooth = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const started = performance.now();

  let pointer = false;
  let visible = false;
  let disposed = false;
  let frame = 0;
  let introStart: number | undefined;
  let previousTime = 0;
  let distance = 20;
  let cols = 0;
  let rows = 0;
  let width = 0;
  let height = 0;
  let photoRevision = 0;
  let requestedPhoto: string | undefined;
  let photoTexture: THREE.Texture | null = null;
  let tiles: Tile[] = [];

  const photoLoader = new THREE.TextureLoader();
  const textures = new Map<string, THREE.CanvasTexture>();
  const side = new THREE.MeshStandardMaterial({ color: 0x3a1a0c, roughness: 0.7 });
  const back = new THREE.MeshPhysicalMaterial({ color: 0x5d321a, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.35 });
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x120400, roughness: 0.95, transparent: true });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), wallMaterial);
  wall.position.z = -0.12;
  wall.receiveShadow = true;
  const grid = new THREE.Group();

  const keyLight = new THREE.DirectionalLight(0xffd6a0, 1.5);
  keyLight.position.set(-7, 9, 12);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  const torch = new THREE.PointLight(0xf9a226, 0, 10, 1.4);
  torch.position.z = 2.4;
  scene.add(grid, wall, torch, keyLight, new THREE.HemisphereLight(0xffe7cc, 0x2a1209, 0.7));

  const faceTexture = (tile: TileDesign) => {
    const background = tile.alt ? "#F3E6D8" : "#2A1309";
    const foreground = tile.alt && tile.idx < 5 ? "#592D1D" : tile.fg;
    const key = tile.kind + tile.rot + background + foreground;
    const existing = textures.get(key);
    if (existing) return existing;

    const size = 256;
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = textureCanvas.height = size;
    const ctx = textureCanvas.getContext("2d")!;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate((tile.rot * Math.PI) / 2);
    ctx.translate(-size / 2, -size / 2);
    ctx.scale(size / 100, size / 100);
    ctx.fillStyle = foreground;
    ctx.fill(new Path2D(SHAPES[tile.kind]));
    ctx.restore();

    const glaze = ctx.createRadialGradient(size * 0.3, size * 0.25, 0, size * 0.5, size * 0.5, size * 0.8);
    glaze.addColorStop(0, "rgba(255,240,220,.10)");
    glaze.addColorStop(1, "rgba(0,0,0,.10)");
    ctx.fillStyle = glaze;
    ctx.fillRect(0, 0, size, size);
    const rand = mulberry(key.length * 31 + tile.rot);
    for (let k = 0; k < 450; k++) {
      ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.05)";
      ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
    }
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    textures.set(key, texture);
    return texture;
  };

  const clearTiles = () => {
    tiles.forEach(({ mesh, front }) => {
      mesh.geometry.dispose();
      front.dispose();
      grid.remove(mesh);
    });
    tiles = [];
  };

  const projectPhoto = () => {
    const image = photoTexture?.image as HTMLImageElement | undefined;
    if (!image?.width) return;
    const gridRatio = cols / rows;
    const imageRatio = image.width / image.height;
    const scaleU = Math.min(1, gridRatio / imageRatio);
    const scaleV = Math.min(1, imageRatio / gridRatio);
    tiles.forEach(({ mesh, column, row }) => {
      const { position, uv } = mesh.geometry.attributes;
      // RoundedBoxGeometry agrupa as faces; o último sexto forma o verso.
      for (let k = (position.count * 5) / 6; k < position.count; k++) {
        const u = (column + 0.5 - position.getX(k)) / cols;
        const v = (row + 0.5 + position.getY(k)) / rows;
        uv.setXY(k, (1 - scaleU) / 2 + scaleU * u, (1 - scaleV) / 2 + scaleV * v);
      }
      uv.needsUpdate = true;
    });
  };

  const resize = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    clearTiles();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    const compact = width <= 980;
    cols = compact ? 6 : camera.aspect > 1.6 ? 14 : 11;
    rows = Math.ceil(cols / camera.aspect) + 1;
    const pitch = 1.07;
    const totalWidth = cols * pitch;
    const totalHeight = rows * pitch;
    const edge = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    distance = Math.min(totalHeight, totalWidth / camera.aspect) * 0.97 / (2 * edge);
    camera.position.z = distance;
    const shadow = keyLight.shadow.camera;
    shadow.left = -totalWidth / 2 - 2;
    shadow.right = -shadow.left;
    shadow.top = totalHeight / 2 + 2;
    shadow.bottom = -shadow.top;
    shadow.updateProjectionMatrix();

    const base = new RoundedBoxGeometry(1, 1, 0.16, 2, 0.05);
    const { position, uv } = base.attributes;
    for (let k = (position.count * 4) / 6; k < (position.count * 5) / 6; k++) {
      uv.setXY(k, position.getX(k) + 0.5, position.getY(k) + 0.5);
    }
    const halfCol = (cols - 1) / 2;
    const halfRow = (rows - 1) / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const nx = (c + 0.5) / cols;
        const ny = (r + 0.5) / rows;
        // Deixa espaço para título e botões no lado escuro da composição.
        if (compact ? ny < 0.5 : nx < 0.44) continue;
        const light = compact ? THREE.MathUtils.smoothstep(ny, 0.45, 0.8) : THREE.MathUtils.smoothstep(nx, 0.4, 0.78);
        const front = new THREE.MeshPhysicalMaterial({
          map: faceTexture(design(c, rows - 1 - r)),
          roughness: 0.55,
          clearcoat: 0.55,
          clearcoatRoughness: 0.22,
          envMapIntensity: 0.18,
        });
        front.color.setScalar(0.5 + 0.5 * light);
        const mesh = new THREE.Mesh(base.clone(), [side, side, side, side, front, back]);
        mesh.castShadow = mesh.receiveShadow = true;
        const x = (c - halfCol) * pitch;
        const y = (r - halfRow) * pitch;
        mesh.position.set(x, y, 0);
        grid.add(mesh);

        const random = mulberry(c * 131 + r * 7)();
        const spread = Math.hypot((c - halfCol) / cols, (r - halfRow) / rows);
        tiles.push({
          mesh, front, x, y, light, column: c, row: r,
          order: c + (rows - r) * 0.6,
          intro: spread * 1.3 + random * 0.2,
          wobble: random * Math.PI * 2,
          flip: 0, vanish: 0, hold: 0,
        });
      }
    }
    base.dispose();
    projectPhoto();
  };

  const setPhoto = (photo?: string) => {
    if (!photo || photo === requestedPhoto || disposed) return;
    requestedPhoto = photo;
    const revision = ++photoRevision;
    const useTexture = (texture: THREE.Texture | null) => {
      if (disposed || revision !== photoRevision) {
        texture?.dispose();
        return;
      }
      photoTexture?.dispose();
      photoTexture = texture;
      back.map = texture;
      back.color.set(texture ? 0xffffff : 0x5d321a);
      back.needsUpdate = true;
      projectPhoto();
    };
    photoLoader.load(photo, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      useTexture(texture);
    }, undefined, () => useTexture(null));
  };

  const onMove = (event: PointerEvent) => {
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    mouse.set(x * 2 - 1, 1 - y * 2);
    pointer = event.pointerType === "mouse" && (width <= 980 ? y < 0.5 : x > 0.44);
  };
  const onLeave = () => {
    pointer = false;
    mouse.set(0, 0);
  };

  const loop = () => {
    const time = (performance.now() - started) / 1000;
    const dt = Math.min(0.05, time - previousTime);
    previousTime = time;
    const timeSinceIntro = time - (introStart ??= time);
    const flipProgress = THREE.MathUtils.clamp(stage.progress / 0.42, 0, 1);
    const vanishProgress = THREE.MathUtils.clamp((stage.progress - 0.42) / 0.28, 0, 1);
    const flipWave = flipProgress * (cols * 1.6 + rows) - 2;
    const vanishWave = vanishProgress * (cols + rows * 0.6 + 3) - 1.5;

    mouseSmooth.lerp(mouse, 0.05);
    ray.setFromCamera(mouseSmooth, camera);
    ray.ray.intersectPlane(plane, hit);
    torch.position.x += (hit.x - torch.position.x) * 0.12;
    torch.position.y += (hit.y - torch.position.y) * 0.12;
    torch.intensity += ((pointer ? 18 : 0) - torch.intensity) * 0.05;
    wallMaterial.opacity = 0.86 * (1 - THREE.MathUtils.smoothstep(vanishProgress, 0, 0.55));

    tiles.forEach((tile) => {
      const proximity = Math.hypot(tile.x - hit.x, tile.y - hit.y);
      if (pointer && proximity < 1.5) tile.hold = 1.6;
      tile.hold = Math.max(0, tile.hold - dt);
      const target = tile.hold > 0 || flipWave > tile.order ? Math.PI : 0;
      tile.flip += (target - tile.flip) * 0.08;
      tile.vanish += ((vanishWave > tile.order ? 1 : 0) - tile.vanish) * 0.09;

      const entrance = THREE.MathUtils.clamp((timeSinceIntro - tile.intro) / 1.1, 0, 1);
      const unopened = Math.pow(1 - entrance, 4);
      const near = pointer ? Math.max(0, 1 - proximity / 3.2) : 0;
      tile.mesh.rotation.y = tile.flip + unopened * Math.PI * 0.5 + (hit.x - tile.x) * 0.05 * near;
      tile.mesh.rotation.x = unopened * 0.7 - (hit.y - tile.y) * 0.05 * near + Math.sin(time * 0.6 + tile.wobble) * 0.012;
      const scale = (1 - 0.5 * unopened) * (1 - tile.vanish);
      tile.mesh.visible = scale > 0.004;
      tile.mesh.scale.setScalar(Math.max(scale, 0.0001));
      tile.mesh.position.z = Math.sin(tile.flip) * 1.1 + near * 0.18 - unopened * 2.5
        - (1 - tile.light) * 0.35 * (1 - tile.flip / Math.PI) - tile.vanish * 1.2;
    });
    grid.rotation.y = mouseSmooth.x * 0.025 * (1 - flipProgress);
    grid.rotation.x = -mouseSmooth.y * 0.02 * (1 - flipProgress);
    camera.position.z = distance * (1 - flipProgress * 0.08);

    renderer.render(scene, camera);
    canvas.classList.add("ready");
    frame = requestAnimationFrame(loop);
  };

  const syncLoop = () => {
    if (!disposed && visible && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(loop);
      return;
    }
    cancelAnimationFrame(frame);
    frame = 0;
    onLeave();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncLoop();
  });
  const dimensions = new ResizeObserver(resize);
  const onContextLost = () => stage.destroy();

  const stage: CobogoStage = {
    progress: 0,
    setPhoto,
    destroy: () => {
      if (disposed) return;
      disposed = true;
      syncLoop();
      observer.disconnect();
      dimensions.disconnect();
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", syncLoop);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      clearTiles();
      wall.geometry.dispose();
      wallMaterial.dispose();
      side.dispose();
      back.dispose();
      keyLight.shadow.dispose();
      textures.forEach((texture) => texture.dispose());
      photoTexture?.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };

  resize();
  el.appendChild(canvas);
  observer.observe(hero);
  dimensions.observe(el);
  hero.addEventListener("pointermove", onMove, { passive: true });
  hero.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", syncLoop);
  canvas.addEventListener("webglcontextlost", onContextLost);
  return stage;
}
