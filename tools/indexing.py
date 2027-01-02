"""Tell search engines which pages exist.

python tools/indexing.py             writes site/sitemap.xml, before the deployment
python tools/indexing.py --notify    sends the pages changed by the last commit to Bing (IndexNow)
python tools/indexing.py --notify --all    sends every page
"""
import json
import subprocess
import sys
import urllib.request
from pathlib import Path
from xml.sax.saxutils import escape

HOST = 'benoitfragit.github.io'
BASE = f'https://{HOST}/ppostudio-production/'
# Public by design: IndexNow reads it at BASE + KEY.txt to check that the site sent the request.
KEY = 'c363b5b369c5a08817adc069c0ce388f'
SITE = Path('site')


def pages():
    """Every page: the file that holds its content, then its address in each language."""
    def both(name, part=''):
        return {lang: f'{BASE}{name}?lang={lang}{part}' for lang in ('fr', 'en')}

    yield 'index.html', both('')
    for name in ('start', 'studio', 'news', 'models', 'example', 'learn', 'manual', 'api', 'booster', 'plates', 'flight', 'cloudbreak', 'downloads'):
        yield name + '.html', both(name + '.html')
    for folder in ('examples', 'advanced'):
        for kit in sorted((SITE / folder).glob('*.json')):
            yield f'{folder}/{kit.name}', both('example.html', '&game=' + kit.stem)
    for guide in sorted((SITE / 'manual').glob('*/*.md')):
        if guide.name.endswith('.fr.md'):
            continue
        name = guide.relative_to(SITE / 'manual').with_suffix('').as_posix()
        urls = both('manual.html', '&page=' + name)
        yield f'manual/{name}.md', urls if guide.with_suffix('.fr.md').exists() else {'en': urls['en']}


def sitemap():
    rows = []
    for _, urls in pages():
        others = [('x-default', urls['en']), *urls.items()] if len(urls) > 1 else []
        links = ''.join(f'<xhtml:link rel="alternate" hreflang="{lang}" href="{escape(url)}"/>' for lang, url in others)
        rows += [f'<url><loc>{escape(url)}</loc>{links}</url>' for url in urls.values()]
    text = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
            'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + '\n'.join(rows) + '\n</urlset>\n')
    (SITE / 'sitemap.xml').write_text(text, encoding='utf-8')
    print(len(rows), 'addresses in site/sitemap.xml')


def notify(everything):
    changed = subprocess.run(['git', 'diff', '--name-only', 'HEAD~1', 'HEAD', '--', 'site'],
                             capture_output=True, text=True, check=True).stdout.split() if not everything else ()
    urls = [url for file, both in pages() if everything or f'site/{file}' in changed for url in both.values()]
    if not urls:
        print('No page to announce')
        return
    body = dict(host=HOST, key=KEY, keyLocation=f'{BASE}{KEY}.txt', urlList=urls)
    request = urllib.request.Request('https://api.indexnow.org/indexnow', json.dumps(body).encode(),
                                     {'Content-Type': 'application/json; charset=utf-8'})
    with urllib.request.urlopen(request, timeout=30) as answer:
        print(len(urls), 'addresses sent to IndexNow:', answer.status)


if '--notify' in sys.argv:
    notify('--all' in sys.argv)
else:
    assert (SITE / f'{KEY}.txt').read_text().strip() == KEY
    sitemap()
