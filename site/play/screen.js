"use strict";
// SPDX-FileCopyrightText: 2026 benoitfragit
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// The screen of the small game: draws the room, and lets the visitor move the star and the door.

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const between = (low, high) => low + Math.random() * (high - low);

/** Runs the game in canvas with the agent. onend(over) is called after each game. */
function openRoom(canvas, act, onend) {
  const ctx = canvas.getContext("2d");
  const pace = 85; // milliseconds between two steps
  const pause = 700; // after a game
  let star = [0.6, -0.5];
  let door = 0.35;
  let room, from, since, trail, held, frame;
  let last = 0;

  function restart(now) {
    room = new Room([
      between(-0.9, -0.3),
      between(-0.9, 0.9),
      ...star,
      door,
      0.3,
    ]);
    from = [room.robotX, room.robotY];
    trail = [from];
    since = now;
  }
  /** The star and the door go where the agent was trained to find them. */
  function place(what, x, y) {
    if (what === "star") star = [clamp(x, 0.3, 0.9), clamp(y, -0.9, 0.9)];
    else door = clamp(y, -0.85, 0.85);
    [room.starX, room.starY] = star;
    room.doorY = door;
  }

  // The room is a square of side 2, shown twice as wide as its height would ask.
  const box = () => {
    const { width, height } = canvas;
    const pad = height * 0.05;
    return { width, height, pad, w: width - 2 * pad, h: height - 2 * pad };
  };
  function draw(now) {
    const { width, height, pad, w, h } = box();
    const X = (x) => pad + ((x + 1) / 2) * w;
    const Y = (y) => pad + ((1 - y) / 2) * h;
    const unit = h / 20;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#101c2a";
    ctx.beginPath();
    ctx.roundRect(pad, pad, w, h, unit);
    ctx.fill();
    ctx.fillStyle = "#1c2c3e";
    for (let i = 1; i < 20; i++)
      for (let j = 1; j < 10; j++) {
        ctx.beginPath();
        ctx.arc(pad + (i * w) / 20, pad + (j * h) / 10, unit / 14, 0, 7);
        ctx.fill();
      }
    // The wall, then the door between its two ends.
    ctx.fillStyle = "#54718f";
    const half = room.doorWidth / 2;
    const wall = (top, bottom) => {
      ctx.beginPath();
      ctx.roundRect(
        X(0) - unit / 3,
        top,
        (2 * unit) / 3,
        bottom - top,
        unit / 3,
      );
      ctx.fill();
    };
    wall(Y(1), Y(door + half));
    wall(Y(door - half), Y(-1));
    ctx.strokeStyle = held === "door" ? "#ffffff" : "#6af2cd";
    ctx.lineWidth = unit / 6;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(X(0) - unit / 2, Y(door + side * half));
      ctx.lineTo(X(0) + unit / 2, Y(door + side * half));
      ctx.stroke();
    }
    // Where the robot went.
    const part = clamp((now - since) / pace, 0, 1);
    const x = from[0] + (room.robotX - from[0]) * part;
    const y = from[1] + (room.robotY - from[1]) * part;
    ctx.strokeStyle = "#6af2cd55";
    ctx.lineWidth = unit / 4;
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const [a, b] of trail) ctx.lineTo(X(a), Y(b));
    ctx.lineTo(X(x), Y(y));
    ctx.stroke();
    // The star.
    const size = unit * (held === "star" ? 1.15 : 0.95);
    ctx.fillStyle = "#ffce7a";
    ctx.shadowColor = "#ffce7a";
    ctx.shadowBlur = unit * (room.over === "caught" ? 2 : 0.7);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const far = i % 2 ? size * 0.45 : size;
      const turn = (i * Math.PI) / 5 - Math.PI / 2;
      ctx.lineTo(
        X(star[0]) + far * Math.cos(turn),
        Y(star[1]) + far * Math.sin(turn),
      );
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    // The robot.
    ctx.save();
    ctx.translate(X(x), Y(y));
    ctx.fillStyle =
      room.over && room.over !== "caught" && part === 1 ? "#ff8a8a" : "#6af2cd";
    ctx.beginPath();
    ctx.roundRect(
      -unit * 0.8,
      -unit * 0.7,
      unit * 1.6,
      unit * 1.4,
      unit * 0.45,
    );
    ctx.fill();
    ctx.fillStyle = "#0a1a1c";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * unit * 0.32, -unit * 0.05, unit * 0.17, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (!room || now - last > 1000) restart(now);
    last = now;
    if (room.over) {
      if (now - since > pace + pause) restart(now);
    } else if (now - since >= pace) {
      from = [room.robotX, room.robotY];
      trail.push(from);
      room.step(act(room.look()));
      since = now;
      if (room.over) onend(room.over);
    }
    draw(now);
  }

  const point = (e) => {
    const { width, height, pad, w, h } = box();
    const area = canvas.getBoundingClientRect();
    const x = ((e.clientX - area.left) / area.width) * width;
    const y = ((e.clientY - area.top) / area.height) * height;
    return [((x - pad) / w) * 2 - 1, 1 - ((y - pad) / h) * 2];
  };
  const near = ([x, y]) =>
    Math.hypot((x - star[0]) * 1.8, y - star[1]) < 0.3
      ? "star"
      : Math.abs(x) < 0.14
        ? "door"
        : x > 0.2
          ? "star"
          : "";
  canvas.onpointerdown = (e) => {
    held = near(point(e));
    if (!held) return;
    canvas.setPointerCapture(e.pointerId);
    place(held, ...point(e));
  };
  canvas.onpointermove = (e) => {
    if (held) place(held, ...point(e));
    else canvas.style.cursor = near(point(e)) ? "grab" : "";
  };
  canvas.onpointerup = canvas.onpointercancel = () => (held = "");
  // A finger on the star or on the door moves it; elsewhere it scrolls the page.
  canvas.addEventListener(
    "touchstart",
    (e) => near(point(e.touches[0])) && e.preventDefault(),
    { passive: false },
  );
  canvas.onkeydown = (e) => {
    const [x, y] = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    }[e.key] || [0, 0];
    if (!x && !y) return;
    e.preventDefault();
    if (e.shiftKey) place("door", 0, door + y * 0.08);
    else place("star", star[0] + x * 0.08, star[1] + y * 0.08);
  };

  new ResizeObserver(() => {
    const scale = Math.min(2, devicePixelRatio);
    canvas.width = canvas.clientWidth * scale;
    canvas.height = canvas.clientHeight * scale;
    if (room) draw(last);
  }).observe(canvas);
  // The game waits while it is off the screen.
  new IntersectionObserver(([{ isIntersecting }]) => {
    cancelAnimationFrame(frame);
    if (isIntersecting) frame = requestAnimationFrame(tick);
  }).observe(canvas);
}
