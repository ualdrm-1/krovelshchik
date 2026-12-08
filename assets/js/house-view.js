"use strict";

function makeHouseMesh(part) {
  const { x, y, z, height } = part;
  const half = height / 2;
  if (part.kind === "box") {
    const w = part.width / 2;
    const d = part.depth / 2;
    const vertices = [
      [-w, -half, -d], [w, -half, -d], [w, half, -d], [-w, half, -d],
      [-w, -half, d], [w, -half, d], [w, half, d], [-w, half, d],
    ].map(([vx, vy, vz]) => [x + vx, y + vy, z + vz]);
    const faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2], [0, 1, 5, 4]];
    return { vertices, faces };
  }

  const { sides, yaw, top, bottom } = part;
  const ring = (radius, elevation) => Array.from({ length: sides }, (_, i) => {
    const angle = i * 2 * Math.PI / sides + yaw;
    return [x + radius * Math.cos(angle), y + elevation, z + radius * Math.sin(angle)];
  });
  const vertices = [...ring(bottom, -half), ...ring(top, half)];
  const faces = [];
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    faces.push(top === 0 ? [i, i + sides, next] : [i, i + sides, next + sides, next]);
  }
  faces.push(Array.from({ length: sides }, (_, i) => i));
  if (top > 0) faces.push(Array.from({ length: sides }, (_, i) => sides * 2 - i - 1));
  return { vertices, faces };
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unit(v) {
  const length = Math.hypot(...v);
  return v.map(value => value / length);
}

function createSoftwareHouse(canvas) {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return null;

  const meshes = houseLayers.map(parts => parts.map(part => {
    const shape = makeHouseMesh(part);
    return { ...shape, color: houseColors[part.finish], finish: part.finish };
  }));
  const light = unit([-.54, .83, .59]);
  let frame, pixels, depths;
  let width = 0;
  let height = 0;

  function triangle(a, b, c, color) {
    const minX = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
    const maxX = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const minY = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
    const maxY = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(denominator) < .001) return;

    const dxA = (b[1] - c[1]) / denominator;
    const dyA = (c[0] - b[0]) / denominator;
    const dxB = (c[1] - a[1]) / denominator;
    const dyB = (a[0] - c[0]) / denominator;
    const x0 = minX + .5 - c[0];
    for (let y = minY; y <= maxY; y++) {
      const row = y * width;
      const y0 = y + .5 - c[1];
      let wa = dxA * x0 + dyA * y0;
      let wb = dxB * x0 + dyB * y0;
      for (let x = minX; x <= maxX; x++, wa += dxA, wb += dxB) {
        const wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const depth = wa * a[2] + wb * b[2] + wc * c[2];
        const index = row + x;
        if (depth <= depths[index]) continue;
        depths[index] = depth;
        pixels[index] = color;
      }
    }
  }

  function shade(mesh, normal, night) {
    const windowPane = mesh.finish === "glassWarm";
    const lamp = mesh.finish === "lamp";
    const warm = (lamp ? .85 : windowPane ? .92 : 0) * night;
    const color = windowPane ? 0x637e89 : mesh.color;
    const brightness = (.67 + .31 * Math.max(0, dot(normal, light)) + .09 * normal[1]) * (1 - night * .43);
    const red = Math.min(255, ((color >> 16) & 255) * brightness + 10 + warm * 199 - night * 5);
    const green = Math.min(255, ((color >> 8) & 255) * brightness + 10 + warm * 116);
    const blue = Math.min(255, (color & 255) * brightness + 13 + night * 16 + warm * 43);
    return (255 << 24) | (blue << 16) | (green << 8) | red;
  }

  return {
    resize(cssWidth, cssHeight, moving = false) {
      const ratio = window.devicePixelRatio || 1;
      const budget = moving ? 1320000 : 3080000;
      const density = moving ? Math.min(1.8, Math.max(1.35, ratio)) : Math.min(3, Math.max(2, ratio * 1.15));
      const scale = Math.min(density, Math.sqrt(budget / (cssWidth * cssHeight)));
      width = Math.max(1, Math.round(cssWidth * scale));
      height = Math.max(1, Math.round(cssHeight * scale));
      if (frame && canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      frame = context.createImageData(width, height);
      pixels = new Uint32Array(frame.data.buffer);
      depths = new Float32Array(width * height);
    },
    draw({ yaw, spread, vertical, cameraY, targetY, eye, night = 0, offsets = [0, 1.27 * spread, 3.35 * spread] }) {
      const back = unit([eye[0], cameraY - targetY, eye[1]]);
      const right = unit(cross([0, 1, 0], back));
      const up = cross(back, right);
      const scale = height / vertical;
      const sine = Math.sin(yaw);
      const cosine = Math.cos(yaw);
      pixels.fill(0);
      depths.fill(-Infinity);

      for (const [layer, parts] of meshes.entries()) {
        for (const mesh of parts) {
          const positions = mesh.vertices.map(([x, y, z]) => [
            x * cosine + z * sine, y + offsets[layer] - targetY, z * cosine - x * sine,
          ]);
          const projected = positions.map(point => [
            width / 2 + dot(point, right) * scale,
            height / 2 - dot(point, up) * scale,
            dot(point, back),
          ]);

          for (const face of mesh.faces) {
            const [a, b, c] = face.map(index => positions[index]);
            const normal = unit(cross(b.map((value, i) => value - a[i]), c.map((value, i) => value - a[i])));
            if (!(dot(normal, back) > 0)) continue;

            const color = shade(mesh, normal, night);
            for (let i = 1; i < face.length - 1; i++) {
              triangle(projected[face[0]], projected[face[i]], projected[face[i + 1]], color);
            }
          }
        }
      }
      context.putImageData(frame, 0, 0);
      const shadowX = width / 2 + scale * .22;
      const shadowY = height / 2 + (targetY + .54) * up[1] * scale;
      context.save();
      context.globalCompositeOperation = "destination-over";
      context.translate(shadowX, shadowY);
      context.scale(1, .54);
      const shadow = context.createRadialGradient(0, 0, scale * 3.2, 0, 0, scale * 8.1);
      shadow.addColorStop(0, "rgba(0, 0, 0, .38)");
      shadow.addColorStop(1, "rgba(0, 0, 0, 0)");
      context.fillStyle = shadow;
      context.fillRect(-scale * 9, -scale * 9, scale * 18, scale * 18);
      context.restore();
    },
  };
}

