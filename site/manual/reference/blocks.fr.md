# Blocs du réseau

[Documentation](../README.md) › Reference

`network.json` (schéma `ppokit.graph/2`) décrit l'acteur et le critique sous la forme de **blocs**
(des nœuds) reliés par des **fils** (des arêtes). Le graphe est construit au chargement du fichier :
il n'y a rien à recompiler. Les tailles sont déduites et vérifiées une seule fois, tous les tampons
sont alloués à ce moment-là, et une passe avant ou arrière n'alloue rien.

Vous pouvez modifier le fichier à la main ou dans la page Network de Studio : les deux utilisent le
même code de validation que l'entraînement.

## Un réseau minimal

Voici le réseau du modèle de projet `pong` : deux groupes d'observations réunis, deux couches
cachées de 32, une tête catégorielle pour l'acteur et une sortie de valeur pour le critique.

```json
{
  "schema": "ppokit.graph/2",
  "actor": {
    "nodes": {
      "ball":     { "type": "input", "from": "observation.ball" },
      "paddle":   { "type": "input", "from": "observation.paddle" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "move":     { "type": "categorical_head" }
    },
    "edges": [ ["ball", "features.in1"], ["paddle", "features.in2"], ["features", "trunk"], ["trunk", "move"] ]
  },
  "critic": {
    "nodes": {
      "ball":     { "type": "input", "from": "observation.ball" },
      "paddle":   { "type": "input", "from": "observation.paddle" },
      "features": { "type": "concat" },
      "trunk":    { "type": "mlp", "layers": 2, "width": 32, "activation": "tanh" },
      "value":    { "type": "value" }
    },
    "edges": [ ["ball", "features.in1"], ["paddle", "features.in2"], ["features", "trunk"], ["trunk", "value"] ]
  }
}
```

Une arête relie `node` (sa sortie) à `node.port`. Un nom de nœud seul désigne l'unique entrée de ce
nœud. Les tailles des entrées viennent de `task.json` : les deux fichiers ne peuvent donc pas se
contredire.

Les clés de la racine, en plus de `actor` et `critic` :

