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

  // [page, part of the page, name, what is there]
  const product = [
    [
      "studio",
      "",
      t("L’éditeur", "The editor"),
      t("Créer un réseau, l’entraîner et suivre ses progrès", "Build a network, train it and follow its progress"),
    ],
    ["news", "", t("Nouveautés 2.7 et 2.8", "New in 2.7 and 2.8"), t("Déboguer une IA, self-play, curriculum, export", "Debug an AI, self-play, curriculum, export")],
    ["index", "#gallery", t("Modèles par catégorie", "Models by category"), t("Vidéos et démos interactives", "Videos and interactive demos")],
    [
      "models",
      "",
      t("IA entraînées", "Trained AIs"),
      t("Courbes d’entraînement et vidéos", "Learning curves and videos"),
    ],
    ["index", "#editor", t("Créer un réseau", "Build a network"), t("Assembler les blocs dans l’éditeur", "Assemble the blocks in the editor")],
    [
      "models",
      "#timings",
      t("Performances", "Performance"),
      t("Durées d’entraînement et temps de calcul", "Training and computing times"),
    ],
    [
      "index",
      "#versions",
      "Versions",
      t("L’historique de chaque version", "The history of each version"),
    ],
  ];
  const learning = [
    [
      "start",
      "",
      t("Débuter", "Get started"),
      t(
        "Le parcours en cinq étapes, de la démo à votre programme",
        "The five-step path, from the demo to your program",
      ),
    ],
    [
      "learn",
      "#tutorials",
      t("Tutoriels", "Tutorials"),
      t("Des projets guidés, rangés par objectif", "Guided projects, sorted by goal"),
    ],
    [
      "manual",
      "&page=tutorials/debug-your-ai",
      t("Déboguer votre IA", "Debug your AI"),
      t("Trouver pourquoi une IA n’apprend pas", "Find why an AI does not learn"),
    ],
    [
      "manual",
      "",
      t("Toute la documentation", "All the documentation"),
      t("DLL, observations, récompenses, fichiers", "DLL, observations, rewards, files"),
    ],
    [
      "learn",
      "#reference",
      t("Référence", "Reference"),
      t("Commandes et réglages", "Commands and settings"),
    ],
    ["index", "#questions", t("Questions fréquentes", "FAQ"), t("Installation, export et licence", "Setup, export and licensing")],
  ];
  const narrow = matchMedia("(max-width: 1050px)");
  narrow.onchange = () => open(false);
  const links = [];
  function entry(parent, [p, hash, name, about]) {
    const a = anchor(parent, name, path(p, hash));
    if (about) add(a, "span", about);
    links.push([a, p, hash]);
  }
  const groups = [
    ["Studio", product],
    ["Documentation", learning],
  ].map(([name, entries]) => {
    const group = add(menu, "div", "", "group");
    const button = add(group, "button", name);
    const panel = add(group, "div", "", "panel");
    entries.forEach((one) => entry(panel, one));
    button.onclick = () =>
      unfold(group.classList.contains("open") ? null : group);
    return group;
  });
  entry(menu, ["example", "", t("Exemples", "Examples")]);
  menu.insertBefore(menu.lastChild, groups[1]);
  entry(menu, ["api", "", "SDK"]);
  entry(menu, ["index", "#benchmarks", "Benchmarks"]);
  entry(menu, ["index", "#licence", t("Entreprise", "Business")]);
  const locale = anchor(inner, t("EN", "FR"), "", "nav-lang");
  locale.setAttribute("aria-label", t("English", "Français"));
  anchor(inner, t("Télécharger", "Download"), path("downloads"), "dl");

  const foot = add(document.body, "div", "", "sitefoot");
  foot.setAttribute("role", "contentinfo");
  const columns = add(foot, "div", "", "columns");
  const about = add(columns, "div");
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
  for (const [title, entries] of [
    [
      t("Produit", "Product"),
      [...product, ["index", "#benchmarks", "Benchmarks"], ["downloads", "", t("Télécharger", "Download")]],
    ],
    ["Documentation", [["example", "", t("Exemples", "Examples")], ...learning]],
    [
      t("Développeurs et entreprises", "Developers and companies"),
      [
        ["api", "", t("SDK C++ et Python", "C++ and Python SDK")],
        ["index", "#autonomous", t("Intégration", "Integration")],
        ["index", "#licence", t("Licence commerciale", "Commercial licence")],
      ],
    ],
  ]) {
    const column = add(columns, "div");
    add(column, "strong", title);
    for (const [p, hash, name] of entries) anchor(column, name, path(p, hash));
  }
  anchor(
    columns.lastChild,
    t("Texte de la licence", "Licence text"),
    "LICENSE.txt",
  );
  anchor(
    columns.lastChild,
    t("Aide et questions", "Help and questions"),
    issues,
  );
  const legal = add(foot, "div", "", "legal");
  add(legal, "span", "© 2026 benoitfragit");
  add(
    legal,
    "span",
    t("Gratuit pour un usage non commercial", "Free for noncommercial use"),
  );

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
  const place = ["booster", "flight", "cloudbreak"].includes(page) ? "example" : page;
  function update() {
    open(false);
    const query = new URLSearchParams(location.search);
    query.set("lang", t("en", "fr"));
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
  locale.addEventListener("click", () => {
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
          page: new URL(locale.href).href,
          count: all.length,
          above: all.indexOf(above),
          below: all.indexOf(below),
          part: (scrollY - start) / Math.max(1, end - start),
          open: folds().map((e) => e.open),
        }),
      );
    } catch {} // Without storage, the page opens at its top.
  });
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
