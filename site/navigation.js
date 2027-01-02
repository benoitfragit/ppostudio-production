(() => {
  const bar = document.querySelector(".topbar");
  const page = bar.dataset.page;
  const lang = document.documentElement.lang;
  const t = (fr, en) => (lang === "fr" ? fr : en);
  function add(parent, tag, text = "", cls = "") {
    const e = document.createElement(tag);
    e.textContent = text;
    if (cls) e.className = cls;
    parent.append(e);
    return e;
  }
  function anchor(parent, text, href, cls = "") {
    const a = add(parent, "a", text, cls);
    a.href = href;
    return a;
  }
  const path = (p, hash = "") =>
    p === page && hash.startsWith("#") ? hash : p + ".html?lang=" + lang + hash;
  const brand =
    '<img src="mark.svg" width="30" height="30" alt=""><span>PPO<b>Studio</b></span>';
  const main = document.querySelector("main");
  const jump = add(
    bar,
    "button",
    t("Aller au contenu", "Skip to content"),
    "jump",
  );
  jump.onclick = () => {
    const start = main.querySelector("article") || main;
    start.tabIndex = -1;
    start.focus();
    start.scrollIntoView();
  };
  const inner = add(bar, "div", "", "nav-inner");
  anchor(inner, "", path("index"), "nav-brand").innerHTML = brand;
  const toggle = add(inner, "button", "", "burger");
  toggle.setAttribute("aria-controls", "menu");
  toggle.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  const menu = add(inner, "div");
  menu.id = "menu";
  menu.setAttribute("role", "navigation");
  menu.setAttribute(
    "aria-label",
    t("Navigation principale", "Main navigation"),
  );

  // The map of the site, written once. The menu and the foot of every page show it in this order.
  // [page, part of the page, name, what is there]
  const map = [
    [
      t("Produit", "Product"),
      [
        ["studio", "", t("L’éditeur", "The editor"), t("Créer un réseau, l’entraîner et le déboguer", "Build a network, train it and debug it")],
        ["api", "", t("SDK C++ et Python", "C++ and Python SDK"), t("Ajouter une IA à votre programme", "Add an AI to your program")],
        ["index", "#benchmarks", t("Résultats de référence", "Benchmarks"), t("Les scores, à côté de ceux d’autres outils", "The scores, beside those of other tools")],
        ["news", "", t("Nouveautés", "What’s new"), t("Plusieurs PC, export ONNX, débogage, self-play", "Several PCs, ONNX export, debugging, self-play")],
      ],
    ],
    [
      t("Exemples", "Examples"),
      [
        ["example", "", t("Tous les exemples", "All the examples"), t("Du Pong à une équipe d’avions, avec leurs tutoriels", "From Pong to a team of aircraft, with their tutorials")],
        ["models", "", t("IA entraînées", "Trained AIs"), t("Courbes d’entraînement, vidéos et durées", "Learning curves, videos and timings")],
      ],
    ],
    [
      "Documentation",
      [
        ["start", "", t("Débuter", "Get started"), t("Cinq étapes, de la démo à votre programme", "Five steps, from the demo to your program")],
        ["learn", "#tutorials", t("Tutoriels", "Tutorials"), t("Des projets guidés, rangés par objectif", "Guided projects, sorted by goal")],
        ["manual", "&page=tutorials/debug-your-ai", t("Déboguer une IA", "Debug an AI"), t("Trouver pourquoi une IA n’apprend pas", "Find why an AI does not learn")],
        ["learn", "#reference", t("Référence technique", "Technical reference"), t("Commandes, fichiers du projet et messages d’erreur", "Commands, project files and error messages")],
        ["manual", "", t("Toute la documentation", "All the documentation"), t("Tous les guides, avec la recherche", "Every guide, with the search")],
        ["index", "#questions", t("Questions fréquentes", "FAQ"), t("Installation, export et licence", "Setup, export and licensing")],
      ],
    ],
  ];
  const business = ["index", "#licence", t("Entreprise", "Business")];
  const narrow = matchMedia("(max-width: 1050px)");
  narrow.onchange = () => open(false);
  const links = [];
  function entry(parent, [p, hash, name, about]) {
    const a = anchor(parent, name, path(p, hash));
    if (about) add(a, "span", about);
    links.push([a, p, hash]);
    return a;
  }
  const groups = map.map(([name, entries]) => {
    const group = add(menu, "div", "", "group");
    const button = add(group, "button", name);
    const panel = add(group, "div", "", "panel");
    entries.forEach((one) => entry(panel, one));
    button.onclick = () =>
      unfold(group.classList.contains("open") ? null : group);
    return group;
  });
  entry(menu, business);
  // The other language: in the bar, in the menu of a phone, where the bar has no room, and at the foot of the page.
  const locales = [];
  function language(parent, cls, text) {
    const a = anchor(parent, text, "", cls);
    a.lang = t("en", "fr");
    locales.push(a);
    return a;
  }
  const download = () => [t("Télécharger", "Download"), path("downloads")];
  anchor(menu, ...download(), "spare-dl");
  language(menu, "spare-lang", t("English", "Français"));
  language(inner, "nav-lang", t("EN", "FR")).setAttribute(
    "aria-label",
    t("English", "Français"),
  );
  anchor(inner, ...download(), "dl");
  // A phone set to very large text: the bar keeps the name and the menu, and the menu holds the download.
  function fit() {
    bar.classList.remove("tight");
    const over = toggle.getBoundingClientRect().right - inner.getBoundingClientRect().right;
    bar.classList.toggle("tight", narrow.matches && over > 10.5);
  }
  fit();
  addEventListener("resize", fit);
  document.fonts?.ready.then(fit);

  const foot = add(document.body, "div", "", "sitefoot");
  foot.setAttribute("role", "contentinfo");
  const columns = add(foot, "div", "", "columns");
  const about = add(columns, "div", "", "about");
  add(about, "div", "", "nav-brand").innerHTML = brand;
  add(
    about,
    "p",
    t(
      "PPOStudio entraîne des IA pour les jeux, les robots et les simulations, sous Windows et Linux.",
      "PPOStudio trains AIs for games, robots and simulations, on Windows and Linux.",
    ),
  );
  const made = add(about, "p", "", "made");
  add(made, "i").setAttribute("aria-hidden", "true");
  made.append(t("Conçu en France", "Made in France"));
  const issues = "https://github.com/benoitfragit/ppostudio-production/issues";
  // The same families as the menu, in the same order. Each one ends with what the menu leaves out.
  const more = [
    [["index", "#versions", "Versions"], ["downloads", "", t("Télécharger", "Download")]],
    [],
    [["", issues, t("Aide et questions", "Help and questions")]],
  ];
  const families = map.map(([title, entries], i) => [title, [...entries, ...more[i]]]);
  families.push([
    business[2],
    [
      ["index", "#licence", t("Licence commerciale", "Commercial licence")],
      ["", "LICENSE.txt", t("Texte de la licence", "Licence text")],
    ],
  ]);
  for (const [title, entries] of families) {
    const column = add(columns, "div");
    add(column, "strong", title);
    for (const [p, hash, name] of entries) anchor(column, name, p ? path(p, hash) : hash);
  }
  const legal = add(foot, "div", "", "legal");
  add(legal, "span", "© 2026 benoitfragit");
  add(
    legal,
    "span",
    t("Gratuit pour un usage non commercial", "Free for noncommercial use"),
  );
  language(legal, "", t("English", "Français"));

  function unfold(chosen) {
    for (const group of groups) {
      group.classList.toggle("open", group === chosen);
      // On a phone every group is open: its name is not a button.
      const button = group.firstChild;
      button.disabled = narrow.matches;
      if (narrow.matches) button.removeAttribute("aria-expanded");
      else button.setAttribute("aria-expanded", String(group === chosen));
    }
  }
  function open(active) {
    unfold(null);
    bar.classList.toggle("open", active);
    // The page does not slide behind the menu of a phone.
    document.documentElement.classList.toggle(
      "menu-open",
      active && narrow.matches,
    );
    toggle.setAttribute("aria-expanded", String(active));
    toggle.setAttribute(
      "aria-label",
      active ? t("Fermer le menu", "Close menu") : "Menu",
    );
  }
  // The advanced demonstrations are examples with a page of their own.
  const place = ["booster", "plates", "flight", "cloudbreak"].includes(page) ? "example" : page;
  function update() {
    open(false);
    const query = new URLSearchParams(location.search);
    query.set("lang", t("en", "fr"));
    for (const locale of locales)
      locale.href = (page === "404" ? "404.html" : "") + "?" + query + location.hash;
    const route = location.hash.split("/")[0];
    const current =
      page === "learn"
        ? route === "#lesson" || !route
          ? "#tutorials"
          : route
        : route;
    for (const [a, p, hash] of links)
      if (p === place && (!hash || hash === current))
        a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    for (const group of groups)
      group.classList.toggle(
        "current",
        Boolean(group.querySelector("[aria-current]")),
      );
  }
  // In the French texts written in the pages, no line starts with : ; ! or ?
  if (lang === "fr")
    for (const part of document.querySelectorAll("[data-en]")) {
      const texts = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      while (texts.nextNode())
        texts.currentNode.data = texts.currentNode.data.replace(
          /\s([»:;!?%])/g,
          "\u00a0$1",
        );
    }
  // The other language opens at the same place: the title above the top of the window, and how far the reader is below it.
  const marks = () => [
    ...document.querySelectorAll(":is(main, footer) :is(h1, h2, h3, h4), footer"),
  ];
  const top = (e) => e.getBoundingClientRect().top + scrollY;
  const seen = (e) => e.getClientRects().length > 0;
  const folds = () => [...main.querySelectorAll("details")];
  const remember = () => {
    update();
    const all = marks();
    const shown = all.filter(seen);
    const above = shown.filter((e) => top(e) <= scrollY + 80).pop();
    const below = shown[shown.indexOf(above) + 1];
    const start = above ? top(above) : 0;
    const end = below ? top(below) : document.documentElement.scrollHeight;
    try {
      sessionStorage.setItem(
        "place",
        JSON.stringify({
          page: new URL(locales[0].href).href,
          count: all.length,
          above: all.indexOf(above),
          below: all.indexOf(below),
          part: (scrollY - start) / Math.max(1, end - start),
          open: folds().map((e) => e.open),
        }),
      );
    } catch {} // Without storage, the page opens at its top.
  };
  for (const locale of locales) locale.addEventListener("click", remember);
  (() => {
    let place;
    try {
      place = JSON.parse(sessionStorage.getItem("place"));
      sessionStorage.removeItem("place");
    } catch {}
    if (place?.page !== location.href) return;
    // The page is drawn in several times: the place is set again until it stays still, or the reader moves.
    let folded = false;
    let [last, still] = [-1, 0];
    const settle = () => {
      const all = marks();
      if (all.length !== place.count) return;
      const list = folds();
      if (!folded && list.length === place.open.length) {
        list.forEach((e, i) => (e.open = place.open[i]));
        folded = true;
      }
      const start = place.above < 0 ? 0 : top(all[place.above]);
      const end = place.below < 0 ? document.documentElement.scrollHeight : top(all[place.below]);
      const goal = Math.round(start + place.part * (end - start));
      scrollTo({ top: goal, behavior: "instant" });
      still = goal === last ? still + 1 : 0;
      last = goal;
      if (still === 15) stop();
    };
    const timer = setInterval(settle, 100);
    const stop = () => clearInterval(timer);
    setTimeout(stop, 8000);
    for (const event of ["wheel", "touchstart", "keydown", "pointerdown"])
      addEventListener(event, stop, { once: true, passive: true });
  })();
  toggle.onclick = () => open(!bar.classList.contains("open"));
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) open(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const button = bar.classList.contains("open")
      ? toggle
      : bar.querySelector(".group.open > button");
    if (!button) return;
    open(false);
    button.focus();
  });
  document.addEventListener("click", (e) => {
    if (!bar.contains(e.target)) open(false);
  });
  bar.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !bar.contains(e.relatedTarget)) open(false);
  });
  window.addEventListener("hashchange", update);
  window.addEventListener("modelchange", update);
  update();
})();
