"use strict";
// The benchmark on the home page: every training of PPOStudio beside the scores that others published. The data is benchmarks.json.
(async () => {
  const part = document.querySelector("#benchmarks");
  const data = await (
    await fetch("benchmarks.json", { cache: "no-cache" })
  ).json();
  const about = {
    "CartPole-v1": [
      "CartPole",
      t("Tenir un bâton en équilibre", "Balance a pole"),
    ],
    "Acrobot-v1": [
      "Acrobot",
      t("Lancer un bras vers le haut", "Swing an arm up"),
    ],
    "LunarLander-v3": [
      "LunarLander",
      t("Poser un module lunaire", "Land a lunar module"),
    ],
    "HalfCheetah-v4": [
      "HalfCheetah",
      t("Courir à deux pattes", "Run on two legs"),
    ],
    "Hopper-v4": ["Hopper", t("Avancer à cloche-pied", "Hop on one leg")],
    "Walker2d-v4": ["Walker2d", t("Marcher debout", "Walk upright")],
    "Simple Spread": [
      "Simple Spread",
      t("Se répartir à trois (MAPPO)", "Spread out, three agents (MAPPO)"),
    ],
  };
  // What the test lets us say, and nothing more: a gap smaller than its margin proves nothing.
  const verdicts = {
    above: t("Au-dessus du score publié", "Above the published score"),
    same: t("Pas d’écart démontré", "No proven difference"),
    below: t("En dessous du score publié", "Below the published score"),
  };
  const number = (value) =>
    value.toLocaleString(en ? "en" : "fr", {
      maximumFractionDigits: Math.abs(value) < 1000 ? 1 : 0,
    });
  // One scale for each game, from random play to the best number drawn.
  for (const row of data.games) {
    const [title, goal] = about[row.game];
    const { mean, name, interval = 0 } = row.reference;
    const scores = row.runs.map((run) => run[row.measure]);
    const start = Math.min(row.random, ...scores);
    const top = Math.max(...scores, row.mean + row.interval, mean + interval);
    const at = (value) => (100 * (value - start)) / (top - start) + "%";
    const card = make(".scores", "div", "");
    card.className = "score " + row.verdict.replace(" ", "-");
    const head = card.appendChild(document.createElement("div"));
    head.innerHTML = "<h3></h3><p></p><b></b>";
    head.children[0].textContent = title;
    head.children[1].textContent = goal;
    head.children[2].textContent =
      verdicts[row.verdict] ||
      t(
        `Réussi ${row.reached} fois sur\u00a0${row.seeds}`,
        `Solved ${row.reached} times out of\u00a0${row.seeds}`,
      );
    for (const [who, value, margin, dots, cls] of [
      ["PPOStudio", row.mean, row.interval, scores, "ours"],
      [name, mean, interval, [], "theirs"],
    ]) {
      const line = card.appendChild(document.createElement("div"));
      line.className = "line " + cls;
      line.innerHTML = "<span></span><i aria-hidden=true></i><strong></strong>";
      line.children[0].textContent = who;
      const track = line.children[1];
      const put = (tag, value) => {
        const mark = track.appendChild(document.createElement(tag));
        mark.style.left = at(value);
        return mark;
      };
      if (margin)
        put("u", Math.max(start, value - margin)).style.right =
          `calc(100% - ${at(value + margin)})`;
      for (const score of dots) put("s", score);
      put("em", value);
      line.children[2].textContent = number(value);
    }
  }
  part.querySelector(".measured").textContent = t(
    `PPOStudio ${data.version}. Un point : un entraînement complet, parti de zéro. Le trait vertical est la moyenne ; la bande montre où se trouve sans doute la vraie moyenne (marge à 95 %). L’échelle part du score d’une IA qui agit au hasard, et plus à droite, c’est mieux. « Pas d’écart démontré » ne veut pas dire « égal » : les deux scores sont trop proches, ou trop variables, pour conclure. Deux bandes peuvent se chevaucher un peu alors que l’écart est démontré : le test porte sur l’écart lui-même. LunarLander est réussi à partir de 200 ; son score publié vient d’un seul entraînement, sur la version précédente du jeu.`,
    `PPOStudio ${data.version}. A dot: one complete training, from nothing. The vertical line is the mean; the band shows where the true mean probably lies (95% margin). The scale starts at the score of random actions, and further right is better. “No proven difference” does not mean “equal”: the two scores are too close, or vary too much, to conclude. Two bands can overlap slightly and the gap still be proven: the test looks at the gap itself. LunarLander is solved from 200; its published score comes from a single training, on the previous version of the game.`,
  );
  if (data.run) {
    const proof = part.querySelector(".proof-run");
    proof.href = data.run;
    proof.hidden = false;
  }
  part.dataset.state = "ready";
})();
