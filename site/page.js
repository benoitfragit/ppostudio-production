"use strict";
// Language and small helpers shared by the SDK page and the example pages.
const lang = (
  new URLSearchParams(location.search).get("lang") || navigator.language
).startsWith("fr")
  ? "fr"
  : "en";
document.documentElement.lang = lang;
// French sets a space that never breaks inside its quotes and before : ; ! ?
const t = (fr, en) =>
  lang === "fr"
    ? fr.replace(/« /g, "«\u00a0").replace(/ ([»:;!?%])/g, "\u00a0$1")
    : en;
const at = (page, hash = "") => page + ".html?lang=" + lang + hash;
function node(parent, tag, text = "", cls = "") {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.textContent = text;
  parent.append(e);
  return e;
}
function link(parent, label, href, cls = "") {
  const a = node(parent, "a", label, cls);
  a.href = href;
  return a;
}
// Rows of [code, explanation].
function calls(parent, rows) {
  const box = node(parent, "div", "", "calls");
  for (const [code, text] of rows) {
    const row = node(box, "div");
    node(row, "code", code);
    node(row, "span", text);
  }
}
