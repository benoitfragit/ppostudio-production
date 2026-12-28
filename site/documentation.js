(() => {
  const page = document.querySelector(".topbar").dataset.page;
  const main = document.querySelector("main");
  const lang = document.documentElement.lang;
  const label = (fr, en) => lang === "fr" ? fr : en;
  const url = (file, suffix = "") => file + ".html?lang=" + lang + suffix;
  const groups = [
    [label("Prise en main", "Getting started"), [
      ["start", label("Premier entraînement", "First training run"), url("start")],
      ["learn", label("Tutoriels", "Tutorials"), url("learn", "#tutorials")],
      ["guides", label("Guides pratiques", "Practical guides"), url("guides", "&view=guides")],
    ]],
    [label("Connecter votre simulation", "Connect your simulation"), [
      ["library", label("Ce que votre DLL doit fournir", "What your DLL must provide"), url("manual", "&page=reference/your-library")],
      ["api", "SDK C++", url("api")],
      ["export", label("Export C99", "C99 export"), url("api", "#export")],
    ]],
    [label("Référence", "Reference"), [
      ["reference", label("Commandes et fichiers", "Commands and files"), url("learn", "#reference")],
      ["manual", label("Toute la documentation", "All the documentation"), url("manual")],
      ["help", label("Dépannage", "Troubleshooting"), url("manual", "&section=help")],
    ]],
  ];
  const layout = document.createElement("div");
  layout.className = "doc-layout";
  const nav = document.createElement("nav");
  nav.className = "doc-nav";
  nav.setAttribute("aria-label", "Documentation");
  const heading = document.createElement("strong");
  heading.textContent = "Documentation";
  const select = document.createElement("select");
  select.setAttribute("aria-label", label("Parcours documentaire", "Documentation section"));
  // A nested page must be able to navigate back to its own parent section.
  const current = new Option(label("Changer de section", "Choose section"), "");
  current.disabled = true;
  current.hidden = true;
  select.append(current);
  nav.append(heading, select);
  const links = new Map();
  for (const [title, entries] of groups) {
    const group = document.createElement("div");
    const name = document.createElement("span");
    name.className = "doc-group";
    name.textContent = title;
    group.append(name);
    const options = document.createElement("optgroup");
    options.label = title;
    for (const [key, text, href] of entries) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = text;
      group.append(a);
      options.append(new Option(text, href));
      links.set(key, a);
    }
    nav.append(group);
    select.append(options);
  }
  select.onchange = () => location.assign(select.value);
  main.before(layout);
  layout.append(nav, main);
  function update() {
    const params = new URLSearchParams(location.search);
    let active = page;
    if (page === "manual" && params.get("section") === "help") active = "help";
    if (page === "learn" && location.hash.split("/")[0] === "#reference") active = "reference";
    if (page === "api" && location.hash === "#export") active = "export";
    for (const [key, a] of links) {
      if (key === active) {
        a.setAttribute("aria-current", "page");
        select.value = a.getAttribute("href");
      } else a.removeAttribute("aria-current");
    }
    // A chapter or lesson already has its own persistent table of contents.
    const reader = (page === "manual" && params.has("page")) ||
      (page === "learn" && /^#(lesson|example)\//.test(location.hash));
    layout.classList.toggle("doc-reader", reader);
    if (reader) select.value = "";
  }
  update();
  addEventListener("hashchange", update);
})();