| Clé | Signification |
|---|---|
| `initialization` | `"uniform"` (par défaut) ou `"orthogonal"` ; voir [Stabiliser l'entraînement](../guides/training-stability.md) |
| `team_critic` | la façon dont l'entrée du critique centralisé est construite pour une équipe ; voir [plus bas](#le-critique-déquipe-mappo) |
| `components` | les bibliothèques de composants que les graphes utilisent |
| `observers` | un troisième graphe, qui alimente le Viewer à partir des groupes `world` ; il ne s'entraîne jamais |

## Les valeurs sur un fil

| Nature | Forme | Exemple |
|---|---|---|
| `vector` | `[n]` | les caractéristiques de l'agent lui-même, la sortie d'une couche dense |
| `set` | `[capacity, n]` et un masque `[capacity]` | des coéquipiers, des cibles, des pistes |

Un ensemble circule toujours avec son masque. Les blocs qui lisent un ensemble ignorent les entités
absentes.

**Règle du lot.** Une passe traite plusieurs lignes à la fois. Un lot calcule exactement ce que ses
lignes calculent une par une, dans le même ordre et au bit près : les sorties, les gradients des
entrées et les gradients cumulés des paramètres. La taille du lot change donc la vitesse, et rien
d'autre : mêmes poids, même état d'Adam, mêmes sauvegardes.

## Référence des blocs

| Bloc | Entrées | Sortie | Réglages | Quand l'utiliser |
|---|---|---|---|---|
| `input` | un groupe de `task.json` (`from`) | `vector`, ou `set` pour un groupe de type ensemble masqué | `from` | Un par groupe d'observations que le réseau lit. |
| `dense` | `vector[n]` | `vector[width]` | `width`, `activation` | Une couche apprise ; une projection vers une largeur donnée. |
| `mlp` | `vector[n]` | `vector[width]` | `layers`, `width`, `activation` | Le tronc habituel : 2 couches de 32 à 128 unités. |
| `concat` | `in1 … inK: vector` | `vector[sum]` | aucun | Réunir plusieurs groupes ou plusieurs branches avant un tronc. |
| `select` | `vector[n]` ou `set[c, n]` | `vector[k]` ou `set[c, k]` | `indices` | Choisir certaines caractéristiques d'un groupe, dans l'ordre indiqué. Sur un ensemble, les mêmes pour chaque entité. Voir [plus bas](#sélectionner-par-nom). |
| `dynamic_range` | `value`, `minimum`, `maximum` : `vector[1]` | `vector[1]`, ou `vector[2]` avec `margins` | `mode` : `relative` (par défaut), `centered` ou `margins` ; `scale` (`margins` seulement) | Les limites d'une valeur changent d'une machine à l'autre ou d'un moment à l'autre. Voir [plus bas](#dynamic-range). |
| `add` | `in1 … inK: vector[n]`, K ≥ 2 | `vector[n]` | aucun | Une connexion résiduelle autour de quelques couches. |
| `layer_norm` | `vector[n]`, n ≥ 2 | `vector[n]` | `epsilon` (1e-5 par défaut) | Les réseaux profonds (3 couches ou plus), ou après un `add`, quand l'entraînement est instable. |
| `embedding` | `vector[k]` de numéros de catégorie | `vector[k × width]` | `categories`, `width` | Une caractéristique est un numéro de catégorie (un type, un mode), et non une quantité. |
| `entity_encoder` | `set[c, n]` | `set[c, width]` | `width`, `activation`, `encode_absent` | Premier bloc après une entrée de type ensemble : la même couche pour chaque entité. |
| `masked_pool` | `set[c, n]` | `vector[n]` | `mode` : `mean` ou `max` ; `mask_fill` (`max` seulement) | Résumer un ensemble en un vecteur, quel que soit le nombre d'entités. |
| `masked_attention` | `query: vector[d]`, `set: set[c, d]` (+ `keys: set[c, d]`) | `vector[d]` | `keys` (bool), `mask_fill` | Laisser l'agent choisir les entités qui comptent, selon son propre état. |
| `set_attention` | `set[c, d]` | `set[c, d]` | `residual` (bool) | Les entités doivent être jugées les unes par rapport aux autres (la menace la plus proche, qui couvre quoi). |
| `concat_sets` | `in1 … inK: set[c_i, n]` | `set[sum of c, n]` | aucun | Traiter comme un seul ensemble deux ensembles dont les entités ont la même largeur. |
| `conv1d` | `vector[channels × length]` | `vector[filters × out length]` | `filters`, `kernel` ; `channels`, `stride`, `padding`, `activation` | Le même motif local, n'importe où le long d'une ligne : les distances d'un lidar, un profil. |
| `conv2d` | `vector[channels × height × width]` | `vector[filters × out height × out width]` | `height`, `width`, `filters`, `kernel` ; `channels`, `stride`, `padding`, `activation` | Une grille : [une image ou une vidéo](../tutorials/sort-parts.md), un lidar en élévation et en azimut, une carte locale. |
| `pool2d` | `vector[channels × height × width]` | `vector[channels × out height × out width]` | `mode` (`max`, `mean`), `height`, `width`, `kernel` ; `channels`, `stride` | Réduire les grilles d'un `conv2d` : garder *si* un motif est présent, oublier *où* il se trouve. |
| `gru` | `vector[n]` | `vector[width]` | `width` | L'observation ne dit pas tout (il faut se souvenir de quelque chose qui a été vu plus tôt). |
| `lstm` | `vector[n]` | `vector[width]` | `width` | Comme `gru`, quand il faut retenir quelque chose bien plus longtemps, ou quand un `gru` ne l'apprend pas. |
| `gaussian_head` | `vector[n]` | moyennes `[n]` | `log_std` : `parameter` (par défaut) ou `state` avec `log_std_min`, `log_std_max` | Actions continues (`"head": "gaussian"` dans `task.json`). |
| `bernoulli_head` | `vector[n]` | logits `[n]` | aucun | Actions tout ou rien (`"head": "bernoulli"`). |
| `categorical_head` | `vector[n]` | logits `[sum of K]` | aucun | Un choix parmi K (`"head": "categorical"`, `"categories": K`). |
| `value` | `vector[n]` | une valeur | aucun | La sortie du critique : une couche linéaire vers un seul nombre. |
| `component:<name>@<version>` | les ports de son manifeste | les ports de son manifeste | son manifeste | Votre propre calcul dans une DLL ; voir [plus bas](#dll-de-composants). |

Précisions :

- `masked_attention` : score `q·k/√d` (`k` vaut `keys` quand ce port est relié, sinon l'entité),
  softmax sur les entités présentes, sortie = moyenne pondérée de `set`, zéro pour un ensemble vide.
- `masked_pool` : zéro pour un ensemble vide. En cas d'égalité au maximum, le gradient est partagé.
- `encode_absent` (false par défaut) encode aussi les entités absentes, au lieu d'écrire des lignes
  de zéros. `mask_fill` (un nombre fini) ajoute cette valeur au score d'une entité absente
  (`masked_attention`), ou compte une entité absente pour cette valeur (`masked_pool` max). Les deux
  reproduisent des réseaux qui masquaient avec une valeur de remplissage (comme −1e9) ; ils font
  partie de l'identité du réseau.
- `gaussian_head` avec `"log_std": "parameter"` : un logarithme d'écart type appris pour chaque
  action, indépendant de l'état, qui part de `ppo.initial_log_std`. Avec `"state"` : une couche dense
  à partir de la même entrée, bornée par `log_std_min` et `log_std_max` (obligatoires tous les
  deux) ; aucun gradient en dehors des bornes.
- `categorical_head` : un logit par catégorie de chaque action catégorielle de `task.json`, une
  action après l'autre.
- `keys`, `log_std: state` et `share` n'entrent dans l'identité du réseau que s'ils sont utilisés :
  les réseaux qui ne les utilisent pas gardent leur identité et leurs sauvegardes.

## Activations

Les blocs qui ont un réglage `activation` (`dense`, `mlp`, `entity_encoder`, `conv1d`, `conv2d`)
acceptent sept valeurs. `tanh` est la valeur par défaut.

| `activation` | Formule | Quand l'utiliser |
|---|---|---|
| `tanh` | `tanh(x)` | Bornée et lisse : le choix habituel pour la commande. |
| `relu` | `max(0, x)` | Peu coûteuse. Une unité toujours négative cesse d'apprendre. |
| `identity` | `x` | Une couche linéaire. |
| `elu` | `x` si `x > 0`, sinon `exp(x) − 1` | Une relu lisse, qui tend vers −1 (alpha = 1). |
| `leaky_relu` | `x` si `x > 0`, sinon `0.01 x` | Une relu dont les unités ne meurent jamais (la pente de PyTorch). |
| `gelu` | `x Φ(x)` | La relu lisse des réseaux à attention. |
| `sigmoid` | `1 / (1 + exp(−x))` | Entre 0 et 1 : une porte, une part. Elle sature : ne l'empilez pas. |

- `gelu` est la forme **exacte** `0.5 x (1 + erf(x / √2))`, comme `torch.nn.GELU()` par défaut, et
  non l'approximation par `tanh`.
- Seules les fonctions en simple précision de `<cmath>` sont utilisées (`expm1`, `erf`, `exp`,
  `tanh`). Le résultat est déterministe sur une même machine ; entre deux bibliothèques
  mathématiques, le dernier bit peut différer.
- Avec `"initialization": "orthogonal"`, les gains sont : `tanh` 5/3, `relu` √2, `identity` et
  `sigmoid` 1, `leaky_relu` `√(2 / (1 + 0.01²))`, `elu` et `gelu` √2.
- L'activation fait partie de l'identité du réseau. Les quatre plus récentes ont été ajoutées après
  les trois premières, dont les numéros n'ont pas changé : les réseaux plus anciens gardent leur
  identité.

## Ensembles : `entity_encoder`, `masked_attention`, `masked_pool`, `set_attention`

Un groupe de type ensemble de `task.json` (`"set": { "capacity": 3, "fields": [...], "mask": "present" }`)
contient jusqu'à `capacity` entités. Voici la chaîne habituelle, tirée du modèle de projet `team` :

```json
"targets":        { "type": "input", "from": "observation.targets" },
"targets_embed":  { "type": "entity_encoder", "width": 16, "activation": "tanh" },
"targets_query":  { "type": "dense", "width": 16, "activation": "tanh" },
"targets_attend": { "type": "masked_attention" },
"targets_max":    { "type": "masked_pool", "mode": "max" }
```

```json
["targets", "targets_embed"], ["own", "targets_query"],
["targets_query", "targets_attend.query"], ["targets_embed", "targets_attend.set"],
["targets_embed", "targets_max"]
```

Les mêmes poids servent pour une, deux ou trois entités présentes, dans n'importe quel ordre.

`set_attention` va un cran plus loin. Un `entity_encoder` juge chaque entité seule ; un
`set_attention` laisse chaque entité présente **regarder toutes les entités présentes** (elle-même
comprise). Sa sortie est un ensemble de même forme, avec le même masque ; résumez-le avec un
`masked_attention` ou un `masked_pool`.

```json
"embed":  { "type": "entity_encoder", "width": 8 },
"among":  { "type": "set_attention", "residual": true },
"pooled": { "type": "masked_pool", "mode": "max" }
```

Une seule tête, et trois matrices `[d × d]` apprises, sans biais (requête, clé, valeur) :

```
q_i = Wq x_i        k_j = Wk x_j        v_j = Wv x_j
p_ij = softmax_j(q_i · k_j / √d)        over present entities j
y_i = Σ_j p_ij v_j                      (+ x_i with "residual": true)
```

- **Masque.** Une entité absente ne participe à rien : personne ne la lit, sa sortie vaut zéro, et
  elle ne reçoit aucun gradient. Un ensemble vide donne des zéros.
- **`residual`** vaut false quand la clé est absente du fichier ; la palette de Studio l'écrit à
  true, ce qui est le réglage recommandé (le bloc apprend alors une correction).
- **Équivariance.** Des entités placées dans un autre ordre donnent les mêmes sorties, dans cet
  ordre.
- **Le coût** croît comme le carré du nombre d'entités présentes. Si chaque entité peut être jugée
  seule, un `entity_encoder` suffit et coûte moins cher.
- Non disponibles : `share`, `mask_fill`, plusieurs têtes, une projection de sortie. Pour changer la
  largeur, placez un `entity_encoder` avant ou après.

## Sélectionner par nom

Un bloc `select` garde certaines valeurs de son entrée, dans l'ordre que vous choisissez. Dans le fichier, ce sont des numéros, comptés à partir de 0 :

```json
"legs": { "type": "select", "indices": [2, 3, 5, 6] }
```

Dans Studio, vous les choisissez par leur nom :

![Dans Studio, un bloc Select liste les valeurs de son entrée par leur nom : une recherche, des cases à cocher, et l'ordre que l'on change en faisant glisser](../images/studio/select-by-name.gif)

1. Cliquez sur **Add block** et faites glisser **Select** sur la grille.
2. Reliez d'abord son entrée. Les noms viennent des `fields` du groupe, dans `task.json`.
3. Cochez les valeurs à garder. Le champ de recherche raccourcit une longue liste.
4. Sous **Order of the … kept**, faites glisser un nom, ou utilisez les flèches, pour changer l'ordre.

Une entrée dont les valeurs n'ont pas de nom (un groupe avec un `size`, ou la sortie d'un bloc appris) affiche à la place un champ de numéros.

**Sur un ensemble**, un `select` garde les mêmes valeurs de chaque entité : la position de chaque adversaire mais pas sa vitesse, par
exemple. Les entités présentes restent les mêmes. L'entraînement, les sondes et l'export en C fonctionnent de la même façon. Un réseau qui utilise `select` sur un ensemble
ne s'ouvre pas dans une version antérieure à la 2.6.1.

## Dynamic range

`dynamic_range` lit une valeur avec son minimum et son maximum du même instant, et donne sa place entre les deux. Le même réseau
peut alors piloter des machines dont les limites diffèrent : voir [Piloter plusieurs machines avec un seul modèle](../tutorials/one-model-several-vehicles.md).
Il faut PPOStudio 2.12. Ce bloc n'apprend rien et ne retient rien.

```json
"speed":   { "type": "select", "indices": [0] },
"minimum": { "type": "select", "indices": [1] },
"maximum": { "type": "select", "indices": [2] },
"range":   { "type": "dynamic_range", "mode": "centered" }
```

```json
["speed", "range.value"], ["minimum", "range.minimum"], ["maximum", "range.maximum"]
```

Avec la valeur `x`, le minimum `a` et le maximum `b` :

| `mode` | Dans Studio | Sortie |
|---|---|---|
| `relative` (par défaut) | Relative [0, 1] | `(x - a) / (b - a)` |
| `centered` | Centered [−1, 1] | `2 (x - a) / (b - a) - 1` |
| `margins` | Margins | deux valeurs : `(x - a) / scale` et `(b - x) / scale` |

- **Rien n'est coupé.** Au-delà d'une limite, le résultat sort de l'intervalle : le réseau voit de combien.
- `scale` sert seulement à `margins`, où il est obligatoire. C'est un nombre positif, dans l'unité de la valeur.
- Chaque port lit une valeur brute d'une observation, à travers `input`, `select` et `concat` seulement. Votre jeu écrit les deux
  limites à chaque pas : PPOStudio ne peut pas les deviner.
- Si le groupe est normalisé, laissez les trois valeurs de côté :
  `"normalize": { "mode": "running", "exclude": ["speed", "minimum", "maximum"] }`.
- Un minimum qui n'est pas inférieur au maximum, ou une valeur qui n'est pas finie, arrête l'entraînement. Le message donne les trois valeurs.

## Convolution et agrégation

Il n'existe pas de type de signal à part pour les lignes ou les grilles : le bloc lit un `vector`,
et ses réglages disent comment le découper.

### `conv1d`

- **Entrée** : `channels` lignes de même longueur, **l'une après l'autre**. La largeur de l'entrée
  doit être un multiple de `channels`.
- **Sortie** : les `filters` lignes de sortie, l'une après l'autre. Un second `conv1d` placé
  derrière prend `channels` = les `filters` du premier.
- **`kernel`** : le nombre de positions qu'un filtre lit à la fois. **`stride`** : le décalage entre
  deux sorties (1 par défaut).
- **`padding`** : `none` (par défaut ; la sortie perd `kernel − 1` positions), `zero`, ou
  `circular` (l'autre bout de la ligne, pour un anneau comme un lidar à 360°). Avec `zero` et
  `circular`, un décalage de 1 conserve la longueur.
- Longueur de la sortie : `(length + padding − kernel) / stride + 1` (division entière).
- `filters` et `kernel` sont obligatoires. La palette de Studio propose `zero` et écrit tous les
  réglages dans le fichier.

```json
"lidar":  { "type": "input", "from": "observation.lidar" },
"scan":   { "type": "conv1d", "filters": 8, "kernel": 5, "padding": "circular", "activation": "tanh" },
"deeper": { "type": "conv1d", "channels": 8, "filters": 8, "kernel": 3, "stride": 2, "padding": "circular" },
"trunk":  { "type": "mlp", "layers": 2, "width": 64 }
```

Avec 61 distances : `scan` donne `vector[488]` (8 filtres × 61 positions), et `deeper`
`vector[248]` (8 × 31). Studio l'affiche sous le nœud (« 8 filters x 61 positions »).

### `conv2d`

- **Entrée** : `channels` grilles de `height` rangées de `width` valeurs, l'une après l'autre,
  chacune **rangée après rangée**. `channels × height × width` doit être égal à la largeur de
  l'entrée.
- **`kernel`** : le côté du noyau carré. **`stride`** : le décalage sur les deux axes.
- **`padding`** : `none`, `zero` (sur les quatre côtés) ou `circular_width` (les colonnes forment
  un anneau, avec des zéros au-dessus et en dessous).
- `height`, `width`, `filters` et `kernel` sont obligatoires.

```json
"scan":  { "type": "conv2d", "height": 4, "width": 36, "filters": 8, "kernel": 3, "padding": "circular_width" }
```

Avec 4 nappes de 36 rayons (144 valeurs) : `scan` donne `vector[1152]`, affiché sous la forme
« 8 filters x 4 rows x 36 columns ».

### `pool2d`

Chaque sortie est le maximum (`max`) ou la moyenne (`mean`) d'une fenêtre de `kernel × kernel`,
canal par canal.

```json
"scan":   { "type": "conv2d", "height": 4, "width": 36, "filters": 8, "kernel": 3, "padding": "circular_width" },
"pooled": { "type": "pool2d", "mode": "max", "channels": 8, "height": 4, "width": 36, "kernel": 2 }
```

- **Entrée** : la disposition qu'écrit un `conv2d`. Derrière un `conv2d`, `channels` vaut ses
  `filters`.
- **Sortie** : les mêmes canaux, chacun de `(size − kernel) / stride + 1` rangées et colonnes.
  Ci-dessus : `vector[8 × 2 × 18]`.
- **`stride`** vaut `kernel` par défaut (des fenêtres côte à côte). Il n'y a pas de remplissage :
  ce qui reste après la dernière fenêtre entière n'est pas lu.
- **Gradient.** `max` : vers le premier maximum rencontré, rangée après rangée (comme
  `torch.nn.MaxPool2d`). `mean` : partagé entre les `kernel²` valeurs.
- `mode`, `height`, `width` et `kernel` sont obligatoires. Aucun paramètre appris.

## `layer_norm` et `add`

```
y = gain * (x - mean(x)) / sqrt(variance(x) + epsilon) + bias
```

- La moyenne et la variance sont celles des `n` valeurs **de la ligne** (la variance est divisée
  par `n`, comme dans `torch.nn.LayerNorm`). Une ligne ne dépend d'aucune autre : le bloc calcule
  donc la même chose pendant la collecte, pendant la mise à jour et en jeu. Le moteur n'a pas de
  normalisation par lot.
- Gain 1 et biais 0 au départ. Le bloc ne tire rien du générateur aléatoire : les blocs placés
  après lui reçoivent les mêmes poids initiaux, avec ou sans lui.
- `epsilon` doit être strictement positif. L'entrée doit compter au moins 2 valeurs.

`add` additionne des vecteurs de même largeur, valeur par valeur. Utilisez-le pour une **connexion
résiduelle** : le signal sur `in1`, et sur `in2` la sortie de quelques couches qui lisent ce même
signal.

```json
"lifted":     { "type": "dense", "width": 64 },
"branch":     { "type": "mlp", "layers": 2, "width": 64 },
"joined":     { "type": "add" },
"normalized": { "type": "layer_norm" }
```

```json
["lifted", "branch"], ["lifted", "joined.in1"], ["branch", "joined.in2"], ["joined", "normalized"]
```

Pour réunir des largeurs différentes, utilisez `concat`. Il n'y a pas de bloc `scale` : le gain
d'un `layer_norm` ou d'une couche `dense` joue ce rôle.

## `embedding`

Une couche dense lirait la catégorie 2 comme le double de la catégorie 1. Un `embedding` apprend
un vecteur par catégorie.

```json
"role": { "type": "input", "from": "observation.role" },
"kind": { "type": "embedding", "categories": 3, "width": 4 }
```

- **Entrée** : `vector[k]`, où chaque valeur est un nombre entier de `0` à `categories − 1`.
  **Sortie** : `vector[k × width]`.
- Une table de `categories` vecteurs **par caractéristique** ; deux caractéristiques ne partagent
  rien. Valeurs initiales uniformes dans [−1, 1).
- `categories` et `width` sont obligatoires. Au plus 2²⁴ catégories.
- Seuls les vecteurs qui ont été lus reçoivent un gradient ; l'entrée n'en reçoit aucun.
- L'entrée doit venir d'un groupe de `task.json`, directement ou à travers `select` et `concat`,
  et ce groupe ne doit pas être normalisé (`"normalize"`).

**Une valeur hors plage est une erreur : elle n'est pas ramenée dans la plage.** La passe s'arrête
avec un message qui nomme le nœud, la caractéristique et la valeur :

```
PPOKit embedding 'kind': feature 1 of its input holds 3.000000, expected the number of a category:
a whole number from 0 to 2 (categories: 3). Check what the environment writes there, and that the
group is not normalized
```

C'est voulu : une telle valeur signifie que l'environnement et le réseau ne sont pas d'accord, et
une correction silencieuse entraînerait la politique sur la mauvaise catégorie.

## Mémoire : `gru`, `lstm`

Un `gru` se souvient des pas précédents de l'épisode : sa sortie dépend de son entrée et de son
état, et cette sortie est l'état du pas suivant. Quand les observations sont complètes, un `dense`
coûte moins cher : chaque mise à jour prend moins de temps. Le modèle de projet `memory` est une tâche impossible à résoudre
sans mémoire. Dans [Donner une mémoire à une IA](../tutorials/storm-lstm.md), vous entraînez un `lstm`, vous le retirez, puis vous lisez ce qu'il retient.

```json
"seen":   { "type": "dense", "width": 16, "activation": "tanh" },
"memory": { "type": "gru", "width": 16 },
"door":   { "type": "categorical_head" }
```

GRU, convention de PyTorch :

```
r  = sigmoid(Wxr x + bxr + Whr h + bhr)        reset gate
z  = sigmoid(Wxz x + bxz + Whz h + bhz)        update gate
n  = tanh(Wxn x + bxn + r * (Whn h + bhn))     candidate
h' = (1 - z) * n + z * h                       next state = output
```

LSTM, convention de PyTorch, portes dans l'ordre `i`, `f`, `g`, `o` :

```
i  = sigmoid(Wxi x + bxi + Whi h + bhi)        input gate
f  = sigmoid(Wxf x + bxf + Whf h + bhf)        forget gate
g  = tanh(Wxg x + bxg + Whg h + bhg)           candidate
o  = sigmoid(Wxo x + bxo + Who h + bho)        output gate
c' = f * c + i * g                             next cell
h' = o * tanh(c')                              output
```

Les poids et les biais sont tirés uniformément dans ±1/√width. Il n'y a pas d'activation à
choisir, ni de `share`. Un `gru` a un quart de poids en moins qu'un `lstm` de même largeur :
essayez-le d'abord.

**L'état n'est pas un paramètre.** Il appartient à celui qui exécute le réseau, à raison d'un état
par flux (un par environnement ; dans une équipe, un par agent) :

- il repart de zéro au début de chaque épisode, à l'entraînement comme en jeu ;
- dans une équipe, il repart aussi de zéro pour un agent qui a quitté l'épisode et qui revient ;
- il n'est pas enregistré : une sauvegarde garde les poids du bloc, et un entraînement repris ouvre
  de nouveaux épisodes ;
- l'état d'un `gru` est sa sortie (`width` valeurs) ; l'état d'un `lstm` est la sortie puis la
  cellule (`2 × width` valeurs). Studio affiche « memory of 64 values (output and cell of 32),
  cleared at each episode ».

**Entraînement par séquences** (`ppo.sequence_length`, 16 par défaut). L'apprenant enregistre
l'état dont part chaque pas collecté. Au moment de la mise à jour, il découpe les pas de chaque
environnement en séquences de `sequence_length` pas consécutifs, mélange les séquences et compose
chaque lot avec des séquences entières. Une séquence part de son état enregistré, pris comme une
constante ; le gradient remonte le temps à l'intérieur de la séquence (rétropropagation dans le
temps, tronquée).

**Exception à la règle du lot.** Les lignes d'une même séquence dépendent les unes des autres :
« un lot = ses lignes une par une » vaut entre les séquences, pas entre les pas d'une séquence. Un
réseau sans mémoire n'emprunte aucun de ces chemins.

**Dans une équipe (MAPPO).** La mémoire se trouve dans l'acteur partagé : un état par agent de
chaque environnement, effacé quand l'épisode de l'équipe commence. Le critique centralisé n'a pas
de mémoire propre : un `gru` ou un `lstm` y est refusé à la lecture de `network.json`. Il peut lire
le bloc de mémoire de l'acteur à travers `team_critic.features`. Pour une équipe,
`sequence_length` va de 1 à `minibatch`.

Limite : un bloc de mémoire lit un `vector`.

## Un critique qui partage des couches de l'acteur

Un nœud `dense`, `mlp` ou `entity_encoder` du critique peut porter
`"share": "<actor node>"` : il utilise alors les paramètres de ce nœud (même type, mêmes tailles,
même activation et mêmes formes d'entrée, sinon l'erreur dit ce qui diffère). L'entraînement
devient conjoint :

- un seul Adam sur les paramètres de l'acteur et sur ceux du critique qui ne sont pas partagés ;
- perte = acteur + `value_coefficient` × MSE − `entropy_coefficient` × entropie ;
- `critic_learning_rate` doit être égal à `actor_learning_rate` ;
- `max_gradient_norm` borne la norme globale du gradient de cet unique optimiseur ;
- le garde-fou KL saute la correction entière ;
- la sauvegarde écrit une seule section `adam` au lieu de `actor_adam` et `critic_adam`.

Dans Studio : le sélecteur « Share » sur les couches du critique.

## Le critique d'équipe (MAPPO)

Une tâche avec `"agents": {"max": N}`, N > 1, est une équipe. Un seul graphe d'acteur est appliqué
à l'observation de chaque agent. La section `team_critic` dit comment l'entrée du critique
centralisé est construite à partir d'un bloc vectoriel de l'acteur, calculé pour chaque membre de
l'équipe :

```json
"team_critic": {
  "features": "summary",
  "own": "critic.own",
  "mean": "critic.team_mean",
  "max": "critic.team_max",
  "living_fraction": "critic.living_fraction",
  "team_fraction": "critic.team_fraction"
}
```

| Partie | Contenu |
|---|---|
| `own` | la ligne de `features` de l'agent lui-même (zéro une fois l'agent parti) |
| `mean`, `max` | la moyenne et le maximum de `features` sur les membres qui jouent encore |
| `living_fraction` | le nombre de membres qui jouent encore, divisé par N |
| `team_fraction` | le nombre de membres de l'épisode, divisé par N |

Chaque partie remplit un groupe de `"critic"` dans `task.json`. La largeur de `own`, `mean` et
`max` est celle du bloc `features`. Les membres d'un épisode sont les agents présents à son
premier pas ; une ligne qui n'a jamais été présente est ignorée (ni action, ni mise à jour).

**Dans Studio**, ouvrez **Network**, **Critic**, puis **Team critic**. Le panneau contient une liste pour `features` et une pour chaque
partie, et ne propose que les blocs et les groupes qui conviennent :

![Dans Studio, le critique est dessiné, puis le panneau Team critic dit ce qu'il reçoit de l'équipe](../images/from-scratch-team/team-network-critic.gif)

| Dans le panneau | Dans le fichier |
|---|---|
| **Block** | `features` |
| **Add zeros** | `pad_features` : accepte un bloc qui a moins de valeurs que les groupes du critique, les places restantes contiennent des zéros |
| **Agent**, **Mean**, **Maximum** | `own`, `mean`, `max` |
| **In play**, **Team size** | `living_fraction`, `team_fraction` |

Voir [MAPPO pas à pas](../tutorials/mappo-step-by-step.md) pour un exemple détaillé.

## DLL de composants

Un composant est un bloc calculé par votre propre bibliothèque. PPOKit ne connaît que ses ports et
ce qu'il sait faire. Écrivez-le en C++, avec un seul en-tête et sans dépendance :

```cpp
#include "ppokit/component/sdk.hpp"
class Scale final : public ppokit::sdk::Component
{
public:
    static ppokit::sdk::Manifest Describe()
    {
        ppokit::sdk::Manifest manifest("scale", 1);
        manifest.Input("x", {"N"}).Output("y", {"N"});   // "N": fixed by the wiring
        manifest.Trainable();                           // PPOKit's optimizer updates its parameters
        manifest.Number("initial", 1.0, -10.0, 10.0);   // a setting, with default and range
        return manifest;
    }
    Scale(ppokit::sdk::Config const& config, ppokit::sdk::Shapes const& shapes, std::uint64_t seed);
    void Forward(ppokit::sdk::Call const& call) override;
    void Backward(ppokit::sdk::GradientCall const& call) override;   // because Trainable()
    float* Parameters(std::size_t& count) override;
};
PPOKIT_COMPONENTS(Scale)                                // exports the C table
```

```cmake
add_library(scale MODULE scale.cpp)
target_link_libraries(scale PRIVATE PPOKit::ComponentSdk)
```

```json
"components": ["scale"],
"actor": { "nodes": { "scaled": { "type": "component:scale@1", "config": { "initial": 2 } } } }
```

Règles vérifiées à la lecture du fichier :

- un composant sans gradient doit être placé avant tout bloc entraînable ;
- pour un port, un réglage ou une version inconnus, le message donne la liste de ce qui existe ;
- une exception levée par la DLL est signalée avec son texte (« forward failed: sensor
  offline »).

Limites actuelles : une seule sortie de type float par composant dans un graphe, et pas de
composant à état. Un composant est appelé une fois par ligne (`batch = 1`), avec un cache par
ligne ; tous les appels `forward` d'un lot précèdent ses appels `backward` : ce dont `backward` a
besoin doit donc se trouver dans le cache.

Dans Studio, les composants forment la famille « Custom » de la liste des blocs ; « Add a library... »
copie une bibliothèque dans le dossier `components/` du projet.

## Ce qui est vérifié au chargement du fichier

Chaque erreur nomme le nœud et le port :

- un type de nœud inconnu, un réglage manquant ou hors plage ;
- un port inconnu, un port d'entrée non relié ou relié deux fois ;
- un `vector` relié à un port qui attend un `set`, ou l'inverse ;
- des tailles qui ne correspondent pas (une requête d'attention et des entités de largeurs
  différentes, une tête de la mauvaise taille pour les actions de `task.json`, un `conv2d` dont
  l'entrée ne vaut pas `channels × height × width`, un `add` avec des largeurs différentes, ...) ;
- un cycle ;
- un nœud dont personne n'utilise la sortie.

La même validation s'exécute en direct dans Studio après chaque modification : le nœud, le port ou
le fil fautif devient rouge, avec le message.

<!-- SPDX-FileCopyrightText: 2026 benoitfragit
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
