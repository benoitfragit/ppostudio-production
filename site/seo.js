"use strict";
// What search engines read: the title, the summary and the address of a page in its language.
// The head of each page holds the French words, and the English ones in data-english.
const describe = (() => {
  const english = !(
    new URLSearchParams(location.search).get("lang") || navigator.language
  ).startsWith("fr");
  const title = document.querySelector("title");
  const summary = document.querySelector("meta[name=description]");
  const words = (el, text) => (english && el.dataset.english) || text;
  const usual = [
    words(title, title.textContent),
    words(summary, summary.content),
  ];
  const file = location.pathname.split("/").pop();
  const home = !file || file === "index.html";
  const address = (lang, part) =>
    new URL(
      (home ? "./" : file) + "?lang=" + lang + (part ? "&" + part : ""),
      location.origin + location.pathname,
    ).href;
  function mark(rel, href, lang = "") {
    const key = `link[rel=${rel}]` + (lang && `[hreflang=${lang}]`);
    const el =
      document.head.querySelector(key) ||
      document.head.appendChild(document.createElement("link"));
    el.rel = rel;
    if (lang) el.hreflang = lang;
    el.href = href;
  }
  let done = false;
  // part: what the address adds for this page, such as "game=pong". only: its single language.
  function describe(name = usual[0], text = usual[1], part = "", only = "") {
    done = true;
    document.title = name;
    summary.content = text;
    mark("canonical", address(only || (english ? "en" : "fr"), part));
    for (const old of document.querySelectorAll("link[hreflang]")) old.remove();
    if (only) return;
    mark("alternate", address("fr", part), "fr");
    mark("alternate", address("en", part), "en");
    mark("alternate", address("en", part), "x-default");
  }
  document.addEventListener("DOMContentLoaded", () => done || describe());
  return describe;
})();
