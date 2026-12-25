"""A browser that holds files of two versions must get the page back by itself. Run from the checkout root."""
import http.server
import os
import threading
from playwright.sync_api import sync_playwright


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


with http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_BIN'))
    root = f'http://127.0.0.1:{server.server_port}/site/'
    # The file that is old, and what it lacks or declares twice: the script of the page then stops.
    for stale, change in (
        ('example.html', lambda text: ''.join(line for line in text.splitlines(True) if 'drawing.js' not in line)),
        ('examples.js', lambda text: text + '\nconst onScreen = 0;\n'),
        ('drawing.js', lambda text: text.replace('function networkFilm', 'function formerName')),
    ):
        page = browser.new_page()
        served = []

        def answer(route, request):
            served.append(request.url)
            if len(served) > 1:
                return route.continue_()
            with open('site/' + stale, encoding='utf-8') as file:
                kind = 'text/html' if stale.endswith('.html') else 'text/javascript'
                route.fulfill(body=change(file.read()), content_type=kind + '; charset=utf-8')

        page.route(lambda url: url.split('?')[0].endswith('/' + stale), answer)
        page.goto(root + 'example.html?lang=fr&game=walker')
        page.locator('main[data-state=ready] .bench video').wait_for()
        assert len(served) >= 2, stale
        page.close()
    # A file that stays broken: one new try, then a sentence and a link instead of an empty page.
    page = browser.new_page()
    loads = []
    page.on('request', lambda request: loads.append(1) if request.is_navigation_request() else None)
    page.route('**/examples.js*', lambda route: route.fulfill(body='throw Error("broken")', content_type='text/javascript'))
    page.goto(root + 'example.html?lang=fr')
    page.get_by_text('Réessayer').wait_for()
    assert len(loads) == 2, loads
    browser.close()
print('A page of two versions repairs itself, and a broken page says so.')
