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
    "CartPole-v1 DQN": [
      "CartPole",
      t("Tenir un bâton en équilibre", "Balance a pole"),
    ],
    "Acrobot-v1": [
      "Acrobot",
      t("Lancer un bras vers le haut", "Swing an arm up"),
    ],
    "Acrobot-v1 DQN": [
      "Acrobot",
      t("Lancer un bras vers le haut", "Swing an arm up"),
    ],
    "LunarLander-v3": [
      "LunarLander",
      t(
        "Alunir (réussi dès 200)",
        "Land on the Moon (solved: 200)",
      ),
    ],
    "Pendulum-v1 SAC": [
      "Pendulum",
      t("Dresser un pendule (SAC, réussi dès -200)", "Swing a pendulum up (SAC, solved: -200)"),
    ],
    "HalfCheetah-v4": [
      "HalfCheetah",
      t("Courir à deux pattes", "Run on two legs"),
    ],
    "HalfCheetah-v4 SAC": [
      "HalfCheetah",
      t("Courir à deux pattes", "Run on two legs"),
    ],
    "Hopper-v4": ["Hopper", t("Avancer à cloche-pied", "Hop on one leg")],
    "Hopper-v4 SAC": ["Hopper", t("Avancer à cloche-pied", "Hop on one leg")],
    "Walker2d-v4": ["Walker2d", t("Marcher debout", "Walk upright")],
    "Walker2d-v4 SAC": [
      "Walker2d",
      t("Marcher debout", "Walk upright"),
    ],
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
    const algo = row.game === "Simple Spread" ? "MAPPO" : row.game.split(" ")[1] || "PPO";
    card.dataset.algorithm = algo;
    head.children[0].textContent = title + " · " + algo;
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
  const cards = [...part.querySelectorAll(".score")];
  const algorithms = new Set(cards.map((card) => card.dataset.algorithm));
  for (const name of ["", ...algorithms]) {
    const button = make(".algorithms", "button", name || t("Tous", "All"));
    button.setAttribute("aria-pressed", String(!name));
    button.onclick = () => {
      for (const item of button.parentElement.children)
        item.setAttribute("aria-pressed", String(button === item));
      for (const card of cards)
        card.hidden = Boolean(name && name !== card.dataset.algorithm);
    };
  }
  const key = part.querySelector(".key");
  for (const [mark, meaning] of [
    ["s", t("un entraînement", "one training")],
    ["em", t("la moyenne", "the mean")],
    ["u", t("la marge à 95\u00a0%", "the 95% margin")],
  ]) {
    const item = key.appendChild(document.createElement("li"));
    item.innerHTML = `<i aria-hidden=true><${mark}></${mark}></i>`;
    item.append(meaning);
  }
  part.querySelector(".measured").textContent = t(
    `PPOStudio ${data.version}. Plus à droite, c’est mieux. « Pas d’écart démontré » ne veut pas dire « égal ».`,
    `PPOStudio ${data.version}. Further right is better. “No proven difference” does not mean “equal”.`,
  );
  if (data.run) {
    const proof = part.querySelector(".proof-run");
    proof.href = data.run;
    proof.hidden = false;
  }
  part.dataset.state = "ready";
})();
