"use strict";
// How a network was drawn in Studio: the film, and steps that follow it. Used by the examples, the tutorials and the demos.
// The page brings t and node; networks.js brings the blocks.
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
const onScreen = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries)
      if (!isIntersecting) target.pause();
      else if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        target.play().catch(() => {});
  },
  { threshold: 0.3 },
);
// The network of the copilot is large: its film is told by parts. [second in the film, title, text]
const copilotStages = () => [
  [
    0.0,
    t("Les neuf entrées", "The nine inputs"),
    t(
      "Un bloc Input par groupe : son vol, son circuit, les équipiers, les adversaires, les distances. Un Concat réunit ce qu’il sait de lui-même.",
      "One Input block for each group: its flight, its circuit, the mates, the opponents, the distances. A Concat joins what it knows about itself.",
    ),
  ],
  [
    15.3,
    t("Regarder les adversaires", "Look at the opponents"),
    t(
      "Entity encoder résume chaque ligne de la liste. Masked attention choisit qui regarder, deux Masked pool gardent la moyenne et le maximum.",
      "Entity encoder sums up each row of the list. Masked attention chooses who to look at, two Masked pools keep the mean and the maximum.",
    ),
  ],
  [
    23.6,
    t("Regarder les équipiers", "Look at the mates"),
    t(
      "Les cinq mêmes blocs, branchés sur la liste des équipiers.",
      "The same five blocks, wired to the list of mates.",
    ),
  ],
  [
    31.2,
    t("Les objectifs", "The objectives"),
    t(
      "La même idée en plus court : un Entity encoder et deux Masked pool.",
      "The same idea, shorter: one Entity encoder and two Masked pools.",
    ),
  ],
  [
    36.4,
    t("Les distances tout autour", "The distances all around"),
    t(
      "Deux Conv 2D lisent le radar de distances comme une petite image, puis un Dense en garde 32 nombres.",
      "Two Conv 2D read the scan of distances like a small picture, then a Dense keeps 32 numbers of it.",
    ),
  ],
  [
    43.3,
    t("La décision", "The decision"),
    t(
      "Un Concat réunit les dix branches. Un MLP de 2 × 128 décide : Gaussian head donne le but du pilote, Bernoulli head le bouton.",
      "A Concat joins the ten branches. An MLP of 2 × 128 decides: Gaussian head gives the goal of the pilot, Bernoulli head the button.",
    ),
  ],
  [
    51.8,
    t("Le Critic", "The Critic"),
    t(
      "Onglet Critic : cinq entrées sur toute l’équipe, un MLP de 2 × 256 et un bloc Value. Il ne sert que pendant l’entraînement.",
      "Critic tab: five inputs about the whole team, an MLP of 2 × 256 and a Value block. It is only used during training.",
    ),
  ],
  [
    62.4,
    t("Ce que le Critic reçoit de l’équipe", "What the Critic receives from the team"),
    t(
      "Le panneau « Team critic » : le bloc « features » décrit un avion, et chaque entrée du Critic se choisit dans une liste.",
      "The “Team critic” panel: the “features” block describes one aircraft, and each input of the Critic is chosen in a list.",
    ),
  ],
];
/** The film replays/net-<id> and its steps: a click on a step goes to its moment. */
function networkFilm(parent, id) {
  const net = networks[id];
  const bench = node(parent, "div", "", "bench");
  const box = node(bench, "div", "", "film");
  const video = moving(
    node(box, "div", "", "view"),
    "replays/net-" + id,
    t("Le réseau dessiné dans Studio", "The network drawn in Studio"),
  );
  [video.width, video.height] = [1076, 604];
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
      ["actor", "Actor", t("Ce réseau choisit les actions.", "This network chooses the actions.")],
      [
        "critic",
        "Critic",
        t(
          "Ce réseau évalue la situation pendant l’entraînement. Il se construit de la même façon, dans l’onglet « Critic ».",
          "This network evaluates the situation during training. Build it the same way, in the “Critic” tab.",
        ),
      ],
      [
        "team",
        "Team critic",
        t(
          "Ce panneau de l’onglet « Critic » indique ce que l’évaluation reçoit de toute l’équipe. Chaque ligne se choisit dans une liste.",
          "This panel of the “Critic” tab says what the evaluation receives from the whole team. Each line is chosen in a list.",
        ),
      ],
    ]) {
      if (!net[key]) continue;
      node(steps, "h3", title);
      node(steps, "p", text);
      const list = node(steps, "ol");
      for (const [time, block, name, settings, wires] of net[key])
        row(list, time, (button) => {
          node(button, "strong", block);
          button.lastChild.append(
            Object.assign(document.createElement("code"), {
              textContent: name,
            }),
          );
          node(button, "span", [...settings, ...wires].join(" · "));
        });
    }
  else {
    const list = node(steps, "ol");
    for (const [time, title, text] of copilotStages())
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
}
