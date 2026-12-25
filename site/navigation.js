(() => {
  const bar = document.querySelector(".topbar");
  const page = bar.dataset.page;
  const lang = document.documentElement.lang;
  const t = (fr, en) => (lang === "fr" ? fr : en);
  function anchor(parent, text, href, cls = "") {
    const a = document.createElement("a");
    a.textContent = text;
    a.href = href;
    a.className = cls;
    parent.append(a);
    return a;
  }
  const inner = document.createElement("div");
  inner.className = "nav-inner";
  bar.append(inner);
  const path = (p, hash = "") =>
    p === page && hash ? hash : p + ".html?lang=" + lang + hash;
  const logo = anchor(inner, "", path("index"), "nav-brand");
  logo.innerHTML =
    '<img src="mark.svg" width="31" height="31" alt="">PPO<span>Studio</span>';
  const toggle = document.createElement("button");
  toggle.className = "burger";
  toggle.setAttribute("aria-controls", "menu");
  toggle.innerHTML =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  const menu = document.createElement("div");
  menu.id = "menu";
  menu.setAttribute("role", "navigation");
  menu.setAttribute(
    "aria-label",
    t("Navigation principale", "Main navigation"),
  );
  const routes = [
    ["start", "", t("Débuter", "Start")],
    ["studio", "", t("L’éditeur", "The editor")],
    ["index", "#gallery", t("Démos", "Demos")],
    ["learn", "#tutorials", t("Tutoriels", "Tutorials")],
    ["learn", "#examples", t("Exemples", "Examples")],
    ["api", "", t("SDK", "SDK")],
    ["learn", "#reference", t("Référence", "Reference")],
    ["index", "#licence", t("Licence", "Licence")],
  ];
  inner.append(toggle, menu);
  const links = routes.map(([p, hash, name]) =>
    anchor(menu, name, path(p, hash)),
  );
  const locale = anchor(inner, t("EN", "FR"), "", "nav-lang");
  locale.setAttribute("aria-label", t("English", "Français"));
  anchor(inner, t("Télécharger", "Download"), path("downloads"), "dl");
  const foot = document.createElement("div");
  foot.className = "sitefoot";
  foot.setAttribute("role", "contentinfo");
  document.body.append(foot);
  const row = document.createElement("div");
  row.textContent = "© 2026 benoitfragit";
  foot.append(row);
  anchor(row, t("Guides rapides", "Quick guides"), path("guides"));
  anchor(row, t("Guides complets", "Complete guides"), path("manual"));
  anchor(row, "Versions", path("index", "#versions"));
  anchor(row, t("Licence", "Licence"), "LICENSE.txt");
  anchor(
    row,
    t("Aide ↗", "Help ↗"),
    "https://github.com/benoitfragit/ppostudio-production/issues",
  );
  function open(active) {
    bar.classList.toggle("open", active);
    toggle.setAttribute("aria-expanded", String(active));
    toggle.setAttribute(
      "aria-label",
      active ? t("Fermer le menu", "Close menu") : "Menu",
    );
  }
  function update() {
    open(false);
    locale.href = "?lang=" + t("en", "fr") + location.hash;
    const route = location.hash.split("/")[0];
    const current =
      page === "learn"
        ? route === "#lesson" || !route
          ? "#tutorials"
          : route === "#example"
            ? "#examples"
            : route
        : page === "guides"
          ? ""
          : route;
    links.forEach((a, i) => {
      if (routes[i][0] === page && (!routes[i][1] || routes[i][1] === current))
        a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }
  toggle.onclick = () => open(!bar.classList.contains("open"));
  menu.onclick = () => open(false);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && bar.classList.contains("open")) {
      open(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (!bar.contains(e.target)) open(false);
  });
  bar.addEventListener("focusout", (e) => {
    if (e.relatedTarget && !bar.contains(e.relatedTarget)) open(false);
  });
  window.addEventListener("hashchange", update);
  update();
})();
