"""Run from the checkout root, including the project subdirectory in URLs."""
import hashlib
import http.server
import json
import os
import pathlib
import threading
from urllib.parse import parse_qsl, unquote, urlparse
from playwright.sync_api import sync_playwright
import stub


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def head(page):
    """The address given to search engines, and how many languages it names."""
    return page.locator('link[rel=canonical]').get_attribute('href'), page.locator('link[hreflang]').count()


errors = []
with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    root = f'http://127.0.0.1:{server.server_port}/site/'
    digest = hashlib.sha256(b'abc').hexdigest()
    for width in (1380, 390, 360, 320):
        page.set_viewport_size(dict(width=width, height=890))
        for lang in ('fr', 'en'):
            for name in ('index', 'downloads', 'start', 'studio', 'booster', 'flight', 'cloudbreak', 'manual', 'api', 'models', 'example'):
                page.goto(f'{root}{name}.html?lang={lang}')
                assert page.locator('html').get_attribute('lang') == lang
                assert page.evaluate('document.documentElement.scrollWidth') <= width, page.url
                assert head(page) == (f'{root}{"" if name == "index" else name + ".html"}?lang={lang}', 3), page.url
                assert (page.title() == page.locator('title').get_attribute('data-english')) == (lang == 'en'), page.url
                if name == 'index':
                    page.locator('.routes a[href="#benchmarks"]').click()
                    page.locator('.hero').wait_for(state='hidden')
                    page.locator('#benchmarks[data-state=ready]').wait_for()
                    games = json.loads(pathlib.Path('site/benchmarks.json').read_text(encoding='utf-8'))['games']
                    assert page.locator('.score').count() == len(games)
                    assert page.locator('.score s').count() == 10 * len(games)
                    # Every mark stays on its line, up to half its own width.
                    for mark in page.locator('.score i > *').evaluate_all('all => all.map(e => { const m = e.getBoundingClientRect(), i = e.parentNode.getBoundingClientRect(); return [m.left - i.left, i.right - m.right, m.width] })'):
                        assert min(mark[:2]) > -4 and mark[2] > 0, mark
                    assert page.locator('.score').first.locator('strong').first.inner_text().strip()
                    page.locator('.algorithms button', has_text='MAPPO').click()
                    assert page.locator('.score:visible').count() == 1
                    page.locator('.algorithms button').first.click()
                    assert page.locator('.score:visible').count() == len(games)
                    # The audit shows when the version has passed one, and only then.
                    for audit in (dict(schema=1, version='', passed=False, checks={}), stub.audit()):
                        page.route('**/quality.json*', lambda route, _, audit=audit: route.fulfill(json=audit))
                        page.reload()
                        page.locator('#audit[data-state=ready]').wait_for(state='attached')
                        assert page.locator('#audit').is_visible() == audit['passed']
                        page.unroute('**/quality.json*')
                    assert page.locator('#audit .norms > div').count() == 6
                    assert stub.VERSION in page.locator('#audit .lead').inner_text()
                    assert page.evaluate('document.documentElement.scrollWidth') <= width, page.url
                if name == 'models':
                    # Every example is timed, and so is the slow simulation.
                    page.locator('main[data-state=ready]').wait_for()
                    # A row for each example that speed.yml measured: it publishes a new one without changing this test.
                    speed = json.loads(pathlib.Path('site/speed.json').read_text(encoding='utf-8'))
                    rows = [len(speed['examples']), len({it['milliseconds'] for it in speed['slow']})]
                    assert [page.locator('.timings').nth(i).locator('tbody tr').count() for i in (0, 1)] == rows
                    assert 'NaN' not in page.inner_text('#timings') and 'undefined' not in page.inner_text('#timings')
                    page.goto(f'{root}models.html?lang={lang}#export')
                    page.wait_for_function('document.querySelector("#export") && Math.abs(document.querySelector("#export").getBoundingClientRect().top) < 200')
                if name in ('booster', 'flight', 'cloudbreak'):
                    page.locator('.training svg').first.wait_for()
                    count = 2 if name == 'cloudbreak' else 1
                    assert page.locator('.training svg').count() == page.locator('.bench video').count() == count
                if name == 'booster':
                    # The trained pilot flies in 3D, then the visitor.
                    page.locator('.sky.ready').wait_for(timeout=60000)
                    page.wait_for_function('parseInt(document.querySelector(".sky-data dd").textContent) < 900')
                    page.locator('.sky-you').click()
                    assert page.locator('.sky-keys').is_visible() and page.locator('.sky-you').get_attribute('aria-pressed') == 'true'
                    page.locator('.sky-pause').click()
                if name in ('start', 'studio', 'flight', 'cloudbreak'):
                    films = page.locator('.scene .film video')
                    assert films.count() == page.locator('.scene').count() >= 2
                    page.locator('.film').first.scroll_into_view_if_needed()
                    page.wait_for_function('document.querySelector(".film video").currentTime > 0')
                    page.locator('.keys button').first.click()
                    assert films.first.evaluate('v => v.paused')
                    for poster in films.evaluate_all('v => v.map(e => e.poster.split("/").pop().slice(0, -4))'):
                        for kind in ('jpg', 'webm', 'mp4'):
                            assert os.path.isfile(f'site/tour/{poster}.{kind}'), poster
                if name == 'api':
                    page.locator('main[data-state=ready]').wait_for()
                    # The path of a developer is open; the reference is folded under it.
                    assert page.locator('.journey a').count() == 4
                    assert page.locator('section.topic').count() == 5
                    assert page.locator('#reference details.entry').count() == 11
                    assert page.locator('#reference details[open]').count() == 0
                    assert page.locator('.capture').count() == 2
                    assert page.locator('.codebox').count() >= 13
                    # A folded part is not drawn: read its text, not what is shown.
                    assert all(len(text) > 10 for text in page.locator('.codebox pre').all_text_contents())
                    for target in page.locator('.pick a').evaluate_all('a => a.map(e => e.hash)'):
                        assert page.locator(target).count() == 1, target
                    # A link to a folded part opens it.
                    page.evaluate('location.hash = "#export"')
                    page.locator('details#export[open]').wait_for()
                if name == 'models':
                    page.locator('main[data-state=ready]').wait_for()
                    assert page.locator('.games button').count() == 12
                    for game in page.locator('.games button').all():
                        game.click()
                        moments = page.locator('.moments button')
                        for i in reversed(range(moments.count())):
                            moments.nth(i).click()
                            film = page.locator('.model video').evaluate('v => v.getAttribute("poster").slice(0, -4)')
                            for kind in ('jpg', 'webm', 'mp4'):
                                assert os.path.isfile(f'site/{film}.{kind}'), film
                            assert page.locator('.curve .mark').nth(i).get_attribute('class') == 'mark on live'
                    page.locator('.curve .mark').last.click()
                    assert moments.last.get_attribute('aria-pressed') == 'true'
                    page.locator('.curve svg').hover()
                    assert page.locator('.curve output').is_visible()
                    page.locator('.arcade canvas').scroll_into_view_if_needed()
                    if lang == 'fr' and width == 1380:
                        page.wait_for_function('document.querySelector(".arcade .keys b").textContent === "1 / 1"')
                if name == 'example':
                    page.locator('main[data-state=ready]').wait_for()
                    assert page.locator('.wall a').count() == 17
                    page.locator('.example-header input').fill('MAPPO')
                    assert page.locator('.wall a:visible').count() == 3
                    page.locator('.example-header input').fill('')
                    page.locator('.example-filters button').nth(1).click()
                    assert page.locator('.wall a:visible').count() == 1
                    assert 'game=pong' in page.locator('.wall a:visible').get_attribute('href')
                    page.locator('.example-filters button').first.click()
                    guides = page.locator('.wall a[href^="manual.html"]').evaluate_all('a => a.map(e => e.search.split("page=")[1])')
                    assert guides == ['tutorials/sort-parts', 'tutorials/four-tanks']
                    for name in page.locator('.wall video').evaluate_all('v => v.map(e => e.getAttribute("poster").slice(0, -4))'):
                        for kind in ('jpg', 'webm', 'mp4'):
                            assert os.path.isfile(f'site/{name}.{kind}'), name
                    for card in page.locator('.wall a[href^="example.html"]').evaluate_all('a => a.map(e => e.search)'):
                        page.goto(f'{root}example.html{card}')
                        page.locator('main[data-state=ready] .step').first.wait_for()
                        assert head(page) == (f'{root}example.html{card}', 3), card
                        assert page.locator('.step').count() >= 3, card
                        assert page.locator('.steps button').count() >= 6, card
                        assert 'MISRA C:2012' in page.locator('#c99 .proof').inner_text(), card
                        drawn = page.locator('.bench video').evaluate('v => v.getAttribute("poster").slice(0, -4)')
                        for kind in ('jpg', 'webm', 'mp4'):
                            assert os.path.isfile(f'site/{drawn}.{kind}'), drawn
                        assert all(len(text) > 10 for text in page.locator('.codebox pre').all_inner_texts()), card
                        assert page.evaluate('document.documentElement.scrollWidth') <= width, card
                    # The storm is played by its pilot, then by the visitor.
                    page.goto(f'{root}example.html?game=storm')
                    page.locator('main[data-state=ready] .storm canvas').scroll_into_view_if_needed()
                    page.wait_for_function('+document.querySelector(".storm-score").textContent.split(" ")[1] > 0')
                    page.locator('.storm-tools button').first.click()
                    page.locator('.storm-modes button').nth(2).click()
                    assert page.locator('.storm-word').inner_text()
                    page.keyboard.down('ArrowLeft')
                    page.wait_for_function('document.querySelector(".storm-word.crashed")')
                    page.keyboard.up('ArrowLeft')
                if name == 'index':
                    page.goto(f'{root}index.html?lang={lang}#licence')
                    assert page.locator('#ask').is_visible()
                    assert page.locator('#ask').get_attribute('href').startswith('mailto:' + page.inner_text('#address') + '?')
                    page.locator('.trail a').click()
                    # The editor opens the page: each of its four screens is a film that loads.
                    assert page.locator('.hero h1').is_visible() and page.locator('.tabs button').count() == 4
                    for tab in page.locator('.tabs button').all():
                        tab.click()
                        assert tab.get_attribute('aria-pressed') == 'true' and tab.locator('span').inner_text().strip()
                        page.wait_for_function('document.querySelector(".screen video").readyState > 0')
                        film = page.locator('.screen video').evaluate('v => new URL(v.currentSrc).pathname.split("/site/")[1]')
                        assert os.path.isfile('site/' + film) and os.path.isfile('site/' + film.rsplit('.', 1)[0] + '.jpg'), film
                    # The SDK, then the models by category, follow on the same page.
                    assert page.locator('#autonomous h2').is_visible() and page.locator('#gallery h2').is_visible()
                    page.locator('.sitefoot a[href="#versions"]').click()
                    page.locator('#older').click()
                    assert page.locator('.history div').count() >= 10
                    page.locator('.sitefoot a[href="#gallery"]').click()
                    assert page.locator('.gallery button').count() == 9
                    # The home page sorts the AIs by field, and no field is empty.
                    assert page.locator('.field').evaluate_all('f => f.map(e => e.querySelectorAll(".gallery button, .showroom a").length)') == [3, 3, 2, 6]
                    # Each category is one row of large thumbnails that scrolls sideways; with a mouse, two buttons move it.
                    rows = page.locator('.field').evaluate_all('f => f.map(e => { const r = e.querySelector(".showroom, .gallery"); return [r.scrollWidth > r.clientWidth + 1, getComputedStyle(r).overflowX, r.firstElementChild.offsetWidth / r.clientWidth] })')
                    assert all(flow == 'auto' and share > 0.4 for _, flow, share in rows), rows
                    assert rows[0][0] and rows[1][0] and rows[3][0], rows
                    if width == 1380:
                        page.locator('#games .steps button').last.click()
                        page.wait_for_function('document.querySelector("#games .gallery").scrollLeft > 100')
                        page.locator('#games .steps button').first.click()
                        page.wait_for_function('document.querySelector("#games .gallery").scrollLeft < 2')
                    for name in page.locator('.gallery video').evaluate_all('v => v.map(e => e.dataset.poster.split("/").pop().slice(0, -4))'):
                        for kind in ('jpg', 'webm', 'mp4'):
                            assert os.path.isfile(f'site/replays/{name}.{kind}'), name
                    if lang == 'fr' and width == 1380:
                        for button in page.locator('.gallery button').all():
                            button.click()
                            page.wait_for_function('document.querySelector("#replay video").currentTime > 0')
                            page.locator('#replay .play').click()
                            page.wait_for_function('document.querySelector("#replay video").paused')
                            page.locator('#replay input').press('Home')
                            page.wait_for_function('document.querySelector("#replay video").currentTime < 0.1')
                            page.keyboard.press('Escape')
                    else:
                        page.locator('.gallery button').first.click()
                        page.locator('#replay .close').click()
                    assert not page.locator('#replay').is_visible()
                if name == 'downloads':
                    # The live catalog, whatever it holds, must be a valid one.
                    page.wait_for_selector('main[data-state=ready], main[data-state=empty]')
                    page.locator('#verify').evaluate('el => { el.style.display = "block"; el.open = true }')
                    page.set_input_files('#file', dict(name='a', mimeType='text/plain', buffer=b'abc'))
                    for expected in (digest, '0' * 64):
                        page.locator('#expected').evaluate('(el,v)=>el.value=v', expected)
                        page.locator('form button').click()
                        page.wait_for_function('hex=>document.querySelector("#result").textContent.includes(hex)', arg=digest)
                        assert bool(page.locator('#result.error').count()) == (expected != digest)
            for old, new in (('', 'start.html?lang=' + lang), ('#loop', f'api.html?lang={lang}#agent'), ('#export', f'api.html?lang={lang}#export')):
                page.goto(f'{root}guides.html?lang={lang}{old}')
                page.wait_for_url(root + new)
            page.goto(f'{root}example.html?lang={lang}#pong/build')
            page.locator('main[data-state=ready] #build').wait_for()
            assert head(page)[0] == f'{root}example.html?lang={lang}&game=pong'
            page.locator('.nav-lang').click()
            page.wait_for_function('l => document.documentElement.lang === l', arg='en' if lang == 'fr' else 'fr')

            def navigate(section):
                if width <= 1050:
                    page.locator('.burger').click()
                else:
                    page.locator('.topbar .group', has=page.locator(f'a[href="#{section}"]')).locator('button').click()
                page.locator(f'#menu a[href="#{section}"]').click()
                assert not page.locator('.topbar.open, .group.open').count()

            page.goto(f'{root}learn.html?lang={lang}#example/booster')
            page.wait_for_selector('.explorer article pre')
            assert page.locator('.explorer aside a.active').inner_text() == 'README.md'
            page.evaluate('localStorage.clear()')
            page.goto(f'{root}learn.html?lang={lang}#tutorials')
            page.wait_for_selector('.cards a')
            assert page.locator('.card').count() == 12
            assert page.locator('.card.scratch').get_attribute('href').endswith('page=tutorials/from-scratch')
            page.locator('a[href="#lesson/starbot"]').click()
            page.wait_for_selector('article label input')
            for os_name in ('Windows', 'Linux'):
                choice = page.locator('.platform button', has_text=os_name)
                choice.click()
                assert choice.get_attribute('aria-pressed') == 'true'
            page.locator('article label input').check()
            page.locator('article .pager .cta').click()
            page.wait_for_selector('article .figure img')
            assert page.locator('aside progress').get_attribute('value') == '1'
            assert page.locator('article h1').bounding_box()['y'] < 310
            navigate('tutorials')
            page.locator('.featured[href="#lesson/starbot/2"]').click()
            page.wait_for_selector('article .figure img')
            if width <= 1050:
                page.locator('article .picker').select_option(index=2)
                page.wait_for_url('**/starbot/3')
                page.locator('article .picker').select_option(index=1)
                page.wait_for_url('**/starbot/2')
            page.locator('article .source').click()
            page.wait_for_selector('article pre')
            # The file viewer shows the whole file, in the code block of every page.
            assert page.locator('article .codebox').count() == 1
            assert not page.locator('article .unfold').count()
            assert 'ppokit.task' in page.inner_text('article pre')
            page.locator('article a').first.click()
            page.wait_for_selector('article .figure img')
            assert page.url.endswith('/starbot/2')
            page.locator('.setup summary').click()
            page.locator('.setup .actions .outline').first.click()
            page.wait_for_selector('article pre')
            assert page.url.endswith('README.md?step=2')
            assert page.locator('article a').first.get_attribute('href') == '#lesson/starbot/2'
            if width == 1380:
                with page.expect_download() as downloaded:
                    page.locator('a[download]').click()
                assert downloaded.value.suggested_filename == 'starbot.zip'
                assert downloaded.value.failure() is None
            # A long block opens on its first lines, and its button shows the others.
            page.goto(f'{root}example.html?lang={lang}&game=pong')
            fold = page.locator('.unfold').first
            assert fold.get_attribute('aria-expanded') == 'false'
            fold.click()
            assert fold.get_attribute('aria-expanded') == 'true'
            page.goto(f'{root}learn.html?lang={lang}#examples')
            page.wait_for_url(f'**/example.html?lang={lang}')
            page.goto(f'{root}learn.html?lang={lang}#tutorials')
            page.wait_for_selector('.cards a')
            navigate('reference')
            page.wait_for_function('document.querySelector(".doc-nav select").value.endsWith("#reference")')
            page.locator('input[type=search]').evaluate("el=>{el.value='ppokit-run';el.dispatchEvent(new Event('input'))}")
            assert 0 < page.locator('details').count() < 23
            page.locator('summary').first.click()
            assert page.locator('details[open]').count() == 1
            assert page.evaluate('document.documentElement.scrollWidth') <= width
    # The complete guides: every page opens, and every link and picture leads somewhere.
    listed, titles, targets = set(), {}, set()
    for width in (1380, 360):
        page.set_viewport_size(dict(width=width, height=890))
        page.goto(f'{root}manual.html?lang=en')
        names = page.eval_on_selector_all('.shelf a', 'all => all.map(a => new URL(a.href).searchParams.get("page"))')
        listed = {f'site/manual/{name}.md' for name in names}
        for name in names:
            page.goto(f'{root}manual.html?lang=en&page={name}')
            page.wait_for_selector('article h1')
            page.wait_for_function('!document.querySelector("article img[src$=\'.gif\']")')
            assert page.evaluate('document.documentElement.scrollWidth') <= width, page.url
            french = os.path.isfile(f'site/manual/{name}.fr.md')
            assert head(page) == (f'{root}manual.html?lang=en&page={name}', 3 if french else 0), page.url
            titles[name] = set(page.eval_on_selector_all('article [id]', 'all => all.map(e => e.id)'))
            targets |= {(name, h) for h in page.eval_on_selector_all(
                'article a', 'all => all.map(a => a.getAttribute("href"))')}
            for picture in page.eval_on_selector_all('article img', 'all => all.map(i => i.getAttribute("src"))'):
                assert os.path.isfile('site/' + picture), (name, picture)
            for film in page.eval_on_selector_all('article video[poster^="manual/"]', 'all => all.map(v => v.getAttribute("poster").slice(0, -4))'):
                assert all(os.path.isfile(f'site/{film}.{kind}') for kind in ('gif', 'mp4', 'jpg')), (name, film)
    assert listed == {p.as_posix() for p in pathlib.Path('site/manual').rglob('*.md') if not p.name.endswith('.fr.md')}
    # A guide that also has a French file opens in French, and its links lead somewhere too.
    for file in pathlib.Path('site/manual').rglob('*.fr.md'):
        name = file.relative_to('site/manual').as_posix()[:-6]
        page.goto(f'{root}manual.html?lang=fr&page={name}')
        page.wait_for_selector('article[lang=fr] h1')
        assert page.evaluate('document.documentElement.scrollWidth') <= width, page.url
        assert head(page) == (f'{root}manual.html?lang=fr&page={name}', 3), page.url
        titles[name] |= set(page.eval_on_selector_all('article [id]', 'all => all.map(e => e.id)'))
        targets |= {(name, h) for h in page.eval_on_selector_all(
            'article a', 'all => all.map(a => a.getAttribute("href"))')}
    for name, href in targets:
        url = urlparse(href)
        if url.scheme:
            continue
        query = dict(parse_qsl(url.query))
        if url.path in ('', 'manual.html'):
            goal = query.get('page', name)
            assert goal in titles, (name, href)
            assert not url.fragment or unquote(url.fragment) in titles[goal], (name, href)
        elif url.path == 'learn.html':
            _, kit, *path = url.fragment.split('/', 2)
            files = json.loads(pathlib.Path(f'site/examples/{kit}.json').read_text())
            assert not path or path[0] in files, (name, href)
        else:
            assert os.path.isfile('site/' + url.path), (name, href)
    # Each tutorial shows its network being built in Studio, then its learning curve.
    for lesson in ('pong', 'starbot', 'starteam', 'flappy', 'apex', 'storm'):
        with open(f'site/lessons/{lesson}.json', encoding='utf-8') as file:
            steps = json.load(file)['steps']
        for key, shown in (('network', '.bench video'), ('curve', '.training svg')):
            number = next(i for i, step in enumerate(steps, 1) if key in step)
            page.goto(f'{root}learn.html?lang=fr#lesson/{lesson}/{number}')
            page.locator(f'article {shown}').wait_for()
    page.goto(f'{root}learn.html?lang=fr#lesson/pong')
    page.evaluate("() => { Storage.prototype.setItem = () => { throw Error('denied') } }")
    page.locator('.pager .cta').click()
    page.wait_for_url('**/pong/2')
    page.wait_for_selector('article .note:has-text("Progression temporaire")')
    assert page.locator('aside progress').get_attribute('value') == '1'
    page.locator('.later').click()
    page.wait_for_url('**/pong/3')
    assert page.locator('aside progress').get_attribute('value') == '1'
    # The menu: its groups open and close with the mouse and the keyboard, and every link leads somewhere.
    page.set_viewport_size(dict(width=1380, height=890))
    page.goto(f'{root}index.html?lang=fr')
    first, second = page.locator('.topbar .group > button').all()
    first.click()
    second.click()
    assert page.locator('.topbar .group.open').count() == 1 and first.get_attribute('aria-expanded') == 'false'
    page.keyboard.press('Escape')
    assert not page.locator('.topbar .group.open').count()
    for href in page.eval_on_selector_all('#menu a, .sitefoot a, #questions a', 'all => all.map(a => a.href)'):
        if href.startswith(root):
            url = urlparse(href)
            assert os.path.isfile(url.path[1:]), href
            if url.path.endswith('index.html') and url.fragment:
                assert page.locator('#' + url.fragment).count() == 1, href
    # The page for an unknown address, served here under the address of the real site.
    page.route('**/ppostudio-production/**', lambda route: route.fulfill(
        path='site/' + (urlparse(route.request.url).path.split('/ppostudio-production/')[1] or '404.html')))
    page.goto(f'{root[:-5]}ppostudio-production/')
    assert page.locator('h1:visible').count() == 1 and page.locator('.sitefoot').is_visible()
    page.close()

    # Downloads, with a made-up catalog of 16 packages, then with none.
    release = f'https://github.com/benoitfragit/ppostudio-production/releases/download/v{stub.VERSION}/'
    packages = stub.catalog()['packages']
    systems = {
        'windows': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140 Safari/537.36',
        'linux': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36',
        '': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/140 Mobile Safari/537.36',
        'mac': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15',
    }

    def link(product, system, arch='x64', config='release'):
        return release + next(p['file'] for p in packages if (p['product'], p['os'], p['arch'], p['config'])
                              == (product, system, arch, config))

    def visit(name, agent, data, lang='fr', width=1280):
        context = browser.new_context(user_agent=agent, viewport=dict(width=width, height=800))
        # Only the user agent speaks: Chromium would add the hints of this machine.
        context.add_init_script("Object.defineProperty(navigator, 'userAgentData', { get() {} })")
        view = context.new_page()
        view.on('pageerror', lambda e: errors.append(str(e)))
        view.route('**/releases.json', lambda route: route.fulfill(json=data))
        view.goto(f'{root}{name}.html?lang={lang}')
        return view

    def links(view, selector):
        return view.locator(selector).evaluate_all('all => all.map(a => a.href)')

    for system, agent in systems.items():
        for lang in ('fr', 'en'):
            for width in (1280, 390, 360):
                view = visit('downloads', agent, stub.catalog(), lang, width)
                view.wait_for_selector('main[data-state=ready]')
                assert view.evaluate('document.documentElement.scrollWidth') <= width
                shown = [system] if system in ('windows', 'linux') else ['windows', 'linux']
                for product in ('runtime', 'sdk'):
                    assert links(view, f'.get[data-product={product}] a') == [link(product, s) for s in shown]
                assert links(view, '.matrix a') and sorted(links(view, '.matrix a')) == sorted(
                    release + p['file'] for p in packages)
                assert view.locator('.steps li').count() == 3
                for a in view.locator('.matrix a').all():
                    assert a.bounding_box()['height'] >= 44
                view.context.close()

    view = visit('downloads', systems['windows'], stub.catalog())
    view.wait_for_selector('main[data-state=ready]')
    assert view.locator('#terminal details').count() == 1
    view.locator('#system button[value=linux]').focus()
    view.keyboard.press('Enter')
    assert links(view, '.get[data-product=runtime] a') == [link('runtime', 'linux')]
    assert '-runtime-9.8.7-linux-x64-release.tar.gz' in view.inner_text('#terminal pre')
    assert view.evaluate('document.activeElement.value') == 'linux'
    # A link to the SDK shows the steps of the SDK, and another system keeps them.
    sdk = visit('downloads', systems['linux'], stub.catalog())
    sdk.goto(sdk.url + '&product=sdk')
    sdk.wait_for_selector('main[data-state=ready]')
    assert '-sdk-9.8.7-linux-x64-release.tar.gz' in sdk.inner_text('#terminal pre')
    sdk.locator('#system button[value=windows]').click()
    sdk.locator('#terminal summary').click()
    assert '-sdk-9.8.7-windows-x64-release.zip' in sdk.inner_text('#terminal pre')
    sdk.context.close()
    # The steps follow the archive taken in the table.
    view.evaluate("document.addEventListener('click', e => e.target.closest('a') && e.preventDefault())")
    view.locator(f'.matrix a[href="{link("sdk", "windows", "x86", "debug")}"]').click()
    view.locator('#terminal summary').click()
    assert '-sdk-9.8.7-windows-x86-debug.zip' in view.inner_text('#terminal pre')
    # A known file name fills in its checksum, even renamed by the browser.
    view.locator('#verify summary').click()
    name = packages[5]['file']
    view.set_input_files('#file', dict(name=name.replace('.zip', ' (1).zip').replace('.tar.gz', '(1).tar.gz'),
                                       mimeType='application/zip', buffer=b'abc'))
    assert view.input_value('#expected') == packages[5]['sha256']
    view.locator('form button').click()
    view.wait_for_selector('#result.error')
    view.context.close()

    empty = dict(schema=2, packages=[])
    for system, agent in systems.items():
        view = visit('downloads', agent, empty, width=390)
        view.wait_for_selector('main[data-state=empty]')
        assert view.locator('.soon').count() == 2
        assert view.locator('.waiting').is_visible()
        assert not view.locator('.get a, .get button').count()
        assert not view.locator('.filled:visible, .os:visible').count()
        view.context.close()
        view = visit('index', agent, empty)
        view.wait_for_selector('#get[href="#gallery"]')
        view.context.close()
        view = visit('index', agent, stub.catalog())
        if system in ('windows', 'linux'):
            view.wait_for_selector(f'#get[href="{link("runtime", system)}"]')
            # A version that nobody described yet is in the list all the same.
            assert view.locator('.history b').first.inner_text() == 'v' + stub.VERSION
            assert {'windows': 'Windows', 'linux': 'Linux'}[system] in view.inner_text('#get')
        else:
            view.wait_for_load_state('networkidle')
            assert '/downloads.html' in view.locator('#get').get_attribute('href')
        view.context.close()
    # An invalid catalog leads to GitHub.
    view = visit('downloads', systems['linux'], dict(schema=1, packages=[]))
    view.wait_for_selector('main[data-state=error] #lead a')
    view.context.close()
    browser.close()
    server.shutdown()
assert not errors, errors
print('Twelve pages, the fifteen examples, the complete guides, two locales, four widths, 16 packages, empty catalog, gallery, history and file checks passed.')