function setupHouseViewer() {
  const view = document.querySelector("[data-model-view]");
  const surface = view.querySelector(".studio__render");
  const poster = view.querySelector(".studio__poster");
  const controls = view.querySelector(".studio__controls");
  const modes = document.querySelector(".model-modes");
  const lighting = document.querySelector(".model-modes--light");
  const studio = view.closest(".studio");
  const annotations = view.querySelector(".studio__annotations");
  const layerPins = [
    { element: annotations.querySelector('[data-model-layer="roof"]'), point: [4.8, 3.7, -.55], lift: 3.35 },
    { element: annotations.querySelector('[data-model-layer="walls"]'), point: [.12, 1.9, 1.45], lift: 1.27 },
    { element: annotations.querySelector('[data-model-layer="base"]'), point: [3.5, .39, 2.95], lift: 0 },
  ];
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0;
  let height = 0;
  let yaw = -.18;
  let targetYaw = yaw;
  let level = .53;
  let targetLevel = level;
  let spread = 0;
  let targetSpread = spread;
  let night = 0;
  let targetNight = night;
  let frame = 0;
  let last = 0;
  let drag = null;
  let engine;
  let moving = false;

  function positionAnnotations(camera) {
    annotations.hidden = spread < .6;
    if (annotations.hidden) return;
    const { cameraY, targetY, eye, vertical } = camera;
    const back = unit([eye[0], cameraY - targetY, eye[1]]);
    const right = unit(cross([0, 1, 0], back));
    const up = cross(back, right);
    const cosine = Math.cos(yaw);
    const sine = Math.sin(yaw);
    const scale = height / vertical;

    for (const { element, lift, point: [x, y, z] } of layerPins) {
      const rotated = [x * cosine + z * sine, y + lift * spread - targetY, z * cosine - x * sine];
      const left = width / 2 + dot(rotated, right) * scale;
      const top = height / 2 - dot(rotated, up) * scale;
      element.style.transform = `translate(${left}px, ${top}px)`;
      element.toggleAttribute("data-flip", left > width - 122);
    }
  }

  function draw(time) {
    frame = 0;
    if (!engine || width === 0 || height === 0) return;

    const elapsed = Math.max(.016, Math.min(.05, (time - last) / 1000));
    last = time;
    const step = motion.matches || drag ? 1 : 1 - Math.exp(-12 * elapsed);
    yaw += (targetYaw - yaw) * step;
    level += (targetLevel - level) * step;
    spread += (targetSpread - spread) * step;
    night += (targetNight - night) * step;
    const changing = Math.abs(yaw - targetYaw) + Math.abs(level - targetLevel)
      + Math.abs(spread - targetSpread) + Math.abs(night - targetNight) > .001;
    const useMotionResolution = changing || Boolean(drag);
    if (moving !== useMotionResolution) {
      moving = useMotionResolution;
      engine.resize(width, height, moving);
    }
    const aspect = width / height;
    const vertical = Math.max(11.55, 18.25 / aspect) + spread * 1.1;
    const distance = 15.6;
    const eye = [distance * Math.sin(.55), distance * Math.cos(.55)];
    const cameraY = distance * Math.tan(level) + spread * .86;
    const camera = { yaw, spread, vertical, aspect, cameraY, targetY: .96 + spread * 1.47, eye, night };
    engine.draw(camera);
    positionAnnotations(camera);

    if (changing) requestFrame();
  }

  function requestFrame() {
    if (!frame) frame = window.requestAnimationFrame(draw);
  }

  function resize() {
    width = surface.clientWidth;
    height = surface.clientHeight;
    if (!engine || !width || !height) return;
    engine.resize(width, height, moving);
    requestFrame();
  }

  function useEngine(canvas, renderer) {
    canvas.setAttribute("aria-hidden", "true");
    engine = renderer;
    surface.replaceChildren(canvas);
    surface.hidden = false;
    poster.hidden = true;
    modes.hidden = false;
    lighting.hidden = false;
    controls.hidden = false;
    resize();
  }

  function useSoftware() {
    const canvas = document.createElement("canvas");
    const renderer = createSoftwareHouse(canvas);
    if (renderer) useEngine(canvas, renderer);
  }

  async function start() {
    useSoftware();
    if (location.protocol === "file:" || !("WebGL2RenderingContext" in window)) return;
    try {
      const { createWebGLHouse } = await import("./house-model.js");
      const canvas = document.createElement("canvas");
      const renderer = createWebGLHouse(canvas, houseLayers, houseColors, useSoftware);
      if (drag) {
        surface.addEventListener("lostpointercapture", () => useEngine(canvas, renderer), { once: true });
      } else {
        useEngine(canvas, renderer);
      }
    } catch {
      // The JavaScript renderer is already drawing the same 3D scene.
    }
  }

  for (const button of modes.querySelectorAll("[data-model-mode]")) {
    button.addEventListener("click", () => {
      targetSpread = Number(button.dataset.modelMode === "layers");
      for (const mode of modes.querySelectorAll("button")) mode.setAttribute("aria-pressed", String(mode === button));
      requestFrame();
    });
  }
  const lightingButtons = [...lighting.querySelectorAll("[data-model-light]")];
  for (const button of lightingButtons) {
    button.addEventListener("click", () => {
      targetNight = Number(button.dataset.modelLight === "night");
      studio.toggleAttribute("data-evening", targetNight === 1);
      for (const option of lightingButtons) option.setAttribute("aria-pressed", String(option === button));
      requestFrame();
    });
  }
  for (const button of controls.querySelectorAll("[data-model-turn]")) {
    button.addEventListener("click", () => {
      targetYaw += Number(button.dataset.modelTurn) * Math.PI / 5;
      requestFrame();
    });
  }

  surface.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    surface.setPointerCapture(event.pointerId);
    drag = { x: event.clientX, y: event.clientY, yaw, level };
  });
  surface.addEventListener("pointermove", event => {
    if (!drag || !event.isPrimary) return;
    targetYaw = drag.yaw + (event.clientX - drag.x) * .009;
    if (event.pointerType === "mouse") {
      targetLevel = Math.max(.12, Math.min(.86, drag.level - (event.clientY - drag.y) * .004));
    }
    requestFrame();
  });
  surface.addEventListener("lostpointercapture", () => {
    drag = null;
    requestFrame();
  });
  motion.addEventListener("change", requestFrame);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(surface);

  if (!("IntersectionObserver" in window)) {
    start();
    return;
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    start();
  }, { rootMargin: "330px 0px" });
  observer.observe(view);
}

setupHouseViewer();
