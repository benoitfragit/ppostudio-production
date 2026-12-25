"""Run from the checkout root, including the project subdirectory in URLs."""
import hashlib
import http.server
import os
import threading
from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


errors = []
with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN'))
    page = browser.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    root = f'http://127.0.0.1:{server.server_port}/site/'
    digest = hashlib.sha256(b'abc').hexdigest()
    for width in (1380, 390, 320):
        page.set_viewport_size(dict(width=width, height=890))
        for lang in ('fr', 'en'):
            for name in ('index', 'downloads', 'guides'):
                page.goto(f'{root}{name}.html?lang={lang}')
                assert page.locator('html').get_attribute('lang') == lang
                assert page.evaluate('document.documentElement.scrollWidth') <= width, page.url
                if name == 'guides':
                    assert page.locator('.copy-toolbar button').count() >= 3
                    assert page.locator('.dl').get_attribute('href').endswith('?lang=' + lang)
                if name == 'index':
                    page.locator('#featured .next').click()
                    assert page.inner_text('#featured strong') == 'Starteam'
                    page.locator('#featured .prev').click()
                    assert page.inner_text('#featured strong') == 'Walker'
                    for tab in page.locator('.tabs button').all():
                        tab.click()
                        page.locator('.shot img').evaluate('img => img.decode()')
                    page.locator('.shot').click()
                    page.keyboard.press('Escape')
                    page.locator('#older').click()
                    assert page.locator('.history div').count() >= 10
                    assert page.locator('.gallery button').count() == 6
                    for img in page.locator('.gallery img').all():
                        img.evaluate('img => {img.loading="eager"; return img.decode()}')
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
                    page.wait_for_selector('#results > :not(noscript)')
                    assert 'indisponible' not in page.inner_text('#results')
                    assert 'unavailable' not in page.inner_text('#results')
                    page.set_input_files('#file', dict(name='a', mimeType='text/plain', buffer=b'abc'))
                    for expected in (digest, '0' * 64):
                        page.locator('#expected').evaluate('(el,v)=>el.value=v', expected)
                        page.locator('form button').click()
                        page.wait_for_function('hex=>document.querySelector("#result").textContent.includes(hex)', arg=digest)
                        assert bool(page.locator('#result.error').count()) == (expected != digest)
            def navigate(section):
                if width <= 1050:
                    page.locator('.burger').click()
                page.locator(f'#menu a[href="#{section}"]').click()
                assert not page.locator('.topbar.open').count()

            page.evaluate('localStorage.clear()')
            page.goto(f'{root}learn.html?lang={lang}#tutorials')
            page.wait_for_selector('.cards a')
            assert page.locator('.card').count() == 4
            page.locator('a[href="#lesson/starbot"]').click()
            page.wait_for_selector('article label input')
            for os_name in ('Windows', 'Linux'):
                choice = page.locator('.platform button', has_text=os_name)
                choice.click()
                assert choice.get_attribute('aria-pressed') == 'true'
            page.locator('article label input').check()
            page.locator('article .actions .cta').click()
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
            wrap = page.locator('article .bar button').first
            before = wrap.inner_text()
            wrap.click()
            assert before != wrap.inner_text()
            assert 'ppokit.task' in page.inner_text('article pre')
            page.locator('article a').first.click()
            page.wait_for_selector('article .figure img')
            assert page.url.endswith('/starbot/2')
            page.locator('.setup summary').click()
            page.locator('.setup .actions .outline').click()
            page.wait_for_selector('article pre')
            assert page.url.endswith('README.md?step=2')
            assert page.locator('article a').first.get_attribute('href') == '#lesson/starbot/2'
            if width == 1380:
                with page.expect_download() as downloaded:
                    page.locator('a[download]').click()
                assert downloaded.value.suggested_filename == 'starbot.zip'
                assert downloaded.value.failure() is None
            navigate('examples')
            page.wait_for_selector('.card')
            assert page.locator('.card').count() == 9
            navigate('reference')
            page.locator('input[type=search]').evaluate("el=>{el.value='ppokit-run';el.dispatchEvent(new Event('input'))}")
            assert 0 < page.locator('details').count() < 23
            page.locator('summary').first.click()
            assert page.locator('details[open]').count() == 1
            assert page.evaluate('document.documentElement.scrollWidth') <= width
    page.goto(f'{root}learn.html?lang=fr#lesson/pong')
    page.evaluate("() => { Storage.prototype.setItem = () => { throw Error('denied') } }")
    page.locator('.pager .cta').click()
    page.wait_for_url('**/pong/2')
    page.wait_for_selector('article .note:has-text("Progression temporaire")')
    assert page.locator('aside progress').get_attribute('value') == '1'
    page.locator('.skip').click()
    page.wait_for_url('**/pong/3')
    assert page.locator('aside progress').get_attribute('value') == '1'
    browser.close()
    server.shutdown()
assert not errors, errors
print('Four pages, two locales, three widths, gallery, history and file checks passed.')
