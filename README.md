# PPOStudio

### ▶ [Website, live demos and downloads: benoitfragit.github.io/ppostudio-production](https://benoitfragit.github.io/ppostudio-production/)

**Train an AI in a game, a robot or a simulation, and watch it learn.** PPOStudio is a reinforcement learning application and C++ SDK
(PPO, MAPPO for a team, DQN and SAC), for Windows and Linux. It works with programs in Python and C++.

[![The same robot: it falls before its training, it runs after a few minutes](docs/before-after.gif)](https://benoitfragit.github.io/ppostudio-production/)

The same robot, before its training and after a few minutes on a PC. Nobody showed it how to run.

- [Watch an AI bring a booster back to its tower, live in 3D, then take the controls](https://benoitfragit.github.io/ppostudio-production/booster.html)
- [Try it without code](https://benoitfragit.github.io/ppostudio-production/start.html)
- [From scratch: a game and its AI, from an empty folder](https://benoitfragit.github.io/ppostudio-production/manual.html?page=tutorials/from-scratch)
- [Download for Windows or Linux](https://benoitfragit.github.io/ppostudio-production/downloads.html)
- [Examples, from Pong to a 3D team game](https://benoitfragit.github.io/ppostudio-production/example.html)
- [PPO and MAPPO tutorials](https://benoitfragit.github.io/ppostudio-production/learn.html)
- [Scores on public tasks, beside the published ones](https://benoitfragit.github.io/ppostudio-production/?lang=en#benchmarks)
- [C++17 SDK, with no library to install](https://benoitfragit.github.io/ppostudio-production/api.html#autonomous)

*Site et tutoriels aussi [en français](https://benoitfragit.github.io/ppostudio-production/?lang=fr).*

## Licence

Free for noncommercial use: personal projects, study, schools, public research, charities and public services.

**In a company, the licence comes first.** There is no free trial: testing PPOStudio at work already needs a commercial
licence. [Ask for one by e-mail](https://benoitfragit.github.io/ppostudio-production/?lang=en#licence) before you install it.
The full terms are in [site/LICENSE.txt](site/LICENSE.txt).

## About this repository

This is the public website and release catalog. The engine, the SDK implementation and the build pipeline stay upstream:
this repository does not build PPOStudio.

Only publish verified release assets. Never add private headers, engine source archives, credentials or signing keys.

## Local preview and tests

Run `python -m http.server 8080 --bind 127.0.0.1 --directory site` and open http://127.0.0.1:8080/.
No build or JavaScript packages are needed for the website.

Run `node tests/downloads.test.cjs`, `node tests/play.test.cjs`, `node tests/storm.test.cjs`, `node tests/booster.test.cjs` and `python tests/examples.py`. For the browser tests install Playwright with
`python -m pip install playwright==1.56.0`, then `python -m playwright install chromium`
and `python tests/browser.py`. Alternatively set BROWSER_BIN to the Chrome executable.

After generating the example archives with `python tests/examples.py`, use `python tests/links.py` to check the rendered French and English links under the Pages prefix. Add `--external` to contact third-party sites, and `--verbose` to list the sources. A blocked request is reported separately from a missing target. HTTP probes do not check third-party page fragments or verify binary contents.

## Navigation

- `example.html` lists the projects and industrial guides. Each project keeps its original `?game=` URL.
- `start.html`, `learn.html`, `api.html` and `manual.html` share the documentation menu. It opens with the path of a beginner: five steps, written once in `site/path.js` and shown by the home page, `start.html` and `api.html`. `api.html` is the SDK, with a menu of its own (`sdkMenu` in `site/api.js`) and one page at a time after the `#`. `site/reference.js` holds the API reference: when a release changes a public header, correct its signatures there. The old guide links still redirect.
- The home page keeps its public fragments, including `#gallery`, `#benchmarks`, `#licence` and `#versions`. Each opens the relevant section directly.

## Publishing

Select GitHub Actions under Settings → Pages → Build and deployment. Pushes to main
deploy only site/ after tests. PRs run checks without publishing. See RELEASES.md
for the catalog contract. The version history at `index.html#versions` is in site/app.js: write a line for each release. The website has no credentials or access to the build repository.

## Content

Screenshots and gallery animations are from the PPOStudio documentation at a6a4d05.
Guides and lessons cover PPOStudio 2.10. Each guide exists in English and in French (name.md and name.fr.md, same code blocks) and is listed in `translated` in site/manual.js. They only rely on the published downloads: the build repository is private.
See site/LICENSE.txt for the original licence and copyright notice.

The six replays use local, silent VP9 versions of the original gallery animations.
The thumbnails are frames from the recordings. The originals remain available as
a fallback. The home page opens on the product: the editor, shown by four films of site/tour (studio-network, studio-train,
studio-evaluation and studio-debug, one for each tab), then the SDK, then the models by category, each category being one row
of large thumbnails that scrolls sideways. replays/booster is filmed from the scene of booster.html (seed 5, 5.5 to 25 seconds);
replays/before-after is the Walker example at update 1 and at update 200, SDK 2.0.1.
The films pause offscreen and start paused for visitors
who request reduced motion. The project does not train a model in the browser.

The pictures of site/architecture/ come from `python tools/architecture.py`, in both languages: change the script, not the pictures.
They show what a user of the SDK needs, never the inside of the engine.

## Trained models

The times come from site/speed.json. `python tools/speed.py --sdk sdk --out speed.json` measures them: the training of each
example, the decision of its exported C file, a simulation made slower on purpose, and the same work alone then shared between
two computers simulated on one machine, half of the cores each. The films of site/manual/images/computers show two computers simulated in the same way. The workflow speed.yml does it for each
new version and publishes the file. Never write a time measured elsewhere in it: the page describes the machine and links the run.

site/models.html shows eleven examples trained from nothing with SDK 2.0.1 (storm: 2.0.2) on a 4-core Intel Xeon (Linux, no graphics card).
site/models.json holds the measurements: `updates`, `seconds`, `steps`, `curve` (seconds, average score of a game in the
training, a little smoothed) and `marks` come from checkpoints/metrics.jsonl. `bytes` and `ns` are those of that time: the page
shows the ones of speed.json. Films of the start (`-a`) and of the middle (`-b`) of a training are in site/moments/; the end is the
film of site/replays/. site/curve.js draws a curve on any page.

The game of site/play/ does not use PPOStudio. agent.h is the exported Starbot agent, agent.wasm the same file compiled
with the command at the top of tools/agent_wasm.c. `node tests/play.test.cjs` plays the 256 games of the Starbot exam
again and compares every move with the recording of `ppokit-run eval`.

site/play/storm.js is the storm example, playable, with its two trained pilots: storm-lstm.h and storm-dense.h are their
exports, the .wasm files the same compiled with the command at the top of tools/storm_wasm.c. storm-read.json holds the
weighted sums that read the gaps in the memory of the first one. `node tests/storm.test.cjs` plays 64 games of its exam again.

booster.html flies the booster example live. booster-flight.js is the physics of its environment.cpp, booster-scene.js the 3D
picture, booster.js the page. The three pilots are exports of one training with seed 1 and SDK 2.5.0, at updates 0, 20 and 160:
booster-start.h, booster-early.h and booster-best.h, compiled with the command at the top of tools/booster_wasm.c.
`node tests/booster.test.cjs` flies the 256 flights of the exam again and compares each one with tests/booster-flights.json, the
recording of `ppokit-run eval`. If the example changes, export the pilots and record the flights again.

site/vendor/three.min.js is three.js 0.188.0 (MIT) cut down to what the scene uses. To rebuild it, install `three@0.188.0` and
`esbuild@0.28.2` outside the repository, write an `entry.js` that exports the names found after `THREE.` in booster-scene.js, and run
`esbuild entry.js --bundle --minify --format=iife --global-name=THREE --outfile=three.min.js`.

## Downloads

site/catalog.js reads and checks the catalog and detects the system of the visitor. The home page
and the download page share it. To preview a full release, intercept releases.json with tests/stub.py
as tests/browser.py does, and never edit the live file.

## Search engines

site/seo.js gives each page its title, summary and address in its language. The French words are in the head of the page,
the English ones in `data-english`. An example has its own address (`example.html?game=pong`), and so has a complete guide.
`python tools/indexing.py` writes site/sitemap.xml before each deployment, from the files of the site: a new example or
guide is in it without any change. After the deployment, the workflow sends the changed pages to Bing through IndexNow.
Start the workflow by hand to send them all. The key in tools/indexing.py is public by design.

## Learning center

Run `python tests/examples.py` before local preview to generate and verify the
nine downloadable exercise bundles. The public data in site/examples/ is from
the educational examples in PPOStudio 2.0. These ZIPs contain only
example files with licensing information, never the engine or SDK. Pong is a
configuration set only. The site and CI do not read the upstream repository.
Keep any additions to the example data under review as public source material.
Figures are from the corresponding public tutorials for the same version.

navigation.js writes the header and the footer of every page from one map of the site (`map`): four families, Product, Examples,
Documentation and Business, in the same order in the menu and in the footer. A page goes in one family only, and a part of a page
does not get an entry. On a phone the lists stand in one column, and the other language is in the menu and in the footer.
navigation.css, loaded by every page, also holds the typefaces
(site/fonts/, SIL Open Font License), the page width and the colours: change a colour there, not in a page.
The accent is for actions, links and our measures. Corners are square, and a list is preferred to a grid of cards.
site/404.html is what GitHub Pages shows at an unknown address. The navigation links to `learn.html#tutorials`, `#examples` and `#reference`.
Each lesson has bilingual instructions and an expected result. The tutorial
list resumes at the first unchecked step. Completion and command platform
preferences use browser storage. When writes fail, completion lasts only
while the learning page stays open.

## Complete guides

site/manual/ holds the complete guides in English: tutorials, problem solving and reference. It is their only source.
manual.html shows them with the parser in site/vendor/, and manual.js lists them. The guides can name another
page (`../guides/x.md`), a title (`#title`), an example of the site (`../../examples/starbot`) or a page of the site
(`../../downloads.html`). The browser tests refuse a link, a picture or a page that leads nowhere.

The build repository types the code of `tutorials/from-scratch.md`, `from-scratch-team.md` and `python-games.md` in its CI:
keep their code blocks complete and in order.

After adding a GIF to `site/manual/images`, run `python3 tools/films.py`: the site plays a small video in its place.
