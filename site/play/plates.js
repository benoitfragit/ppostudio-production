"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The reader of plates, live: the visitor writes a plate and the trained AI reads it here. The drawing and the network
// are in plates-read.js. The page brings t, lang and node.

async function platesDemo(parent) {
  const box = node(parent, "section", "", "reader");
  box.setAttribute("aria-label", t("Lecture en direct", "Live reading"));
  const inner = node(box, "div", "", "reader-in");
  const left = node(inner, "div", "", "reader-left");
  const canvas = node(left, "canvas", "", "reader-plate");
  [canvas.width, canvas.height] = [plate.width, plate.height];
  canvas.setAttribute("role", "img");
  const answer = node(left, "ol", "", "reader-cells");
  answer.setAttribute("aria-label", t("Ce que lit l’IA", "What the AI reads"));
  const cells = Array.from({ length: 7 }, () => {
    const li = node(answer, "li");
    return { li, symbol: node(li, "strong"), bar: node(li, "i"), sure: node(li, "span"), second: node(li, "small") };
  });
  const line = node(left, "p", "", "reader-line");
  line.setAttribute("role", "status");

  const form = node(left, "div", "", "reader-form");
  const control = (name, make) => {
    const label = node(form, "label");
    node(label, "span", name);
    return make(label);
  };
  const text = control(t("Votre plaque", "Your plate"), (label) => {
    const input = node(label, "input");
    input.type = "text";
    input.maxLength = 8;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("autocapitalize", "characters");
    return input;
  });
  const slider = (name, min, max) =>
    control(name, (label) => {
      const input = node(label, "input");
      input.type = "range";
      [input.min, input.max, input.step, input.value] = [min, max, 1, 0];
      return input;
    });
  const tilt = slider(t("Inclinaison", "Tilt"), -12, 12);
  const noise = slider(t("Bruit", "Noise"), 0, 100);
  const buttons = node(left, "div", "", "reader-buttons");
  const button = (name, run) => {
    const b = node(buttons, "button", name);
    b.type = "button";
    b.onclick = run;
    return b;
  };
  const right = node(inner, "div", "", "reader-right");
  node(right, "h2", t("Ce que calcule le réseau", "What the network computes"));
  const maps = [
    t("Première couche, 8 filtres : les traits et leurs bords", "First layer, 8 filters: the strokes and their edges"),
    t("Deuxième couche, 16 filtres : des morceaux de caractères", "Second layer, 16 filters: pieces of characters"),
    t("Troisième couche, 16 filtres : le résumé utilisé pour décider", "Third layer, 16 filters: the summary used to decide"),
  ].map((name) => {
    const figure = node(right, "figure");
    const picture = node(figure, "canvas");
    node(figure, "figcaption", name);
    return picture;
  });

  let read;
  try {
    const file = await fetch("play/plates.wasm", { cache: "no-cache" });
    if (!file.ok) throw Error("plates.wasm");
    read = await loadReader(await file.arrayBuffer());
  } catch {
    inner.replaceChildren(
      node(
        inner,
        "p",
        t(
          "Votre navigateur n’a pas pu charger la démonstration. Le tutoriel, plus bas, explique comment la lancer sur votre ordinateur.",
          "Your browser could not load the demonstration. The tutorial, below, explains how to run it on your computer.",
        ),
      ),
    );
    return box;
  }

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pen = new Uint8ClampedArray(plate.width * plate.height);
  const grain = Float32Array.from({ length: pen.length }, () => Math.random() + Math.random() + Math.random() - 1.5);
  let wanted = "QOH8298";
  let look = randomPrint();
  let auto = !calm;
  let visible = false;
  let [exact, all] = [0, 0];

  /** The picture as the AI gets it: the plate, turned, with the pen of the visitor and the noise on top. */
  function picture() {
    const clean = drawPlate(wanted, look);
    const turn = (tilt.value * Math.PI) / 180;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const { width, height } = plate;
    const pixels = new Uint8ClampedArray(clean.length);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const at = y * width + x;
        let value = clean[at];
        if (turn) {
          const [u, v] = [x - width / 2, y - height / 2];
          const [sx, sy] = [cos * u + sin * v + width / 2, cos * v - sin * u + height / 2];
          const [i, j] = [Math.floor(sx), Math.floor(sy)];
          const [a, b] = [sx - i, sy - j];
          const one = (p, q) => (p >= 0 && q >= 0 && p < width && q < height ? clean[q * width + p] : 0);
          value =
            (1 - b) * ((1 - a) * one(i, j) + a * one(i + 1, j)) + b * ((1 - a) * one(i, j + 1) + a * one(i + 1, j + 1));
        }
        pixels[at] = Math.max(value, pen[at]) + grain[at] * 2.4 * noise.value;
      }
    return pixels;
  }
  function paintPlate(pixels) {
    const c = canvas.getContext("2d");
    const image = c.createImageData(plate.width, plate.height);
    pixels.forEach((v, i) => image.data.set([16 + v * 0.93, 17 + v * 0.93, 20 + v * 0.92, 255], i * 4));
    c.putImageData(image, 0, 0);
    canvas.setAttribute("aria-label", t("La plaque ", "The plate ") + wanted);
  }
  /** The answers of the filters of a layer, side by side: dark where a filter stays silent, orange where it answers. */
  function paintMaps(target, { count, width, height, values }) {
    const columns = count / 8 > 1 ? 4 : 2;
    const gap = Math.max(1, Math.round(width / 40));
    const rows = count / columns;
    target.width = columns * (width + gap) - gap;
    target.height = rows * (height + gap) - gap;
    const c = target.getContext("2d");
    const image = c.createImageData(target.width, target.height);
    for (let f = 0; f < count; f++) {
      const one = values.subarray(f * width * height, (f + 1) * width * height);
      let top = 1e-6;
      for (const v of one) if (v > top) top = v;
      const [left, up] = [(f % columns) * (width + gap), Math.floor(f / columns) * (height + gap)];
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const v = Math.sqrt(one[y * width + x] / top);
          image.data.set(
            [28 + 227 * Math.min(1, 1.25 * v), 30 + 200 * v * v, 36 + 150 * v ** 4, 255],
            ((up + y) * target.width + left + x) * 4,
          );
        }
    }
    c.putImageData(image, 0, 0);
  }
  let asked = false;
  function refresh() {
    if (asked) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      const pixels = picture();
      const start = performance.now();
      const seen = read(pixels);
      const time = performance.now() - start;
      paintPlate(pixels);
      maps.forEach((target, i) => paintMaps(target, seen.layers[i]));
      const percent = (p) => (p > 0.995 ? 100 : Math.floor(p * 100)).toLocaleString(lang) + (lang === "fr" ? "\u00a0%" : "%");
      const given = wanted.padEnd(7);
      let right = 0;
      cells.forEach(({ li, symbol, bar, sure, second }, i) => {
        const one = seen.characters[i];
        const good = one.symbol === given[i];
        right += good;
        li.className = given[i] === " " ? "void" : good ? "" : "wrong";
        symbol.textContent = one.symbol;
        bar.style.setProperty("--part", one.sure);
        sure.textContent = percent(one.sure);
        second.textContent = one.other > 0.01 ? t("sinon ", "or ") + one.second : "";
      });
      const clean = !+tilt.value && !+noise.value && !pen.some(Boolean);
      const speed = t(` Décision prise en ${Math.max(1, Math.round(time))} ms.`, ` Decision made in ${Math.max(1, Math.round(time))} ms.`);
      const result =
        wanted.length < 7
          ? t("Écrivez trois lettres, puis quatre chiffres.", "Write three letters, then four digits.")
          : right === 7
            ? t("La plaque est lue sans erreur.", "The plate is read without a mistake.")
            : t(`L’IA lit ${right} caractères sur 7.`, `The AI reads ${right} characters out of 7.`);
      line.textContent =
        (auto && all > 1 ? t(`Plaques au hasard : ${exact} lues sans erreur sur ${all}.`, `Random plates: ${exact} out of ${all} read without a mistake.`) : result) +
        (clean
          ? ""
          : t(
              " Pendant son entraînement, elle n’a jamais vu de plaque inclinée, bruitée ou gribouillée.",
              " During its training, it never saw a plate that was tilted, noisy or scribbled on.",
            )) +
        speed;
      if (auto && given !== counted) {
        counted = given;
        all++;
        exact += right === 7;
      }
    });
  }
  let counted = "";
  const mine = () => {
    auto = false;
    [exact, all] = [0, 0];
  };
  function another() {
    wanted = randomText();
    look = randomPrint();
    text.value = wanted;
    refresh();
  }
  text.oninput = () => {
    mine();
    // Three letters, then four digits: what does not fit its place is left out, as on a real form.
    let kept = "";
    for (const c of text.value.toUpperCase())
      if (kept.length < 7 && (kept.length < 3 ? /[A-Z]/ : /[0-9]/).test(c)) kept += c;
    wanted = text.value = kept;
    refresh();
  };
  tilt.oninput = noise.oninput = () => {
    mine();
    refresh();
  };
  button(t("Une plaque au hasard", "A random plate"), () => {
    mine();
    another();
  });
  const clean = button(t("Tout remettre à zéro", "Reset everything"), () => {
    mine();
    pen.fill(0);
    tilt.value = noise.value = 0;
    refresh();
  });
  clean.className = "quiet";
  // The finger or the mouse writes on the plate.
  let last;
  const place = (event) => {
    const r = canvas.getBoundingClientRect();
    return [
      clamped(((event.clientX - r.left) / r.width) * plate.width, plate.width),
      clamped(((event.clientY - r.top) / r.height) * plate.height, plate.height),
    ];
  };
  const clamped = (v, size) => Math.min(size - 4, Math.max(3, Math.round(v)));
  canvas.onpointerdown = (event) => {
    mine();
    canvas.setPointerCapture(event.pointerId);
    last = place(event);
    stroke(pen, last, last, 2);
    refresh();
  };
  canvas.onpointermove = (event) => {
    if (!last) return;
    const to = place(event);
    stroke(pen, last, to, 2);
    last = to;
    refresh();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (last = undefined);

  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);
  setInterval(() => {
    if (auto && visible && !document.hidden) another();
  }, 2200);
  text.value = wanted;
  refresh();
  box.classList.add("ready");
  return box;
}
