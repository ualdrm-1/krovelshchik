import * as THREE from "../vendor/three.module.min.js";

function makeSurfaceTexture(kind) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  let seed = 81421;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const grain = Array.from({ length: size }, random);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const wave = Math.sin(y * 2 * Math.PI / size) + .4 * Math.sin(y * 4 * Math.PI / size + x * .08);
      const line = grain[(x + Math.round(wave * 4) + size) % size] - .5;
      let intensity = 232 + (random() - .5) * 13;
      if (kind === "wood") intensity += line * 37 + Math.sin(x * .55 + wave) * 9;
      if (kind === "stone") intensity += random() < .04 ? -23 : Math.sin(x * .21 + y * .31) * 3;
      if (kind === "grass") intensity += (random() - .5) * 34 + wave * 5;
      const offset = (y * size + x) * 4;
      data[offset] = data[offset + 1] = data[offset + 2] = Math.min(255, intensity);
      data[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function makeSky() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const sky = context.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, "#637d9a");
  sky.addColorStop(.38, "#b1c4d1");
  sky.addColorStop(.52, "#f0d4b5");
  sky.addColorStop(.56, "#788171");
  sky.addColorStop(1, "#393b35");
  context.fillStyle = sky;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWebGLHouse(canvas, geometry, colors, useSoftware) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const stage = new THREE.Group();
  const camera = new THREE.OrthographicCamera();
  scene.add(stage);
  const sky = makeSky();
  scene.environment = sky;
  const textures = {
    wood: makeSurfaceTexture("wood"),
    stone: makeSurfaceTexture("stone"),
    grass: makeSurfaceTexture("grass"),
  };
  const materials = Object.fromEntries(Object.entries(colors).map(([name, color]) => {
    const glass = name.startsWith("glass");
    const map = name.startsWith("timber") ? textures.wood
      : name.startsWith("concrete") || name === "plaster" ? textures.stone
        : name === "ground" || name === "soil" ? textures.grass : null;
    const metal = name === "metal" || name.startsWith("roof") ? .48 : 0;
    const roughness = glass ? .19 : metal ? .37 : .83;
    return [name, new THREE.MeshStandardMaterial({ color, map, metalness: glass ? .48 : metal, roughness })];
  }));
  const daylightGlass = new THREE.Color(0x637e89);
  const eveningGlass = new THREE.Color(0xfbbc72);
  materials.glassWarm.emissive.setHex(0xff9b42);
  materials.lamp.emissive.setHex(0xffa54b);

  const layers = geometry.map(parts => {
    const layer = new THREE.Group();
    for (const part of parts) {
      const shape = part.kind === "box"
        ? new THREE.BoxGeometry(part.width, part.height, part.depth)
        : new THREE.CylinderGeometry(part.top, part.bottom, part.height, part.sides);
      if (part.kind === "box" && materials[part.finish].map) {
        const { width, height, depth } = part;
        const uv = shape.attributes.uv;
        const faceSizes = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]];
        for (const [face, [u, v]] of faceSizes.entries()) {
          for (let index = face * 4; index < face * 4 + 4; index++) uv.setXY(index, uv.getX(index) * u, uv.getY(index) * v);
        }
      }
      const mesh = new THREE.Mesh(shape, materials[part.finish]);
      mesh.position.set(part.x, part.y, part.z);
      mesh.rotation.y = part.yaw || 0;
      mesh.castShadow = part.height > .09;
      mesh.receiveShadow = true;
      layer.add(mesh);
    }
    stage.add(layer);
    return layer;
  });

  const dome = new THREE.HemisphereLight(0xe4eeff, 0x9b775d, 1.9);
  scene.add(dome);
  const key = new THREE.DirectionalLight(0xffe4bd, 3.15);
  key.position.set(-6, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  key.shadow.camera.far = 28;
  key.shadow.normalBias = .038;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x9bbcff, 1.3);
  fill.position.set(7, 6, -9);
  scene.add(fill);
  const patioLights = [-2.73, 4.76].map(x => {
    const light = new THREE.PointLight(0xffb865, 0, 3.6, 2);
    light.position.set(x, 2.13, 1.72);
    layers[1].add(light);
    return light;
  });

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .23 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -.52;
  shadow.receiveShadow = true;
  scene.add(shadow);

  canvas.addEventListener("webglcontextlost", () => {
    useSoftware();
    scene.traverse(object => object.geometry?.dispose());
    key.shadow.dispose();
    shadow.material.dispose();
    for (const material of Object.values(materials)) material.dispose();
    for (const texture of Object.values(textures)) texture.dispose();
    sky.dispose();
    renderer.dispose();
  }, { once: true });

  return {
    resize(width, height) {
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
      if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
      if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
        renderer.setSize(width, height, false);
      }
    },
    draw({ yaw, spread, vertical, aspect, cameraY, targetY, eye, night = 0 }) {
      dome.intensity = 1.9 - night * 1.12;
      key.intensity = 3.15 - night * 2.86;
      fill.intensity = 1.3 + night * .17;
      scene.environmentIntensity = .55 - night * .22;
      materials.glassWarm.color.copy(daylightGlass).lerp(eveningGlass, night);
      materials.glassWarm.emissiveIntensity = night * .9;
      materials.lamp.emissiveIntensity = .05 + night * 2.25;
      shadow.material.opacity = .23 - night * .14;
      for (const lamp of patioLights) lamp.intensity = night * 4.45;
      stage.rotation.y = yaw;
      layers[1].position.y = 1.27 * spread;
      layers[2].position.y = 3.35 * spread;
      camera.left = -vertical * aspect / 2;
      camera.right = vertical * aspect / 2;
      camera.top = vertical / 2;
      camera.bottom = -vertical / 2;
      camera.position.set(eye[0], cameraY, eye[1]);
      camera.lookAt(0, targetY, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
  };
}
