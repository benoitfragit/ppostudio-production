"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The learning curve of an example: the average score of its games during the training.
// data is one entry of models.json. Styles are in curve.css.
const curveText = (fr, en) =>
  document.documentElement.lang === "fr" ? fr : en;
const decimal = (value, digits) =>
  value.toLocaleString(document.documentElement.lang, {
    maximumFractionDigits: digits,
  });
/** 1.6 s, 54 s, 2 min 18 s, 10 h 14 min. */
function duration(seconds) {
  if (seconds < 10) return decimal(seconds, 1) + "\u00a0s";
  const whole = Math.round(seconds);
  const rest = whole % 60;
  if (whole >= 3600) {
    const minutes = Math.round((whole % 3600) / 60);
    return (
      Math.floor(whole / 3600) +
      "\u00a0h" +
      (minutes ? `\u00a0${minutes}\u00a0min` : "")
    );
  }
  if (whole < 60) return whole + "\u00a0s";
  return (
    Math.floor(whole / 60) + "\u00a0min" + (rest ? `\u00a0${rest}\u00a0s` : "")
  );
}
/** Draws the curve in parent. onmark(i) is called when a visitor picks a moment of data.marks. */
function learningCurve(parent, data, onmark) {
  const box = document.createElement("div");
  box.className = "curve";
  const tip = document.createElement("output");
  const names = [
    curveText("Début", "Start"),
    curveText("Milieu", "Middle"),
    curveText("Fin", "End"),
  ].slice(-data.marks.length);
  parent.append(box);
  let picked = data.marks.length - 1;
  let width = 0;
  const shape = (owner, tag, attributes, text = "") => {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const name in attributes) e.setAttribute(name, attributes[name]);
    e.textContent = text;
    owner.append(e);
    return e;
  };
  function draw() {
    const height = Math.round(Math.max(200, Math.min(320, width * 0.55)));
    const all = data.curve.map((p) => p[1]);
    const nice = (span, steps) =>
      steps.find((s) => span / s <= 5) || steps[steps.length - 1];
    let low = Math.min(0, ...all);
    let high = Math.max(...all);
    const power = 10 ** Math.floor(Math.log10((high - low) / 5));
    const gap = nice(high - low, [power, 2 * power, 5 * power, 10 * power]);
    low = Math.floor(low / gap) * gap;
    high = Math.ceil(high / gap) * gap;
    // Another training of the same network, drawn in grey to compare.
    const other = data.against?.curve || [];
    const end = Math.max(...[data.curve, other].map((c) => c.at(-1)?.[0] || 0));
    const [left, right, top, bottom] = [48, 16, 34, 30];
    const x = (s) => left + (s / end) * (width - left - right);
    const y = (v) =>
      height - bottom - ((v - low) / (high - low)) * (height - top - bottom);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("role", "img");
    svg.setAttribute(
      "aria-label",
      curveText("Courbe d’apprentissage : ", "Learning curve: ") +
        data.marks
          .map(([s, v]) => `${duration(s)}, ${decimal(v, 1)}`)
          .join(" → "),
    );
    shape(
      svg,
      "text",
      { x: 4, y: 16 },
      curveText(
        ...(data.label || [
          "Récompense par essai",
          "Reward per attempt",
        ]),
      ),
    );
    for (let v = low; v <= high + gap / 2; v += gap) {
      shape(svg, "line", { x1: left, x2: width - right, y1: y(v), y2: y(v) });
      shape(
        svg,
        "text",
        { x: left - 8, y: y(v) + 4, "text-anchor": "end" },
        decimal(v, 2),
      );
    }
    const step = nice(
      end,
      [0.5, 1, 2, 5, 10, 15, 20, 30, 60, 300, 600, 900, 1800, 3600, 7200],
    );
    for (let s = 0; s <= end; s += step)
      shape(
        svg,
        "text",
        { x: x(s), y: height - 8, "text-anchor": "middle" },
        duration(s),
      );
    const path = data.curve.map(
      ([s, v]) => `${x(s).toFixed(1)} ${y(v).toFixed(1)}`,
    );
    shape(svg, "path", {
      class: "area",
      d: `M${x(data.curve[0][0])} ${y(low)}L${path.join("L")}V${y(low)}Z`,
    });
    shape(svg, "path", { class: "line", d: "M" + path.join("L") });
    if (other.length) {
      const name = (one, [s, v], cls, dy, anchor) =>
        shape(svg, "text", { class: cls, x: x(s), y: y(v) + dy, "text-anchor": anchor }, curveText(...one.name));
      shape(svg, "path", { class: "other", d: "M" + other.map(([s, v]) => `${x(s).toFixed(1)} ${y(v).toFixed(1)}`).join("L") });
      name(data.against, other.at(-1), "", 22, "end");
      name(data, [data.curve.at(-1)[0] + end * 0.025, data.curve.at(-1)[1]], "name", 5, "start");
    }
    const cross = shape(svg, "line", { class: "cross", y1: top, y2: y(low) });
    const spot = shape(svg, "circle", { class: "spot", r: 4 });
    data.marks.forEach(([s, v], i) => {
      const dot = shape(svg, "circle", {
        class: i === picked ? "mark on" : "mark",
        cx: x(s),
        cy: y(v),
        r: i === picked ? 7 : 5,
      });
      if (onmark) {
        dot.classList.add("live");
        dot.onclick = () => onmark(i);
      }
    });
    svg.onpointermove = (e) => {
      const at =
        ((e.clientX - svg.getBoundingClientRect().left - left) /
          (width - left - right)) *
        end;
      const [s, v] = data.curve.reduce((a, b) =>
        Math.abs(b[0] - at) < Math.abs(a[0] - at) ? b : a,
      );
      for (const name of ["x1", "x2"]) cross.setAttribute(name, x(s));
      spot.setAttribute("cx", x(s));
      spot.setAttribute("cy", y(v));
      box.classList.add("read");
      tip.textContent = `${duration(s)} · ${decimal(v, Math.abs(v) < 10 ? 2 : 0)}`;
      const half = tip.offsetWidth / 2;
      tip.style.left = Math.max(half, Math.min(width - half, x(s))) + "px";
    };
    svg.onpointerleave = () => box.classList.remove("read");
    box.replaceChildren(svg, tip);
  }
  new ResizeObserver(() => {
    if (box.clientWidth === width || !box.clientWidth) return;
    width = box.clientWidth;
    draw();
  }).observe(box);
  return {
    names,
    pick(i) {
      picked = i;
      if (width) draw();
    },
  };
}
