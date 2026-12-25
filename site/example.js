"use strict";
// The examples: a wall of films, then one page for each (example.html#starbot).
const french = lang === "fr";
const root = document.querySelector("main");
const order = Object.keys(examples);
function moving(parent, name, label) {
  const video = node(parent, "video");
  [video.width, video.height] = [960, 540];
  video.muted = video.loop = video.playsInline = true;
  video.preload = "none";
  video.poster = name + ".jpg";
  video.setAttribute("aria-label", label);
  for (const type of ["webm", "mp4"]) {
    const source = node(video, "source");
    source.src = name + "." + type;
    source.type = "video/" + type;
  }
  return video;
}
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const onScreen = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (!isIntersecting) target.pause();
      else if (!calm) target.play().catch(() => {});
  },
  { threshold: 0.3 },
);
function wall() {
  document.title = t("Exemples", "Examples") + " · PPOStudio";
  node(
    root,
    "small",
    t("12 JEUX, 12 IA ENTRAÎNÉES", "12 GAMES, 12 TRAINED AIS"),
  );
  node(root, "h1", t("Apprenez par l’exemple", "Learn by example"));
  node(
    root,
    "p",
    t(
      "Chaque film montre une IA déjà entraînée. Ouvrez un jeu pour voir comment elle a appris, avec le code expliqué étape par étape.",
      "Each film shows a trained AI. Open a game to see how it learned, with the code explained step by step.",
    ),
    "intro",
  );
  for (const [title, text, ids] of [
    [
      t("Pour commencer", "To start"),
      t("Rien ou presque à programmer.", "Little or nothing to program."),
      ["pong", "catch", "flappy"],
    ],
    [
      t("Créer son jeu", "Make your own game"),
      t(
        "Des petits jeux complets, à copier puis à modifier.",
        "Small complete games, to copy and then change.",
      ),
      ["lander", "cart", "starbot"],
    ],
    [
      t("Aller plus loin", "Go further"),
      t(
        "Jouer en équipe, ou animer un corps avec de la physique.",
        "Play as a team, or move a body with physics.",
      ),
      ["starteam", "flappyteam", "walker"],
    ],
    [
      t("Démos avancées", "Advanced demos"),
      t(
        "Des jeux plus grands, pour voir jusqu’où va la même méthode.",
        "Larger games, to see how far the same method goes.",
      ),
      ["pilot", "copilot", "flight"],
    ],
  ]) {
    const section = node(root, "section", "", "topic shelf");
    node(section, "h2", title);
    node(section, "p", text, "intro");
    const grid = node(section, "div", "", "wall");
    for (const id of ids) {
      const { name, tech, film, lead } = examples[id];
      const card = link(grid, "", "#" + id);
      onScreen.observe(moving(card, film, name));
      node(card, "small", tech);
      node(card, "strong", name + " →");
      node(card, "span", lead);
    }
  }
}
async function page(id) {
  const it = examples[id];
  document.title = it.name + " · PPOStudio";
  const files = await kitFiles(id, it.advanced ? "advanced/" : "examples/");
  root.replaceChildren();
  link(
    root,
    t("← Tous les exemples", "← All the examples"),
    at("example"),
    "all",
  );
  node(root, "small", it.tech);
  node(root, "h1", it.name);
  node(root, "p", it.lead, "intro");
  const box = node(root, "div", "", "film stage");
  const video = moving(box, it.film, it.name);
  video.controls = true;
  onScreen.observe(video);
  const trio = node(root, "div", "", "trio");
  for (const [title, text] of [
    [t("Elle voit", "It sees"), it.sees],
    [t("Elle agit", "It acts"), it.does],
    [t("Elle gagne", "It earns"), it.earns],
  ]) {
    const card = node(trio, "div");
    node(card, "h2", title);
    node(card, "p", text);
  }
  const brain = node(root, "div", "", "brain");
  brain.setAttribute("role", "img");
  brain.setAttribute(
    "aria-label",
    t("Le réseau : ", "The network: ") + it.net.join(" → "),
  );
  it.net.forEach((text, i) => {
    const cell = node(brain, "div");
    node(
      cell,
      "small",
      [
        t("Entrées", "Inputs"),
        t("Réseau", "Network"),
        t("Décision", "Decision"),
      ][i],
    );
    node(cell, "span", text);
  });
  const code = node(root, "section", "", "topic");
  node(code, "h2", t("Le code, étape par étape", "The code, step by step"));
  if (it.advanced)
    node(
      code,
      "p",
      t(
        "Extraits simplifiés de la démo, pour montrer l’idée. « … » remplace ce qui a été coupé.",
        "Simplified excerpts from the demo, to show the idea. “…” stands for what was cut.",
      ),
      "intro",
    );
  it.code.forEach(([title, text, file, from, to, end = ""], i) => {
    const step = node(code, "div", "", "step");
    const words = node(step, "div");
    node(words, "b", String(i + 1));
    node(words, "h3", title);
    node(words, "p", text);
    const whole = files[file].trim();
    codeBlock(
      step,
      from
        ? excerpt(whole, from, to).replace(/,$/, end ? "," : "") + end
        : whole,
      file,
      french,
    );
  });
  if (it.run) {
    const run = node(root, "section", "", "topic");
    node(run, "h2", t("Lancez-le chez vous", "Run it at home"));
    node(
      run,
      "p",
      it.runText ||
        t(
          "Téléchargez PPOStudio et le ZIP de l’exemple, puis ouvrez un terminal dans son dossier.",
          "Download PPOStudio and the ZIP of the example, then open a terminal in its folder.",
        ),
      "intro",
    );
    const build = it.build
      ? 'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"\ncmake --build build --config Release\n'
      : it.python
        ? "python3 -m venv .venv\n.venv/bin/python -m pip install flappy-bird-gymnasium==0.4.0\n"
        : id === "walker"
          ? 'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$HOME/ppostudio"\n'
          : "";
    codeBlock(run, build + it.run, "Terminal", french);
  }
  const result = node(root, "section", "", "topic");
  node(result, "h2", t("Le résultat mesuré", "The measured result"));
  node(result, "div", "✓ " + it.proof, "proof");
  node(
    result,
    "h3",
    it.advanced
      ? t("Et dans votre jeu ?", "And in your game?")
      : t("À vous de jouer", "Your turn"),
  );
  const list = node(result, "ul", "", "ideas");
  for (const idea of it.ideas) node(list, "li", idea);
  const actions = node(result, "div", "", "actions");
  if (it.advanced)
    link(
      actions,
      t("Voir toute la démo", "See the whole demo"),
      at(it.demo),
      "cta",
    );
  else {
    link(
      actions,
      t("Télécharger le ZIP", "Download the ZIP"),
      "examples/" + id + ".zip",
      "cta",
    ).download = "";
    link(
      actions,
      t("Parcourir les fichiers", "Browse the files"),
      at("learn", "#example/" + id),
      "outline",
    );
  }
  if (it.lesson)
    link(
      actions,
      t("Suivre le tutoriel", "Follow the tutorial"),
      at("learn", "#lesson/" + id),
      "outline",
    );
  link(actions, t("Page du SDK", "SDK page"), at("api"), "outline");
  const next = order[(order.indexOf(id) + 1) % order.length];
  const more = link(root, "", "#" + next, "next");
  node(more, "small", t("Exemple suivant", "Next example"));
  node(more, "strong", examples[next].name + " →");
}
async function show() {
  root.dataset.state = "";
  root.replaceChildren();
  const id = location.hash.slice(1);
  if (Object.hasOwn(examples, id)) await page(id);
  else wall();
  scrollTo(0, 0);
  root.dataset.state = "ready";
}
addEventListener("hashchange", show);
show();
