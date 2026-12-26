"use strict";
// The benchmark on the home page: PPOStudio beside the scores that others published. The data is benchmarks.json.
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
  const verdicts = {
    above: t("Au-dessus", "Above"),
    same: t("À égalité", "On a par"),
    below: t("En dessous", "Below"),
  };
  // A reference made of one training gives no verdict: the game counts as solved from its official score.
  const verdict = (row) =>
    row.verdict !== "not compared"
      ? [row.verdict, verdicts[row.verdict]]
      : row.mean >= row.floor
        ? ["above", t("Résolu", "Solved")]
        : ["below", t("Non résolu", "Not solved")];
  const number = (value) =>
    value.toLocaleString(en ? "en" : "fr", {
      maximumFractionDigits: Math.abs(value) < 1000 ? 1 : 0,
    });
  const list = part.querySelector(".scores");
  // A bar starts at the score of random play. Both bars of a game share one scale.
  for (const row of data.games) {
    const [title, goal] = about[row.game];
    const { mean, name } = row.reference;
    const top = Math.max(row.mean, mean) - row.random;
    const card = make(".scores", "div", "");
    const [level, label] = verdict(row);
    card.className = "score " + level;
    const head = card.appendChild(document.createElement("div"));
    head.innerHTML = "<h3></h3><p></p><b></b>";
    head.children[0].textContent = title;
    head.children[1].textContent = goal;
    head.children[2].textContent = label;
    for (const [who, value, cls] of [
      ["PPOStudio", row.mean, "ours"],
      [name, mean, "theirs"],
    ]) {
      const line = card.appendChild(document.createElement("div"));
      line.className = "line " + cls;
      line.innerHTML = "<span></span><i><u></u></i><strong></strong>";
      line.children[0].textContent = who;
      line.querySelector("u").style.width =
        Math.max(1, (100 * (value - row.random)) / top) + "%";
      line.children[2].textContent = number(value);
    }
  }
  part.querySelector(".measured").textContent = t(
    `PPOStudio ${data.version}, ${data.games[0].seeds} entraînements par épreuve, moyenne de tous. « À égalité » : l’écart est trop petit face à la dispersion des entraînements pour conclure. Plus la barre est longue, mieux c’est ; elle part du score d’une IA qui agit au hasard. Les scores publiés sont des moyennes de quelques entraînements, parfois un seul ; LunarLander a changé de version depuis.`,
    `PPOStudio ${data.version}, ${data.games[0].seeds} trainings per task, the mean of them all. “On a par”: the gap is too small beside the spread of the trainings to conclude. The longer the bar the better; it starts at the score of random actions. The published scores are means of a few trainings, sometimes a single one; LunarLander has changed version since.`,
  );
  if (data.run) {
    const proof = part.querySelector(".proof-run");
    proof.href = data.run;
    proof.hidden = false;
  }
  part.dataset.state = "ready";
})();
