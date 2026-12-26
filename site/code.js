"use strict";
// Code blocks shared by the pages of the SDK and of the examples: colours, excerpts, copy.
const language = (name) =>
  /\.(cpp|hpp|h|c)$/.test(name)
    ? "c"
    : /\.py$/.test(name)
      ? "py"
      : /\.json$/.test(name)
        ? "json"
        : "sh";
const words = {
  c: "alignas auto bool break case catch char class const constexpr continue default delete double else enum explicit false final float for if inline int namespace new noexcept nullptr operator override private public return sizeof static struct switch this throw true try typename unsigned using virtual void while",
  py: "and as assert break class continue def elif else except False finally for from if import in is lambda None not or pass raise return self True try while with yield",
  json: "true false null",
  sh: "",
};
function paint(code, text, kind) {
  const comment =
    kind === "c"
      ? "\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*|^[ \\t]*#[a-z]+"
      : kind === "json"
        ? "(?!)"
        : "#[^\\n]*";
  const token = new RegExp(
    `(${comment})|("(?:\\\\.|[^"\\\\\\n])*")|\\b(${words[kind].replace(/ /g, "|") || "(?!)"})\\b|\\b(\\d[\\w.]*)\\b`,
    "gm",
  );
  let last = 0;
  for (const found of text.matchAll(token)) {
    code.append(text.slice(last, found.index));
    const span = document.createElement("span");
    const key =
      kind === "json" &&
      /^\s*:/.test(text.slice(found.index + found[0].length));
    span.className = found[1]
      ? "c"
      : found[2]
        ? key
          ? "k"
          : "s"
        : found[3]
          ? "k"
          : "n";
    span.textContent = found[0];
    code.append(span);
    last = found.index + found[0].length;
  }
  code.append(text.slice(last));
}
// The lines from the first that holds `from` to the next that holds `to`, moved to the left.
function excerpt(text, from, to) {
  const lines = text.split("\n");
  const a = lines.findIndex((l) => l.includes(from));
  const b = lines.findIndex((l, i) => i >= a && l.includes(to));
  if (a < 0 || b < 0) throw Error("excerpt: " + from + " … " + to);
  const part = lines.slice(a, b + 1);
  const pad = Math.min(
    ...part.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length),
  );
  return part.map((l) => l.slice(pad)).join("\n");
}
function codeBlock(parent, text, name, french) {
  const box = document.createElement("div");
  box.className = "codebox";
  const bar = document.createElement("div");
  const label = document.createElement("span");
  label.textContent = name;
  const copy = document.createElement("button");
  copy.textContent = french ? "Copier" : "Copy";
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = french ? "Copié ✓" : "Copied ✓";
    } catch {
      getSelection().selectAllChildren(code);
    }
    setTimeout(() => (copy.textContent = french ? "Copier" : "Copy"), 1600);
  };
  bar.append(label, copy);
  const pre = document.createElement("pre");
  pre.tabIndex = 0;
  const code = document.createElement("code");
  paint(code, text, language(name));
  pre.append(code);
  box.append(bar, pre);
  parent.append(box);
  return box;
}
// Commands for Linux and Windows. The choice is kept, and shared with the tutorials.
function shells(parent, linux, windows, french) {
  const tabs = document.createElement("div");
  tabs.className = "platform";
  const target = document.createElement("div");
  parent.append(tabs, target);
  const choose = (system) => {
    target.replaceChildren();
    for (const one of tabs.children)
      one.setAttribute("aria-pressed", String(one.textContent === system));
    if (system === "Windows") codeBlock(target, windows, "PowerShell", french);
    else codeBlock(target, linux, "Terminal", french);
  };
  for (const system of ["Linux", "Windows"]) {
    const one = document.createElement("button");
    one.textContent = system;
    one.onclick = () => {
      choose(system);
      try {
        localStorage.setItem("preferred-os", system);
      } catch {}
    };
    tabs.append(one);
  }
  let system = navigator.userAgent.includes("Windows") ? "Windows" : "Linux";
  try {
    system = localStorage.getItem("preferred-os") || system;
  } catch {}
  choose(system);
}
const kits = {};
async function kitFiles(id, folder = "examples/") {
  if (!kits[id]) {
    const answer = await fetch(folder + id + ".json", { cache: "no-cache" });
    if (!answer.ok) throw Error(id);
    kits[id] = await answer.json();
  }
  return kits[id];
}
