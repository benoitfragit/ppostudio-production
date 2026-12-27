"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The picture of the booster in 3D: the sky, the sea, the tower, the body, its flame and its smoke. Everything is drawn
// by this file, with three.js (vendor/three.min.js) and no picture or model to load. Metres: x to the tower, y up from
// the arms, z to the camera.

const place = {
  radius: 4.5, // the body
  half: 34, // from the middle of the body to each end
  pins: 23, // from the middle of the body up to the pins that the arms hold
  ground: -78,
  sea: -84,
  hinge: 25, // where the arms turn, on the tower
  tower: 33,
};

const noise = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0, part = 0.5;
  for (int i = 0; i < 6; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; part *= 0.5; }
  return sum;
}`;

const skyShader = `
varying vec3 direction;
uniform vec3 sun;
${noise}
void main() {
  vec3 d = normalize(direction);
  float up = max(d.y, 0.0);
  float toSun = max(dot(d, sun), 0.0);
  float flat_ = pow(max(dot(normalize(d.xz), normalize(sun.xz)) * 0.5 + 0.5, 0.0), 2.0);
  vec3 horizon = mix(vec3(0.13, 0.085, 0.13), vec3(0.95, 0.27, 0.055), flat_);
  vec3 middle = mix(vec3(0.05, 0.055, 0.13), vec3(0.27, 0.085, 0.095), flat_);
  vec3 top = vec3(0.010, 0.022, 0.068);
  vec3 colour = mix(horizon, middle, smoothstep(0.0, 0.17, up));
  colour = mix(colour, top, smoothstep(0.1, 0.62, up));
  colour += vec3(1.2, 0.42, 0.08) * pow(toSun, 18.0) * 0.45;
  colour += vec3(2.2, 1.2, 0.5) * pow(toSun, 160.0);
  // Two layers of clouds, lit from below by the sun.
  vec2 far = d.xz / (up + 0.10);
  float high = smoothstep(0.50, 0.86, fbm(far * vec2(0.55, 1.5) + 3.7));
  float low = smoothstep(0.52, 0.78, fbm(far * vec2(0.9, 2.6) + 11.0));
  float seen = smoothstep(0.012, 0.10, up);
  vec3 lit = mix(vec3(0.13, 0.07, 0.11), vec3(1.5, 0.40, 0.12), pow(flat_, 1.8));
  colour = mix(colour, mix(lit, colour, 0.35), high * 0.65 * seen);
  float edge = smoothstep(0.52, 0.60, fbm(far * vec2(0.9, 2.6) + 11.0)) - smoothstep(0.62, 0.80, fbm(far * vec2(0.9, 2.6) + 11.0));
  vec3 dark = mix(vec3(0.03, 0.03, 0.06), vec3(0.15, 0.055, 0.07), flat_);
  colour = mix(colour, dark + lit * edge * 0.55, low * 0.72 * seen);
  float star = pow(hash(floor(d.xz / (up + 0.4) * 260.0)), 400.0) * smoothstep(0.45, 0.9, up);
  colour += star * 0.7;
  float disc = smoothstep(0.99945, 0.99962, dot(d, sun));
  colour = mix(colour, vec3(14.0, 9.0, 4.6), disc * (1.0 - 0.6 * low * seen));
  if (d.y < 0.0) colour = mix(colour, vec3(0.02, 0.035, 0.055), smoothstep(0.0, 0.12, -d.y));
  gl_FragColor = vec4(colour, 1.0);
}`;

const seaShader = `
varying vec3 world;
uniform float time;
uniform vec3 sun, flame, flameColour;
uniform samplerCube sky;
${noise}
vec2 slope(vec2 p, float far) {
  vec2 sum = vec2(0.0);
  float size = 0.020, strength = 0.42;
  for (int i = 0; i < 4; i++) {
    float fade = 1.0 / (1.0 + far * size * 0.012);
    vec2 q = p * size + vec2(time * 0.09, time * 0.06) * (1.0 + float(i));
    float a = noise(q);
    sum += strength * fade * vec2(noise(q + vec2(0.15, 0.0)) - a, noise(q + vec2(0.0, 0.15)) - a);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p; size *= 2.7; strength *= 0.85;
  }
  return sum * 2.4;
}
void main() {
  vec3 toEye = cameraPosition - world;
  float far = length(toEye);
  vec3 view = toEye / far;
  vec2 wave = slope(world.xz, far);
  vec3 normal = normalize(vec3(-wave.x, 1.0, -wave.y));
  float fresnel = 0.03 + 0.97 * pow(1.0 - max(dot(normal, view), 0.0), 5.0);
  vec3 ray = reflect(-view, normal); ray.y = abs(ray.y) + 0.01;
  vec3 colour = mix(vec3(0.008, 0.026, 0.040), textureCube(sky, ray).rgb, clamp(fresnel, 0.0, 0.85));
  vec3 middle = normalize(view + sun);
  float glitter = pow(max(dot(normal, middle), 0.0), 380.0);
  colour += vec3(3.2, 1.7, 0.75) * glitter * 2.2;
  vec3 toFlame = flame - world;
  float near = dot(toFlame, toFlame);
  colour += flameColour * 260.0 / (near + 900.0) * (0.25 + 6.0 * pow(max(dot(normal, normalize(view + normalize(toFlame))), 0.0), 40.0));
  vec3 haze = textureCube(sky, normalize(vec3(-view.x, 0.012, -view.z))).rgb;
  colour = mix(colour, haze, 1.0 - exp(-far * far * 0.000000012));
  gl_FragColor = vec4(colour, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** A number that is always the same for the same place: scattered, never random. */
const scatter = (i, step = 0.618034) => (i * step + 0.5) % 1;
const mix = (a, b, part) => a + (b - a) * part;
const smooth = (x) => {
  const y = Math.min(1, Math.max(0, x));
  return y * y * (3 - 2 * y);
};

/** A picture painted once, by paint(pen, size). */
function painted(width, height, paint, colour = false) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, height];
  paint(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** Many soft pictures that always face the camera, in one draw: clouds, smoke, lamps. */
class Puffs {
  constructor(count, map, bright = false) {
    const shape = new THREE.InstancedBufferGeometry();
    const corners = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
    shape.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
    shape.setIndex([0, 1, 2, 0, 2, 3]);
    this.spot = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4); // x, y, z, size
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(4 * count), 4);
    this.turn = new THREE.InstancedBufferAttribute(new Float32Array(2 * count), 2); // angle, flatness
    shape.setAttribute("spot", this.spot);
    shape.setAttribute("tint", this.tint);
    shape.setAttribute("turn", this.turn);
    shape.instanceCount = count;
    this.count = count;
    this.mesh = new THREE.Mesh(
      shape,
      new THREE.ShaderMaterial({
        uniforms: { map: { value: map } },
        transparent: true,
        depthWrite: false,
        blending: bright ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `
          attribute vec4 spot, tint; attribute vec2 turn; varying vec4 shade; varying vec2 at;
          void main() {
            float c = cos(turn.x), s = sin(turn.x);
            at = position.xy * 0.5 + 0.5; shade = tint;
            vec2 corner = mat2(c, s, -s, c) * position.xy * spot.w; corner.y *= turn.y;
            vec4 seen = viewMatrix * vec4(spot.xyz, 1.0);
            seen.xy += corner;
            shade.a *= smoothstep(6.0, 60.0, -seen.z);
            gl_Position = projectionMatrix * seen;
          }`,
        fragmentShader: `
          uniform sampler2D map; varying vec4 shade; varying vec2 at;
          void main() {
            vec4 seen = texture2D(map, at);
            gl_FragColor = vec4(shade.rgb * seen.rgb, shade.a * seen.a);
            if (gl_FragColor.a < 0.004) discard;
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.frustumCulled = false;
  }
  set(i, x, y, z, size, r, g, b, a, angle = 0, flat = 1) {
    this.spot.setXYZW(i, x, y, z, size);
    this.tint.setXYZW(i, r, g, b, a);
    this.turn.setXY(i, angle, flat);
  }
  sent() {
    this.spot.needsUpdate = this.tint.needsUpdate = this.turn.needsUpdate = true;
  }
}

class BoosterScene {
  constructor(canvas, { calm = false } = {}) {
    this.calm = calm;
    this.canvas = canvas;
    const phone = matchMedia("(pointer: coarse)").matches;
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.sharp = Math.min(devicePixelRatio || 1, phone ? 1.6 : 2);
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 0.92;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 4, 90000);
    this.sun = new THREE.Vector3(-0.36, 0.062, -0.93).normalize();
    this.eye = new THREE.Vector3();
    this.aim = new THREE.Vector3();
    this.shake = 0;
    this.soft = painted(128, 128, (pen, w) => {
      const light = pen.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      light.addColorStop(0, "rgba(255,255,255,1)");
      light.addColorStop(0.25, "rgba(255,255,255,.42)");
      light.addColorStop(0.55, "rgba(255,255,255,.1)");
      light.addColorStop(1, "rgba(255,255,255,0)");
      pen.fillStyle = light;
      pen.fillRect(0, 0, w, w);
    });
    this.wool = painted(256, 256, (pen, w) => {
      for (let i = 0; i < 90; i++) {
        const angle = 6.283 * scatter(i);
        const out = 0.3 * w * Math.sqrt(scatter(i, 0.7548));
        const [x, y] = [w / 2 + out * Math.cos(angle), w / 2 + out * Math.sin(angle)];
        const size = w * (0.06 + 0.13 * scatter(i, 0.5698));
        const puff = pen.createRadialGradient(x, y, 0, x, y, size);
        const tone = Math.round(mix(255, 190, y / w));
        puff.addColorStop(0, `rgba(${tone},${tone},${tone},.24)`);
        puff.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
        pen.fillStyle = puff;
        pen.fillRect(0, 0, w, w);
      }
    });
    this.sky();
    this.lights();
    this.land();
    this.tower();
    this.body();
    this.fire();
    this.clouds();
    this.particles = [];
    this.smoke = new Puffs(320, this.wool);
    this.sparks = new Puffs(120, this.soft, true);
    this.smoke.mesh.renderOrder = 4;
    this.sparks.mesh.renderOrder = 6;
    this.scene.add(this.smoke.mesh, this.sparks.mesh);
    this.reset();
  }

  add(shape, material, x = 0, y = 0, z = 0, parent = this.scene) {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  sky() {
    const shell = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { sun: { value: this.sun } },
      vertexShader:
        "varying vec3 direction; void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: skyShader,
    });
    // Painted once on the six faces of a cube, then only read.
    const baker = new THREE.Scene();
    baker.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), shell));
    const cube = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const mapping = this.gl.toneMapping;
    this.gl.toneMapping = THREE.NoToneMapping;
    new THREE.CubeCamera(0.1, 100, cube).update(this.gl, baker);
    const filter = new THREE.PMREMGenerator(this.gl);
    this.scene.environment = filter.fromScene(baker).texture;
    this.scene.environmentIntensity = 2.1;
    this.gl.toneMapping = mapping;
    this.cube = cube.texture;
    this.scene.background = cube.texture;
    this.scene.fog = new THREE.FogExp2(0x5a2a22, 0.00018);

    this.seaLight = {
      time: { value: 0 },
      sun: { value: this.sun },
      sky: { value: this.cube },
      flame: { value: new THREE.Vector3(0, -9000, 0) },
      flameColour: { value: new THREE.Vector3() },
    };
    const sea = this.add(
      new THREE.CircleGeometry(80000, 96),
      new THREE.ShaderMaterial({
        uniforms: this.seaLight,
        vertexShader:
          "varying vec3 world; void main() { world = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0); }",
        fragmentShader: seaShader,
      }),
      0,
      place.sea,
    );
    sea.rotation.x = -Math.PI / 2;
  }

  lights() {
    const sun = new THREE.DirectionalLight(0xffa663, 3.4);
    // Lower than the real one, a light would only graze: it is lifted a little, and turned to the side we see.
    sun.position.set(-230, 90, -60);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -150, right: 170, top: 130, bottom: -130, near: 10, far: 620 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.35;
    const fill = new THREE.DirectionalLight(0x7f9ad6, 1.5);
    fill.position.set(120, 90, 200);
    this.glow = new THREE.PointLight(0xff8a42, 0, 420, 1.55);
    this.scene.add(sun, fill, this.glow);
  }

  land() {
    const shape = new THREE.PlaneGeometry(6400, 1500, 200, 60);
    shape.rotateX(-Math.PI / 2);
    const at = shape.attributes.position;
    const tints = [];
    const [grass, scrub, sand, wet, colour] = [0x20271d, 0x39392a, 0x8d7257, 0x4c3f35, 0].map((c) => new THREE.Color(c));
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i);
      const row = (at.getZ(i) + 750) / 1500; // 0 at the sea, 1 behind the camera
      const deep = 1300 * row * row + 90 * row;
      const coast = -205 + 26 * Math.sin(x * 0.006) + 12 * Math.sin(x * 0.021 + 1) + 0.00006 * x * x;
      const z = coast + deep;
      const bump = Math.sin(x * 0.031 + z * 0.02) * Math.sin(z * 0.043 - x * 0.011);
      const pad = smooth((Math.hypot(x - 30, z * 1.2) - 110) / 90);
      const rise = smooth(deep / 26);
      at.setXYZ(i, x, place.sea - 2 + 8 * rise + pad * rise * (0.6 + 1.6 * bump * smooth(deep / 120)), z);
      if (deep < 14) colour.lerpColors(wet, sand, deep / 14);
      else if (deep < 40) colour.lerpColors(sand, scrub, smooth((deep - 14) / 26));
      else colour.lerpColors(scrub, grass, smooth((deep - 40) / 60 + 0.4 * bump));
      const speck = 0.86 + 0.28 * scatter(i, 0.7548);
      tints.push(colour.r * speck, colour.g * speck, colour.b * speck);
    }
    shape.setAttribute("color", new THREE.Float32BufferAttribute(tints, 3));
    shape.computeVertexNormals();
    const land = this.add(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.55 }));
    land.receiveShadow = true;

    const slab = painted(1024, 1024, (pen, w) => {
      pen.fillStyle = "#77706a";
      pen.fillRect(0, 0, w, w);
      for (let i = 0; i < 2600; i++) {
        pen.fillStyle = i % 2 ? "rgba(30,26,24,.07)" : "rgba(220,205,190,.05)";
        const size = 6 + 60 * scatter(i, 0.31);
        pen.fillRect(w * scatter(i), w * scatter(i, 0.7548), size, size * scatter(i, 0.43));
      }
      const burnt = pen.createRadialGradient(w * 0.42, w / 2, 0, w * 0.42, w / 2, w * 0.3);
      burnt.addColorStop(0, "rgba(12,10,10,.92)");
      burnt.addColorStop(0.5, "rgba(20,16,15,.5)");
      burnt.addColorStop(1, "rgba(20,16,15,0)");
      pen.fillStyle = burnt;
      pen.fillRect(0, 0, w, w);
      pen.strokeStyle = "rgba(20,18,18,.55)";
      pen.lineWidth = 3;
      for (let i = 1; i < 9; i++) {
        pen.strokeRect((i * w) / 9, -9, 0.1, w + 18);
        pen.strokeRect(-9, (i * w) / 9, w + 18, 0.1);
      }
      pen.strokeStyle = "rgba(232,190,110,.75)";
      pen.lineWidth = 7;
      pen.strokeRect(w * 0.05, w * 0.05, w * 0.9, w * 0.9);
      pen.beginPath();
      pen.arc(w * 0.42, w / 2, w * 0.17, 0, 7);
      pen.stroke();
    }, true);
    const concrete = new THREE.MeshStandardMaterial({ map: slab, roughness: 0.9, envMapIntensity: 0.7 });
    const pad = this.add(new THREE.BoxGeometry(150, 3, 110), concrete, 12, place.ground - 0.4, 0);
    pad.receiveShadow = true;
    const asphalt = new THREE.MeshStandardMaterial({ color: 0x25262a, roughness: 0.85 });
    this.add(new THREE.BoxGeometry(900, 0.6, 15), asphalt, 536, place.ground - 0.6, 34).receiveShadow = true;
    this.add(new THREE.BoxGeometry(15, 0.6, 700), asphalt, 110, place.ground - 0.55, 392).receiveShadow = true;

    // The tanks, the hangar, the masts.
    const white = new THREE.MeshStandardMaterial({ color: 0xc9c2ba, roughness: 0.45, metalness: 0.35 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x8d8f94, roughness: 0.35, metalness: 0.9 });
    for (let i = 0; i < 9; i++) {
      const high = i % 3 === 1 ? 34 : 26;
      const [x, z] = [118 + 23 * (i % 5) + (i > 4 ? 11 : 0), i > 4 ? -72 : -48];
      const tank = this.add(new THREE.CylinderGeometry(8.4, 8.4, high, 36), i % 2 ? white : steel, x, place.ground + high / 2, z);
      const lid = this.add(new THREE.SphereGeometry(8.4, 32, 10, 0, 6.2832, 0, 1.2), i % 2 ? white : steel, x, place.ground + high - 3, z);
      lid.scale.y = 0.62;
      tank.castShadow = tank.receiveShadow = lid.castShadow = true;
    }
    const dark = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.7, metalness: 0.3 });
    this.add(new THREE.BoxGeometry(96, 34, 44), dark, -250, place.ground + 16, 30);
    this.add(new THREE.BoxGeometry(60, 20, 36), dark, -340, place.ground + 9, 60);
    this.add(new THREE.BoxGeometry(70, 46, 50), dark, 330, place.ground + 22, -20);
    const lit = new THREE.MeshBasicMaterial({ color: 0xffc27a });
    for (let i = 0; i < 12; i++) this.add(new THREE.BoxGeometry(3.4, 2.4, 0.4), lit, -290 + 7.4 * i, place.ground + 22, 52.2);
    this.lamps = [];
    for (let i = 0; i < 20; i++) {
      const [x, z] = i < 12 ? [92 + 30 * i, 24] : [99, 60 + 30 * (i - 12)];
      this.add(new THREE.CylinderGeometry(0.16, 0.24, 11, 6), dark, x, place.ground + 5, z);
      this.lamps.push([x, place.ground + 10.6, z, 7, 1, 0.62, 0.3]);
    }
    for (const [x, z] of [[-70, -52], [-70, 52], [96, -52]]) {
      this.add(new THREE.CylinderGeometry(0.5, 1.2, 62, 8), dark, x, place.ground + 31, z).castShadow = true;
      this.lamps.push([x, place.ground + 62, z, 17, 1, 0.84, 0.62]);
    }
  }

  /** Many beams in one draw. Each goes from a point to another, with its thickness. */
  beams(list, material, parent) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length);
    const helper = new THREE.Object3D();
    const [from, to] = [new THREE.Vector3(), new THREE.Vector3()];
    list.forEach(([a, b, thick], i) => {
      from.set(...a);
      to.set(...b);
      helper.position.lerpVectors(from, to, 0.5);
      helper.up.set(0, 1, 0.001);
      helper.lookAt(to);
      helper.scale.set(thick, thick, from.distanceTo(to));
      helper.updateMatrix();
      mesh.setMatrixAt(i, helper.matrix);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    parent.add(mesh);
  }

  tower() {
    const frame = new THREE.MeshStandardMaterial({ color: 0x6a6c72, roughness: 0.5, metalness: 0.65 });
    const heavy = new THREE.MeshStandardMaterial({ color: 0x4b4e55, roughness: 0.55, metalness: 0.6 });
    const { tower: x, ground } = place;
    const [wide, floor, floors] = [6.6, 9.4, 17];
    const top = ground + floor * floors;
    const list = [];
    const corners = [[-wide, -wide], [wide, -wide], [wide, wide], [-wide, wide]];
    for (const [a, b] of corners) list.push([[x + a, ground, b], [x + a, top, b], 1.7]);
    for (let level = 0; level < floors; level++) {
      const [y, next, middle] = [ground + floor * level, ground + floor * (level + 1), ground + floor * (level + 0.5)];
      corners.forEach(([a, b], i) => {
        const [c, d] = corners[(i + 1) % 4];
        list.push([[x + a, next, b], [x + c, next, d], 0.9]);
        list.push([[x + a, y, b], [x + c, next, d], 0.5], [[x + c, y, d], [x + a, next, b], 0.5]);
        list.push([[x + a, middle, b], [x + c, middle, d], 0.35]);
      });
      if (level % 2) this.lamps.push([x - wide - 0.8, next + 1.4, wide + 0.8, 6, 1, 0.66, 0.34]);
      this.lamps.push([x + wide + 0.6, next + 1.4, wide + 0.8, 3.6, 1, 0.55, 0.26]);
      list.push([[x - 3, next + 0.6, -3], [x + 3, next + 0.6, -3], 1.1], [[x - 3, next + 0.6, 3], [x + 3, next + 0.6, 3], 1.1]);
    }
    this.beams(list, frame, this.scene);
    const lift = this.add(new THREE.BoxGeometry(5, floor * floors, 5), heavy, x + 1, ground + (floor * floors) / 2, 0);
    lift.castShadow = true;
    this.add(new THREE.BoxGeometry(17, 1.4, 17), heavy, x, top + 0.7, 0).castShadow = true;
    const crane = [
      [[x, top, 0], [x, top + 21, 0], 1.6],
      [[x - 20, top + 15, 0], [x + 15, top + 15, 0], 1.2],
      [[x, top + 21, 0], [x - 20, top + 15, 0], 0.4],
      [[x, top + 21, 0], [x + 15, top + 15, 0], 0.4],
      [[x, top + 21, 0], [x, top + 33, 0], 0.4],
    ];
    this.beams(crane, frame, this.scene);
    this.beacon = this.lamps.length;
    this.lamps.push([x, top + 33.6, 0, 11, 1, 0.12, 0.06]);

    // The carriage and its two arms, that turn about their hinges.
    this.add(new THREE.BoxGeometry(6, 11, 21), heavy, place.hinge + 0.8, -3.6, 0).castShadow = true;
    const orange = new THREE.MeshStandardMaterial({ color: 0x8c8a88, roughness: 0.42, metalness: 0.7 });
    const pale = new THREE.MeshStandardMaterial({ color: 0xc4b8a8, roughness: 0.4, metalness: 0.4 });
    this.arms = [-1, 1].map((way) => {
      const arm = new THREE.Group();
      arm.position.set(place.hinge, 0, way * 9.2);
      const long = 38;
      const parts = [
        [[0, -0.9, 0], [-long, -0.9, 0], 1.7],
        [[0, -7.4, 0], [-long * 0.86, -5, 0], 1.2],
        [[0, -0.9, way * 3.6], [-long, -0.9, way * 1.2], 0.9],
        [[-long, -0.9, 0], [-long * 0.86, -5, 0], 0.9],
      ];
      for (let i = 0; i < 9; i++) {
        const [a, b] = [(-long * i) / 9, (-long * (i + 1)) / 9];
        parts.push([[a, i % 2 ? -6.6 + 0.16 * i : -0.9, 0], [b, i % 2 ? -0.9 : -6.6 + 0.16 * i, 0], 0.55]);
        parts.push([[a, -0.9, i % 2 ? way * (3.6 - 0.26 * i) : 0], [b, -0.9, i % 2 ? 0 : way * (3.6 - 0.26 * i)], 0.4]);
      }
      this.beams(parts, orange, arm);
      this.add(new THREE.BoxGeometry(long - 6, 0.7, 1.1), pale, -long / 2 - 2, 0.1, -way * 0.6, arm);
      this.scene.add(arm);
      return arm;
    });
    this.armLamps = this.lamps.length;
    this.lamps.push([0, 0, 0, 7, 1, 0.7, 0.35], [0, 0, 0, 7, 1, 0.7, 0.35]);
    this.lights3d = new Puffs(this.lamps.length, this.soft, true);
    this.lamps.forEach(([lx, y, z, size, r, g, b], i) => this.lights3d.set(i, lx, y, z, 0.62 * size, 2 * r, 2 * g, 2 * b, 0.8));
    this.lights3d.sent();
    this.lights3d.mesh.renderOrder = 5;
    this.scene.add(this.lights3d.mesh);
  }

  body() {
    const { radius, half } = place;
    const rings = 37;
    const skin = painted(1024, 2048, (pen, w, h) => {
      pen.fillStyle = "#c9ccd1";
      pen.fillRect(0, 0, w, h);
      for (let ring = 0; ring < rings; ring++) {
        const [y, high] = [(ring * h) / rings, h / rings];
        for (let i = 0; i < 14; i++) {
          const tone = Math.round(168 + 78 * scatter(ring * 14 + i, 0.7548));
          pen.fillStyle = `rgba(${tone},${tone},${tone + 4},.5)`;
          pen.fillRect((i * w) / 14, y, w / 14 + 1, high);
        }
        pen.fillStyle = "rgba(40,42,48,.7)";
        pen.fillRect(0, y, w, 2);
        pen.fillStyle = "rgba(255,255,255,.35)";
        pen.fillRect(0, y + 3, w, 2);
        pen.fillStyle = "rgba(60,62,70,.4)";
        pen.fillRect(w * scatter(ring, 0.31), y, 2, high);
      }
      // Soot: heavy at the motors, in long streaks above them.
      const soot = pen.createLinearGradient(0, h, 0, h * 0.62);
      soot.addColorStop(0, "rgba(14,13,14,.94)");
      soot.addColorStop(0.3, "rgba(24,21,20,.62)");
      soot.addColorStop(1, "rgba(30,26,24,0)");
      pen.fillStyle = soot;
      pen.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) {
        const long = h * (0.08 + 0.32 * scatter(i, 0.43));
        pen.fillStyle = `rgba(18,16,16,${0.05 + 0.12 * scatter(i, 0.31)})`;
        pen.fillRect(w * scatter(i), h - long, 2 + 12 * scatter(i, 0.7548), long);
      }
      pen.fillStyle = "rgba(22,22,26,.9)";
      pen.fillRect(0, 0, w, h * 0.028);
      pen.fillRect(0, h * 0.075, w, h * 0.006);
    }, true);
    const rough = painted(512, 1024, (pen, w, h) => {
      pen.fillStyle = "#5c5c5c";
      pen.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const tone = Math.round(60 + 90 * scatter(i, 0.7548));
        pen.fillStyle = `rgba(${tone},${tone},${tone},.4)`;
        pen.fillRect(w * scatter(i), h * scatter(i, 0.5698), 6 + 50 * scatter(i, 0.31), 4 + 24 * scatter(i, 0.43));
      }
      const soot = pen.createLinearGradient(0, h, 0, h * 0.6);
      soot.addColorStop(0, "rgba(235,235,235,1)");
      soot.addColorStop(1, "rgba(235,235,235,0)");
      pen.fillStyle = soot;
      pen.fillRect(0, 0, w, h);
    });
    const relief = painted(16, 1184, (pen, w, h) => {
      pen.fillStyle = "#808080";
      pen.fillRect(0, 0, w, h);
      for (let ring = 0; ring < rings; ring++) {
        pen.fillStyle = "#e8e8e8";
        pen.fillRect(0, (ring * h) / rings, w, 2);
        pen.fillStyle = "#565656";
        pen.fillRect(0, (ring * h) / rings + 13, w, 6);
      }
    });
    const steel = new THREE.MeshStandardMaterial({ map: skin, roughnessMap: rough, bumpMap: relief, bumpScale: 1.4, roughness: 0.8, metalness: 0.94, envMapIntensity: 1.5 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2c31, roughness: 0.6, metalness: 0.7 });
    const fin = new THREE.MeshStandardMaterial({ color: 0x74767c, roughness: 0.45, metalness: 0.85 });
    this.rocket = new THREE.Group();
    this.scene.add(this.rocket);
    this.add(new THREE.CylinderGeometry(radius, radius, 2 * half, 72, 1, true), steel, 0, 0, 0, this.rocket).castShadow = true;
    this.add(new THREE.CylinderGeometry(radius * 0.97, radius * 0.97, 0.4, 48), dark, 0, half - 0.6, 0, this.rocket);
    this.add(new THREE.SphereGeometry(radius * 0.9, 36, 12, 0, 6.2832, 0, 1.3), fin, 0, half - 3.4, 0, this.rocket);
    this.add(new THREE.CylinderGeometry(radius * 0.99, radius * 0.99, 0.6, 48), dark, 0, -half + 0.2, 0, this.rocket);
    // Two long covers for the cables, the pins, the fins like waffles, the motors.
    for (const angle of [0.7, 3.5]) {
      const cover = this.add(new THREE.BoxGeometry(1.1, 50, 0.9), fin, radius * Math.cos(angle), -4, radius * Math.sin(angle), this.rocket);
      cover.rotation.y = -angle;
    }
    for (const way of [-1, 1]) {
      const pin = this.add(new THREE.CylinderGeometry(0.75, 0.75, 2.6, 16), dark, 0, place.pins, way * (radius + 1.1), this.rocket);
      pin.rotation.x = Math.PI / 2;
    }
    const lattice = [];
    for (let i = 0; i <= 7; i++) {
      lattice.push([[0.8 + (6 * i) / 7, 0, -3], [0.8 + (6 * i) / 7, 0, 3], 0.22]);
      lattice.push([[0.8, 0, -3 + (6 * i) / 7], [6.8, 0, -3 + (6 * i) / 7], 0.22]);
    }
    this.fins = [0.6, 2.54, 3.74, 5.68].map((angle) => {
      const holder = new THREE.Group();
      holder.rotation.y = -angle;
      const plate = new THREE.Group();
      plate.position.set(radius, 28.2, 0);
      plate.scale.y = 5;
      this.beams(lattice, fin, plate);
      holder.add(plate);
      this.add(new THREE.CylinderGeometry(0.8, 0.8, 2.6, 14), dark, radius + 0.3, 28.2, 0, holder).rotation.z = Math.PI / 2;
      this.rocket.add(holder);
      return plate;
    });
    const bell = new THREE.LatheGeometry(
      [[0.28, 0], [0.34, -0.5], [0.52, -1.1], [0.66, -1.8], [0.72, -2.4]].map(([a, b]) => new THREE.Vector2(a, b)),
      18,
    );
    const metal = new THREE.MeshStandardMaterial({ color: 0x5d534c, roughness: 0.35, metalness: 0.95, side: THREE.DoubleSide });
    const bells = new THREE.InstancedMesh(bell, metal, 33);
    const spot = new THREE.Matrix4();
    for (let i = 0; i < 33; i++) {
      const [many, first, out] = i < 3 ? [3, 0, 0.95] : i < 13 ? [10, 3, 2.35] : [20, 13, 3.8];
      const angle = (6.2832 * (i - first)) / many;
      bells.setMatrixAt(i, spot.makeTranslation(out * Math.cos(angle), -half, out * Math.sin(angle)));
    }
    this.rocket.add(bells);
    this.steel = steel;
  }

  /** The flame: three shells, one in the other, brighter where the eye crosses more of them. */
  fire() {
    this.flame = new THREE.Group();
    this.flame.position.y = -place.half - 2;
    this.rocket.add(this.flame);
    this.shells = [
      [3.1, 6.6, 46, [1.25, 0.32, 0.07], 0.5, 1.5],
      [2.5, 3.4, 38, [2.4, 0.95, 0.3], 0.85, 1.25],
      [1.7, 1.1, 27, [3.4, 2.7, 2.1], 1.2, 1.0],
    ].map(([near, far, long, colour, power, soft], i) => {
      const shape = new THREE.CylinderGeometry(near, far, long, 40, 36, true);
      shape.translate(0, -long / 2, 0);
      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          time: { value: 0 },
          thrust: { value: 0 },
          colour: { value: new THREE.Vector3(...colour) },
          power: { value: power },
          soft: { value: soft },
          heart: { value: i === 2 ? 1 : 0 },
        },
        vertexShader: `
          varying vec2 at; varying vec3 normal_, view; uniform float time, thrust; ${noise}
          void main() {
            at = vec2(uv.x, 1.0 - uv.y);
            vec3 p = position;
            float swell = 1.0 + 0.22 * at.y * (noise(vec2(at.y * 7.0 - time * 16.0, uv.x * 6.2832)) - 0.5);
            p.xz *= swell * mix(0.62, 1.0, thrust);
            p.x += 0.7 * at.y * at.y * sin(time * 21.0 - at.y * 6.0);
            p.y *= mix(0.4, 1.0, thrust) * (1.0 + 0.05 * sin(time * 47.0));
            vec4 seen = modelViewMatrix * vec4(p, 1.0);
            normal_ = normalize(normalMatrix * normal); view = normalize(-seen.xyz);
            gl_Position = projectionMatrix * seen;
          }`,
        fragmentShader: `
          varying vec2 at; varying vec3 normal_, view;
          uniform float time, thrust, power, soft, heart; uniform vec3 colour; ${noise}
          void main() {
            float across = pow(abs(dot(normalize(normal_), normalize(view))), soft * 1.7);
            float along = pow(1.0 - at.y, 1.5) * smoothstep(0.0, 0.03, at.y);
            float wild = 0.55 + 0.9 * fbm(vec2(at.x * 9.0, at.y * 5.0 - time * 9.0));
            float diamonds = heart * pow(0.5 + 0.5 * cos(at.y * 42.0), 5.0) * (1.0 - at.y) * 1.8;
            vec3 light = colour * power * across * along * (wild + diamonds) * smoothstep(0.02, 0.35, thrust);
            light = mix(light, light * vec3(0.55, 0.7, 1.5), heart * (1.0 - smoothstep(0.0, 0.12, at.y)) * 0.5);
            gl_FragColor = vec4(light, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const mesh = this.add(shape, material, 0, 0, 0, this.flame);
      mesh.frustumCulled = false;
      mesh.renderOrder = 7;
      return material.uniforms;
    });
    this.halo = new Puffs(4, this.soft, true);
    this.halo.mesh.renderOrder = 8;
    this.scene.add(this.halo.mesh);
  }

  clouds() {
    const [banks, parts] = [40, 11];
    this.bank = new Puffs(banks * parts, this.wool);
    this.bank.mesh.renderOrder = 3;
    const all = [];
    for (let i = 0; i < banks; i++) {
      const front = i % 10 === 0;
      const z = front ? 40 + 26 * scatter(i, 0.31) : -120 - 1500 * scatter(i, 0.31) ** 1.5;
      const x = (scatter(i, 0.7548) - 0.5) * (front ? 200 : 560 - 1.5 * z);
      const y = 210 + 640 * scatter(i);
      const size = front ? 14 : 24 + 34 * scatter(i, 0.43) - 0.025 * z;
      for (let j = 0; j < parts; j++) {
        const along = (scatter(j + 3 * i) - 0.5) * 3.6;
        const high = scatter(j + 5 * i, 0.7548);
        const lit = Math.max(0, 0.5 - 0.35 * along) * 0.65 + 0.35 * high;
        all.push([
          x + along * size,
          y + (high - 0.4) * size * 0.55,
          z + 8 * scatter(j, 0.31),
          size * (0.75 + 0.6 * scatter(j + i, 0.43)) * (1 - 0.16 * Math.abs(along)),
          mix(0.07, 1.0, lit),
          mix(0.05, 0.36, lit),
          mix(0.09, 0.2, lit),
          front ? 0.16 : 0.5,
          6.28 * scatter(j + 7 * i, 0.31),
        ]);
      }
    }
    all.sort((a, b) => a[2] - b[2]);
    all.forEach((puff, i) => this.bank.set(i, ...puff, 0.62));
    this.bank.sent();
    this.scene.add(this.bank.mesh);
  }

  reset() {
    this.particles.length = 0;
    this.closed = this.blast = this.shake = 0;
    this.rocket.visible = true;
    this.held = 0;
    this.fresh = true;
  }

  puff(kind, x, y, z, vx, vy, vz, size, grow, life) {
    if (this.particles.length >= 320) this.particles.shift();
    this.particles.push({ kind, x, y, z, vx, vy, vz, size, grow, life, age: 0, turn: 6.28 * Math.random() });
  }

  /** The booster blows up, on the ground or against the tower. */
  explode(x, y = place.ground + 6) {
    this.rocket.visible = false;
    this.blast = 1;
    this.heart = y + 14;
    this.shake = 1;
    for (let i = 0; i < 130; i++) {
      const [angle, out] = [6.28 * Math.random(), 8 + 46 * Math.random()];
      this.puff(i % 2 ? "fire" : "smoke", x + 12 * (Math.random() - 0.5), y, 10 * (Math.random() - 0.5),
        out * Math.cos(angle), 10 + 58 * Math.random(), 0.7 * out * Math.sin(angle), 5 + 7 * Math.random(), 13, 1.2 + 2.6 * Math.random());
    }
  }

  /** flight: side, height, tilt, thrust, over; dt in seconds. */
  draw(flight, dt, now) {
    const { side, height, tilt } = flight;
    const thrust = Math.min(1, flight.thrust / 1.9);
    const caught = flight.over === "caught";
    const lean = (-tilt * Math.PI) / 180;
    this.held = caught ? this.held + dt : 0;
    this.closed = mix(this.closed, caught ? 1 : 0.72 * smooth((70 - height) / 55), 1 - Math.exp(-6 * dt));

    const middle = height - place.pins;
    this.rocket.position.set(side, middle - (caught ? 0.5 * smooth(this.held / 0.7) : 0), 0);
    this.rocket.rotation.z = lean + (caught ? 0.012 * Math.exp(-this.held) * Math.sin(4 * this.held) : 0);
    this.fins.forEach((fin, i) => (fin.rotation.x = 0.35 * Math.sin(0.8 * now + 1.6 * i) * smooth(height / 200)));
    this.arms.forEach((arm, i) => {
      const way = i ? 1 : -1;
      // Closed, the rails touch the body; open, they leave it a wide door.
      arm.rotation.y = way * mix(0.34, 0.105, this.closed);
      const reach = 38;
      const lamp = this.armLamps + i;
      const green = caught ? [0.35, 3, 1.3] : [3, 2, 1];
      this.lights3d.set(lamp, arm.position.x - reach * Math.cos(arm.rotation.y), 1, arm.position.z + reach * Math.sin(arm.rotation.y), caught ? 9 : 6, ...green, 0.95);
    });
    const [bx, by, bz] = this.lamps[this.beacon];
    this.lights3d.set(this.beacon, bx, by, bz, 12, 4, 0.4, 0.2, 0.25 + 0.75 * Math.max(0, Math.sin(2.6 * now)) ** 3);
    this.lights3d.sent();

    const burning = caught ? thrust * Math.exp(-5 * this.held) : thrust;
    const alive = this.rocket.visible ? burning : 0;
    this.flame.visible = alive > 0.02;
    for (const shell of this.shells) {
      shell.time.value = now % 100;
      shell.thrust.value = alive;
    }
    const down = [Math.sin(lean), -Math.cos(lean)];
    const base = [side + down[0] * (place.half + 5), middle + down[1] * (place.half + 5)];
    const flicker = 1 + 0.07 * Math.sin(53 * now) + 0.05 * Math.sin(91 * now);
    this.blast *= Math.exp(-1.5 * dt);
    this.glow.position.set(this.blast > 0.03 ? side : base[0] + down[0] * 6, this.blast > 0.03 ? this.heart : base[1] + down[1] * 6, 9);
    this.glow.intensity = 5200 * alive * flicker + 30000 * this.blast;
    this.seaLight.time.value = now % 3000;
    this.seaLight.flame.value.copy(this.glow.position);
    this.seaLight.flameColour.value.set(3.2, 1.2, 0.35).multiplyScalar(alive + 3 * this.blast);
    const shine = alive * flicker;
    this.halo.set(0, base[0], base[1], 0, 58, 1.5, 0.52, 0.17, 0.2 * shine);
    this.halo.set(1, base[0] + 6 * down[0], base[1] + 6 * down[1], 1, 21, 2.2, 1.15, 0.5, 0.55 * shine);
    this.halo.set(2, base[0], base[1], 2, 8, 3, 2.4, 1.8, 0.8 * shine);
    this.halo.set(3, side, this.heart || 0, 0, 190, 2, 0.8, 0.25, 0.55 * this.blast);
    this.halo.sent();

    this.blow(flight, alive, base, down, dt);
    this.film(flight, dt, now);
    this.gl.render(this.scene, this.camera);
  }

  blow({ height, side }, alive, base, down, dt) {
    const bottom = base[1] - place.ground;
    this.owed = Math.min(12, (this.owed || 0) + dt * alive * (bottom < 95 ? 85 : 16));
    while (this.owed >= 1) {
      this.owed--;
      if (bottom < 95) {
        const strong = 1 - bottom / 95;
        const angle = 6.28 * Math.random();
        const speed = 22 + 46 * strong * Math.random();
        this.puff("smoke", side + 7 * Math.cos(angle), place.ground + 3, 6 * Math.sin(angle), speed * Math.cos(angle), 2 + 8 * Math.random(),
          0.75 * speed * Math.sin(angle), 6 + 5 * Math.random(), 10, 2.2 + 2 * Math.random());
      } else {
        this.puff("trail", base[0] + 34 * down[0], base[1] + 34 * down[1], 0, 26 * down[0] + 5 * (Math.random() - 0.5), 26 * down[1], 5 * (Math.random() - 0.5), 4, 7, 2.4);
      }
    }
    let [cloud, fire] = [0, 0];
    const spot = this.glow.position;
    this.particles = this.particles.filter((p) => (p.age += dt) < p.life);
    for (const p of this.particles) {
      const drag = Math.exp(-(p.kind === "fire" ? 1.9 : 1.1) * dt);
      p.vx *= drag;
      p.vz *= drag;
      p.vy = p.vy * drag + (p.kind === "trail" ? 1 : 2.4) * dt;
      p.x += p.vx * dt;
      p.y = Math.max(place.ground + 2, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.size += p.grow * dt;
      const part = p.age / p.life;
      if (p.kind === "fire") {
        if (fire < 120) this.sparks.set(fire++, p.x, p.y, p.z, p.size * 1.7, 1.5 * (1 - part * 0.5), 0.5 * (1 - part), 0.09 * (1 - part), 0.34 * (1 - part) ** 2, p.turn);
        continue;
      }
      const warm = (alive + 1.6 * this.blast) * Math.min(1, 900 / ((p.x - spot.x) ** 2 + (p.y - spot.y) ** 2 + p.z ** 2 + 260));
      const thick = p.kind === "trail" ? 0.13 : 0.42;
      this.smoke.set(cloud++, p.x, p.y, p.z, p.size, 0.15 + 1.1 * warm, 0.1 + 0.42 * warm, 0.115 + 0.13 * warm,
        thick * Math.min(1, 6 * part) * (1 - part) ** 1.2, p.turn + 0.25 * p.age);
    }
    for (; cloud < 320; cloud++) this.smoke.set(cloud, 0, -9000, 0, 0, 0, 0, 0, 0);
    for (; fire < 120; fire++) this.sparks.set(fire, 0, -9000, 0, 0, 0, 0, 0, 0);
    this.smoke.sent();
    this.sparks.sent();
  }

  /** The camera: it flies along high up, then waits at the tower and lets the booster come. */
  film({ side, height, tilt, over }, dt, now) {
    const tall = this.camera.aspect < 1;
    const near = smooth(1 - (height - 25) / 270);
    const middle = height - place.pins;
    const drift = this.calm ? 0 : now;
    const aim = [
      mix(side, side * 0.35 + (tall ? 5 : 11), near),
      mix(middle, Math.max(-20, -22 + 0.8 * Math.max(0, height)), near) + (over === "caught" ? 3 : 0),
      0,
    ];
    const turn = mix(-0.42, 0.2, near) + 0.04 * Math.sin(0.16 * drift);
    const far = mix(tall ? 250 : 128, tall ? 262 : 172, near) - (over === "caught" ? 16 * smooth(this.held / 3) : 0);
    const eye = [aim[0] + far * Math.sin(turn), aim[1] + mix(26, 13, near), far * Math.cos(turn)];
    const follow = this.fresh || this.calm ? 1 : 1 - Math.exp(-dt * 7);
    this.fresh = false;
    // What the camera follows is fast: the place moves with the flight, only the point of view glides.
    this.base = this.base || [0, 0, 0, 0, 0, 0];
    const wanted = [aim[0] - side, aim[1] - middle, aim[2], eye[0] - side, eye[1] - middle, eye[2]];
    this.base = this.base.map((v, i) => mix(v, wanted[i], follow));
    const hold = 1 - near;
    this.aim.set(side + this.base[0], middle + this.base[1], this.base[2]);
    this.eye.set(side + this.base[3], middle + this.base[4], this.base[5]);
    this.eye.y = Math.max(this.eye.y, place.ground + 12);
    this.shake *= Math.exp(-1.8 * dt);
    const rumble = this.calm ? 0 : 1.6 * this.shake + (this.flame.visible ? 0.1 * near + 0.05 * hold : 0) * (over ? 0 : 1);
    this.camera.position.set(this.eye.x + rumble * Math.sin(61 * now), this.eye.y + rumble * Math.sin(47 * now + 1), this.eye.z);
    this.camera.lookAt(this.aim);
  }

  resize() {
    const { clientWidth, clientHeight } = this.canvas;
    if (!clientWidth || !clientHeight) return;
    this.gl.setPixelRatio(this.sharp);
    this.gl.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
  }
}
