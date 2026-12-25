# PPOStudio · Distribution

Public website and release catalog for PPOStudio. The engine, SDK implementation and build pipeline stay upstream. This repository does not build PPOStudio.

Only publish verified release assets. Never add private headers, engine source archives, credentials or signing keys.

## Local preview and tests

Run `python -m http.server 8080 --bind 127.0.0.1 --directory site` and open http://127.0.0.1:8080/.
No build or JavaScript packages are needed for the website.

Run `node tests/downloads.test.cjs` and `python tests/examples.py`. For the browser tests install Playwright with
`python -m pip install playwright==1.56.0`, then `python -m playwright install chromium`
and `python tests/browser.py`. Alternatively set BROWSER_BIN to the Chrome executable.

## Publishing

Select GitHub Actions under Settings → Pages → Build and deployment. Pushes to main
deploy only site/ after tests. PRs run checks without publishing. See RELEASES.md
for the catalog contract. The website has no credentials or access to the build repository.

## Content

Screenshots and gallery animations are from the PPOStudio documentation at a6a4d05.
Guides and lessons cover PPOStudio 2.0. They only rely on the published downloads: the build repository is private.
See site/LICENSE.txt for the original licence and copyright notice.

The six replays use local, silent VP9 versions of the original gallery animations.
The thumbnails are frames from the recordings. The originals remain available as
a fallback. The featured replay pauses offscreen and starts paused for visitors
who request reduced motion. The project does not train a model in the browser.

## Downloads

site/catalog.js reads and checks the catalog and detects the system of the visitor. The home page
and the download page share it. To preview a full release, intercept releases.json with tests/stub.py
as tests/browser.py does, and never edit the live file.

## Learning center

Run `python tests/examples.py` before local preview to generate and verify the
nine downloadable exercise bundles. The public data in site/examples/ is from
the educational examples in PPOStudio 2.0. These ZIPs contain only
example files with licensing information, never the engine or SDK. Pong is a
configuration set only. The site and CI do not read the upstream repository.
Keep any additions to the example data under review as public source material.
Figures are from the corresponding public tutorials for the same version.

navigation.js writes the header and the footer of every page. The navigation links to `learn.html#tutorials`, `#examples` and `#reference`.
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
