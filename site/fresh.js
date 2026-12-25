"use strict";
// Right after a new version, a browser can hold an old page with new scripts, or the reverse: the page then stays empty.
// The first error of a script takes the page and its files again from the site, once. If it fails again, the page says so.
(() => {
  const key = "fresh:" + location.pathname;
  let busy = false;
  function last() {
    try {
      const time = Number(sessionStorage.getItem(key));
      sessionStorage.setItem(key, Date.now());
      return time;
    } catch {
      return Date.now(); // No storage: never reload in a loop.
    }
  }
  function sorry() {
    const main = document.querySelector("main");
    if (!main || main.innerText.trim().length > 100) return;
    const french = document.documentElement.lang === "fr";
    const line = document.createElement("p");
    const again = document.createElement("a");
    line.style.padding = "60px 0";
    line.textContent = french
      ? "Cette page n’a pas pu s’afficher. "
      : "This page could not be shown. ";
    again.textContent = french ? "Réessayer" : "Try again";
    again.href = location.href;
    again.style.textDecoration = "underline";
    again.onclick = (event) => {
      event.preventDefault();
      refresh();
    };
    line.append(again);
    main.append(line);
  }
  async function refresh() {
    const files = [
      ...[...document.scripts].map((script) => script.src),
      ...[...document.querySelectorAll("link[rel=stylesheet]")].map(
        (sheet) => sheet.href,
      ),
    ].filter((file) => file.startsWith(location.origin));
    await Promise.allSettled(
      [location.href.split("#")[0], ...files].map((file) =>
        fetch(file, { cache: "reload" }),
      ),
    );
    location.reload();
  }
  function failed() {
    if (busy) return;
    busy = true;
    if (Date.now() - last() > 60000) refresh();
    else setTimeout(sorry, 500);
  }
  addEventListener(
    "error",
    (event) => {
      if (event.error || event.target?.tagName === "SCRIPT") failed();
    },
    true,
  );
  addEventListener("unhandledrejection", ({ reason }) => {
    // A film that the browser refuses to play is a DOMException: the page is fine.
    if (reason instanceof Error && !(reason instanceof DOMException)) failed();
  });
})();
