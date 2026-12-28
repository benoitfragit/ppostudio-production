"use strict";
// The audit of the version offered, written in quality.json by the build that publishes it. Without one, nothing is shown.
(async () => {
  const part = document.querySelector("#audit");
  const { version, passed, checks } = await (
    await fetch("quality.json", { cache: "no-cache" })
  ).json();
  part.dataset.state = "ready";
  if (!passed) return;
  const count = (value) => value.toLocaleString(en ? "en" : "fr");
  part.querySelector(".lead").textContent = t(
    `Le SDK Linux de PPOStudio ${version} a réussi tous ces contrôles avant sa publication. Une version qui échoue à l’un d’eux n’est pas publiée.`,
    `The Linux SDK of PPOStudio ${version} passed all these checks before its release. A version that fails any of them is not released.`,
  );
  const about = {
    "reference:Stable-Baselines3": () => [
      t("Calculs comparés à Stable-Baselines3", "Computations compared with Stable-Baselines3"),
      t(
        "Une mise à jour de PPO, de DQN et de SAC donne le même résultat que Stable-Baselines3, aux arrondis près.",
        "One update of PPO, DQN and SAC gives the same result as Stable-Baselines3, up to rounding.",
      ),
    ],
    "reference:PyTorch": (check) => [
      t("Réseaux et MAPPO comparés à PyTorch", "Networks and MAPPO compared with PyTorch"),
      t(
        `${check.comparisons} comparaisons, des convolutions au LSTM, donnent le même résultat aux arrondis près.`,
        `${check.comparisons} comparisons, from convolutions to the LSTM, give the same result up to rounding.`,
      ),
    ],
    export: (check) => [
      t("Code C exporté comparé au réseau d’origine", "Exported C code compared with the original network"),
      t(
        `${count(check.decisions)} décisions ont été comparées. Elles sont toutes identiques.`,
        `${count(check.decisions)} decisions were compared. They are all identical.`,
      ),
    ],
    reproducibility: () => [
      t("Entraînement reproductible", "Reproducible training"),
      t(
        "La même graine aléatoire donne exactement le même modèle, quel que soit le nombre de threads.",
        "The same random seed gives exactly the same model, whatever the number of threads.",
      ),
    ],
    kills: (check) => [
      t("Reprise après un arrêt brutal", "Recovery after a sudden stop"),
      t(
        `${count(check.kills)} entraînements ont été arrêtés de force, sans perdre une seule sauvegarde.`,
        `${count(check.kills)} training runs were stopped by force, without losing a single save.`,
      ),
    ],
    damaged_files: (check) => [
      t("Résistance aux fichiers endommagés", "Handling damaged files"),
      t(
        `Le programme a reçu ${count(check.files)} fichiers endommagés au hasard, sans jamais planter.`,
        `The program was given ${count(check.files)} randomly damaged files and never crashed.`,
      ),
    ],
  };
  for (const [name, words] of Object.entries(about)) {
    if (!checks[name]) continue;
    const card = make("#audit .norms", "div", "");
    const [title, text] = words(checks[name]);
    for (const [tag, content] of [
      ["strong", title],
      ["span", text],
    ])
      card.appendChild(document.createElement(tag)).textContent = content;
  }
  part.hidden = false;
})();
