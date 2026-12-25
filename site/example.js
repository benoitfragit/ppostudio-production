"use strict";
// The examples: a wall of films, then one page for each (example.html#starbot).
const french = lang === "fr";
const root = document.querySelector("main");
const order = Object.keys(examples);
const game = (id) => at("example", "&game=" + id);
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
  describe();
  node(
    root,
    "small",
    t("13 JEUX, 13 IA ENTRAÎNÉES", "13 GAMES, 13 TRAINED AIS"),
  );
  node(root, "h1", t("Apprenez par l’exemple", "Learn by example"));
  node(
    root,
    "p",
    t(
      "Chaque film montre une IA déjà entraînée. Ouvrez un jeu pour voir comment elle a appris, avec son réseau dessiné dans Studio et le code expliqué étape par étape.",
      "Each film shows a trained AI. Open a game to see how it learned, with its network drawn in Studio and the code explained step by step.",
    ),
    "intro",
  );
  for (const [title, text, ids] of [
    [
      t("Pour commencer", "To start"),
      t(
        "Trois jeux très courts, pour comprendre le principe.",
        "Three very short games, to get the idea.",
      ),
      ["pong", "catch", "cart"],
    ],
    [
      t("Créer son jeu", "Make your own game"),
      t(
        "Des petits jeux complets, à copier puis à modifier.",
        "Small complete games, to copy and then change.",
      ),
      ["lander", "starbot", "starteam", "walker"],
    ],
    [
      t("Brancher un jeu Python", "Plug in a Python game"),
      t(
        "Des jeux qui existent déjà, branchés sans C++.",
        "Games that already exist, plugged in without C++.",
      ),
      ["apex", "flappy", "flappyteam"],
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
      const card = link(grid, "", game(id));
      onScreen.observe(moving(card, film, name));
      node(card, "small", tech);
      node(card, "strong", name + " →");
      node(card, "span", lead);
    }
  }
}
// What each block is for, in plain words.
const roles = {
  Input: t(
    "Ce que l’IA voit. Un bloc par groupe de task.json.",
    "What the AI sees. One block for each group of task.json.",
  ),
  Concat: t(
    "Réunit plusieurs blocs en une seule liste de nombres.",
    "Joins several blocks into one list of numbers.",
  ),
  MLP: t(
    "Le cerveau. Layers et Width règlent sa taille.",
    "The brain. Layers and Width set its size.",
  ),
  "Categorical head": t(
    "La décision : un choix parmi plusieurs.",
    "The decision: one choice among several.",
  ),
  "Gaussian head": t(
    "La décision : des nombres, pour doser une commande.",
    "The decision: numbers, to measure out a control.",
  ),
  "Bernoulli head": t(
    "La décision : un bouton, oui ou non.",
    "The decision: a button, yes or no.",
  ),
  Value: t(
    "Dit si la partie est bien engagée. Il guide l’entraînement, puis ne sert plus.",
    "Says how well the game is going. It guides the training, then is no longer used.",
  ),
};
// How the network was drawn in Studio: a film, and steps that follow it.
function drawing(id, it) {
  const net = networks[id];
  const part = node(root, "section", "", "topic draw");
  part.id = "build";
  node(
    part,
    "h2",
    t("Dessinez son cerveau dans Studio", "Draw its brain in Studio"),
  );
  node(
    part,
    "p",
    it.advanced
      ? t(
          "Voici le vrai réseau de la démo, construit bloc par bloc dans l’éditeur. Aucune ligne de code : la même méthode sert pour votre jeu.",
          "This is the real network of the demo, built block by block in the editor. No line of code: the same method works for your game.",
        )
      : t(
          "Tout se fait à la souris, sans une ligne de code. Le réseau est déjà dans le ZIP ; redessinez-le pour comprendre comment il est fait.",
          "Everything is done with the mouse, without a line of code. The network is already in the ZIP; draw it again to see how it is made.",
        ),
    "intro",
  );
  const hands = node(part, "ul", "", "hands");
  for (const [does, how] of [
    [
      t("Ajouter", "Add"),
      t(
        "Cliquez sur « + Add block », puis glissez un bloc sur la grille.",
        "Click “+ Add block”, then drag a block onto the grid.",
      ),
    ],
    [
      t("Régler", "Set"),
      t(
        "Double-cliquez sur le bloc. Validez chaque valeur avec Entrée.",
        "Double-click the block. Press Enter after each value.",
      ),
    ],
    [
      t("Relier", "Wire"),
      t(
        "Tirez un fil du point « out » jusqu’à l’entrée du bloc suivant.",
        "Pull a wire from the “out” dot to the input of the next block.",
      ),
    ],
  ]) {
    const item = node(hands, "li");
    node(item, "b", does);
    node(item, "span", how);
  }
  const bench = node(part, "div", "", "bench");
  const box = node(bench, "div", "", "film");
  const video = moving(
    node(box, "div", "", "view"),
    "replays/net-" + id,
    t("Le réseau dessiné dans Studio", "The network drawn in Studio"),
  );
  [video.width, video.height] = [1050, 590];
  onScreen.observe(video);
  const keys = node(box, "div", "", "keys");
  const toggle = node(keys, "button");
  const draw = () => {
    toggle.textContent = video.paused ? "▶" : "❚❚";
    toggle.setAttribute(
      "aria-label",
      video.paused ? t("Lire", "Play") : t("Mettre en pause", "Pause"),
    );
  };
  toggle.onclick = () =>
    video.paused ? video.play().catch(() => {}) : video.pause();
  video.onplay = video.onpause = draw;
  draw();
  const large = node(keys, "button", "⤢");
  large.setAttribute("aria-label", t("Plein écran", "Full screen"));
  large.onclick = () => {
    if (video.requestFullscreen) video.requestFullscreen().catch(() => {});
    else video.webkitEnterFullscreen?.();
  };
  const steps = node(bench, "div", "", "steps");
  const rows = [];
  function row(list, time, fill) {
    const button = node(node(list, "li"), "button");
    button.type = "button";
    fill(button);
    button.onclick = () => {
      const go = () => (video.currentTime = time + 0.1);
      if (video.readyState) go();
      else video.addEventListener("loadedmetadata", go, { once: true });
      video.play().catch(() => {});
    };
    rows.push([time, button]);
  }
  if (net)
    for (const [key, title, text] of [
      ["actor", "Actor", t("Il joue.", "It plays.")],
      [
        "critic",
        "Critic",
        t(
          "Il juge les parties pendant l’entraînement. Ouvrez son onglet et recommencez.",
          "It judges the games during training. Open its tab and do it again.",
        ),
      ],
    ]) {
      node(steps, "h3", title);
      node(steps, "p", text);
      const list = node(steps, "ol");
      for (const [time, block, name, settings, wires] of net[key])
        row(list, time, (button) => {
          node(button, "strong", block);
          node(button, "span", t("nommé ", "named ")).append(
            Object.assign(document.createElement("code"), {
              textContent: name,
            }),
          );
          for (const one of settings) node(button, "em", one);
          for (const one of wires) node(button, "i", one);
        });
    }
  else {
    const list = node(steps, "ol");
    for (const [time, title, text] of it.stages)
      row(list, time, (button) => {
        node(button, "strong", title);
        node(button, "span", text);
      });
  }
  video.addEventListener("timeupdate", () => {
    const now = rows.findLast(([time]) => time <= video.currentTime + 0.05);
    for (const one of rows)
      if (one === now) one[1].setAttribute("aria-current", "step");
      else one[1].removeAttribute("aria-current");
  });
  if (net) {
    const used = new Set([...net.actor, ...net.critic].map((one) => one[1]));
    node(part, "h3", t("À quoi sert chaque bloc", "What each block is for"));
    calls(
      part,
      [...used].map((name) => [name, roles[name]]),
    );
  }
  const notes = node(part, "ul", "", "ideas");
  node(
    notes,
    "li",
    t(
      "En bas, Studio dit ce qui manque encore. Quand tout est relié, il affiche « Ready to train ».",
      "At the bottom, Studio says what is still missing. When everything is wired, it shows “Ready to train”.",
    ),
  );
  if (!it.advanced)
    node(
      notes,
      "li",
      t(
        "Pour repartir d’une grille vide : ouvrez le dossier de l’exemple dans Studio, page « Network », entourez tous les blocs à la souris et appuyez sur Suppr, dans « Critic » puis dans « Actor ».",
        "To start from an empty grid: open the folder of the example in Studio, page “Network”, draw a box around all the blocks with the mouse and press Delete, in “Critic” and then in “Actor”.",
      ),
    );
  if (["starteam", "flappyteam", "copilot"].includes(id))
    node(
      notes,
      "li",
      t(
        "Une seule partie s’écrit à la main : « team_critic », six lignes de network.json qui montrent toute l’équipe au Critic.",
        "Only one part is written by hand: “team_critic”, six lines of network.json that show the whole team to the Critic.",
      ) +
        (it.advanced
          ? ""
          : t(
              " Elles sont déjà dans le ZIP.",
              " They are already in the ZIP.",
            )),
    );
  node(
    notes,
    "li",
    t(
      "Gardez les mêmes noms et le même ordre si vous voulez rejouer une IA déjà entraînée : elle s’en souvient.",
      "Keep the same names and the same order if you want to replay an AI that is already trained: it remembers them.",
    ),
  );
  node(
    part,
    "div",
    t(
      "✓ Dessiné à la souris dans Studio 2.0.1, puis comparé : identique au réseau de l’exemple.",
      "✓ Drawn with the mouse in Studio 2.0.1, then compared: identical to the network of the example.",
    ),
    "proof",
  );
}
async function page(id) {
  const it = examples[id];
  describe(it.name + " · " + it.tech + " · PPOStudio", it.lead, "game=" + id);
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
  if (networks[id] || it.stages) drawing(id, it);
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
        ? `python3 -m venv .venv\n.venv/bin/python -m pip install ${it.python}\n`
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
  const more = link(root, "", game(next), "next");
  node(more, "small", t("Exemple suivant", "Next example"));
  node(more, "strong", examples[next].name + " →");
}
async function show() {
  root.dataset.state = "";
  root.replaceChildren();
  // example.html?game=pong#build, or the older example.html#pong/build
  let [id, part] = location.hash.slice(1).split("/");
  if (!Object.hasOwn(examples, id))
    [id, part] = [new URLSearchParams(location.search).get("game"), id];
  if (Object.hasOwn(examples, id)) await page(id);
  else wall();
  if (part === "build") document.querySelector("#build")?.scrollIntoView();
  else scrollTo(0, 0);
  root.dataset.state = "ready";
}
addEventListener("hashchange", show);
show();
