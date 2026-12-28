"""Audit the rendered French and English links under the GitHub Pages prefix.

Generate the local example archives first with python tests/examples.py.
External requests use Python's default certificate store and proxy settings.
"""

import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
from threading import Thread
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from playwright.sync_api import Error, sync_playwright


SITE = Path(__file__).resolve().parents[1] / "site"
PREFIX = "/ppostudio-production/"
PUBLIC_HOST = "benoitfragit.github.io"
MEDIA = re.compile(r"\.(?:webm|mp4|gif|zip|gz|msi|exe|7z|dmg|deb|rpm)$", re.I)
READY = {
    "api.html": "main[data-state=ready]",
    "downloads.html": "main[data-state=ready]",
    "example.html": "main[data-state=ready]",
    "index.html": "#benchmarks[data-state=ready]",
    "models.html": "main[data-state=ready]",
    "learn.html": "main h1",
}


class PagesServer(ThreadingHTTPServer):
    request_queue_size = 64


class PagesHandler(SimpleHTTPRequestHandler):
    """Serve site/ at the same prefix as the published project."""

    protocol_version = "HTTP/1.1"

    def do_GET(self):
        path = urlsplit(self.path).path
        if MEDIA.search(path) or Path(path).suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".avif"}:
            self.send_response(204)
            self.end_headers()
            return
        super().do_GET()

    def end_headers(self):
        suffix = Path(urlsplit(self.path).path).suffix
        if suffix not in {"", ".html", ".json", ".md"}:
            self.send_header("Cache-Control", "max-age=3600")
        super().end_headers()

    def translate_path(self, path):
        if not path.startswith(PREFIX):
            return str(SITE / ".invalid-site-prefix")
        return super().translate_path("/" + path[len(PREFIX):])

    def copyfile(self, source, output):
        try:
            super().copyfile(source, output)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *_):
        pass


SNAPSHOT = """() => {
    const links = [];
    const collect = (selector, attribute) => {
        for (const element of document.querySelectorAll(selector)) {
            const value = element.getAttribute(attribute).trim();
            if (value) links.push([new URL(value, element.baseURI).href, attribute]);
        }
    };
    collect('a[href], area[href], link[href]', 'href');
    collect('[src]', 'src');
    collect('[poster]', 'poster');
    collect('[data-poster]', 'data-poster');
    collect('meta[property="og:image"][content], meta[name="twitter:image"][content]', 'content');
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
        const properties = new Set(['url', 'image', 'downloadUrl', 'license', 'thumbnailUrl', 'contentUrl']);
        const visit = value => {
            for (const [name, child] of Object.entries(value)) {
                if (properties.has(name) && typeof child === 'string') {
                    links.push([new URL(child, document.baseURI).href, 'structured data']);
                } else if (child && typeof child === 'object') {
                    visit(child);
                }
            }
        };
        visit(JSON.parse(script.textContent));
    }
    for (const element of document.querySelectorAll('[srcset]')) {
        for (const candidate of element.getAttribute('srcset').split(/,(?=\\s|[^,]+\\s+[\\d.]+[wx])/)) {
            const value = candidate.trim().split(/\\s+/)[0];
            if (value) links.push([new URL(value, element.baseURI).href, 'srcset']);
        }
    }
    for (const option of document.querySelectorAll('select.picker option[value], .doc-nav option[value]')) {
        links.push([new URL(option.value, document.baseURI).href, 'option']);
    }
    return {
        links,
        anchors: [...document.querySelectorAll('[id], a[name]')].map(e => e.id || e.name),
        activeFile: document.querySelector('.explorer aside a.active')?.textContent,
        selected: !!document.querySelector('#selected'),
        lesson: !!document.querySelector('main article .pager, main .split .picker'),
        example: !!document.querySelector('main .step'),
        guide: !!document.querySelector('main article h1'),
        models: [...document.querySelectorAll('.games button')].map(b => b.value),
    };
}"""


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def route_path(path):
    return path.removeprefix(PREFIX) or "index.html"


def route_query(query):
    return dict(parse_qsl(query))


def document_key(url, language):
    parts = urlsplit(url)
    name = route_path(parts.path)
    query = route_query(parts.query)
    query.setdefault("lang", language)
    fragment = unquote(parts.fragment)
    dynamic = ""
    if name == "api.html":
        # One page of the SDK at a time; the names of a class (ref/agent/Act) are inside its page.
        dynamic = "/".join(fragment.split("/")[:2])
    elif name == "learn.html":
        dynamic = fragment
    elif name == "models.html":
        if fragment and fragment != "top":
            dynamic = fragment
    elif name in {"example.html", "guides.html"}:
        dynamic = fragment
    if name == "learn.html" and dynamic.startswith("example/"):
        dynamic = dynamic.partition("?step=")[0]
    return name, urlencode(sorted(query.items())), dynamic


class PreserveHeadRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        redirected = super().redirect_request(req, fp, code, msg, headers, newurl)
        # urllib otherwise changes HEAD to GET when following a release asset redirect.
        if redirected is not None and req.get_method() == "HEAD":
            redirected.method = "HEAD"
        return redirected


EXTERNAL_OPENER = build_opener(PreserveHeadRedirect())


def external_probe(url):
    """Follow redirects and distinguish a definitive missing response from access failures."""
    headers = {"User-Agent": "PPOStudio link audit"}
    for method in ("HEAD", "GET"):
        try:
            request = Request(url, method=method, headers=headers)
            with EXTERNAL_OPENER.open(request, timeout=9) as response:
                target = response.geturl()
                if urlsplit(target).path.startswith("/login"):
                    return "unverified", f"sign-in required ({target})"
                return "ok", f"HTTP {response.status}"
        except HTTPError as error:
            status = error.code
            error.close()
            if method == "HEAD" and status in {400, 405, 501}:
                if MEDIA.search(urlsplit(url).path) or "/releases/download/" in url:
                    return "unverified", f"HTTP {status}, HEAD unsupported for download"
                headers["Range"] = "bytes=0-0"
                continue
            if status in {404, 410}:
                return "broken", f"HTTP {status}"
            return "unverified", f"HTTP {status}"
        except (URLError, OSError, ValueError) as error:
            return "unverified", str(error)


class Audit:
    def __init__(self, base):
        self.origin = urlsplit(base).netloc
        self.todo = set()
        self.scheduled = set()
        self.pages = {}
        self.local = defaultdict(set)
        self.external = defaultdict(set)
        self.other = defaultdict(set)
        self.errors = defaultdict(set)
        self.lessons = {
            path.stem: len(read_json(path)["steps"])
            for path in (SITE / "lessons").glob("*.json")
            if path.stem != "reference"
        }
        self.model_ids = set(read_json(SITE / "models.json"))
        guides = SITE / "manual"
        self.guides = {
            path.relative_to(guides).with_suffix("").as_posix()
            for path in guides.rglob("*.md") if not path.name.endswith(".fr.md")
        }

    def url(self, key):
        path, query, fragment = key
        return urlunsplit(("http", self.origin, PREFIX + path, query, fragment))

    def queue(self, key):
        if key not in self.scheduled:
            self.scheduled.add(key)
            self.todo.add(key)

    def seed(self):
        for language in ("fr", "en"):
            query = f"lang={language}"
            for page in sorted(SITE.glob("*.html")):
                self.queue((page.name, query, ""))
            for guide in sorted(self.guides):
                self.queue(("manual.html", urlencode({"lang": language, "page": guide}), ""))
            for lesson, steps in sorted(self.lessons.items()):
                for step in range(1, steps + 1):
                    self.queue(("learn.html", query, f"lesson/{lesson}/{step}"))
            for anchor in ("team", "loop", "export"):
                self.queue(("guides.html", query, anchor))
            self.queue(("downloads.html", f"{query}&product=sdk", ""))

    def collect(self, source, href, kind):
        parts = urlsplit(href)
        if parts.scheme in {"blob", "data"}:
            return
        if parts.scheme not in {"http", "https"}:
            display = parts.scheme + ":" + parts.path
            self.other[display].add(source)
            if parts.scheme == "mailto" and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", parts.path):
                self.errors["invalid email address", display].add(source)
            if parts.scheme in {"javascript", "file"}:
                self.errors["unsupported link scheme", display].add(source)
            return
        internal = parts.netloc == self.origin or parts.hostname == PUBLIC_HOST and parts.path.startswith(PREFIX)
        if not internal:
            self.external[href].add(source)
            return
        if not parts.path.startswith(PREFIX):
            self.errors["escaped project prefix", parts.path].add(source)
            return
        path = route_path(unquote(parts.path))
        if not (SITE / path).is_file():
            self.errors["missing local file", path].add(source)
            return
        language = route_query(urlsplit(source).query).get("lang", "en")
        local_url = urlunsplit(("http", self.origin, parts.path, parts.query, parts.fragment))
        key = document_key(local_url, language)
        self.local[key, unquote(parts.fragment)].add(source)
        if path.endswith(".html") and kind != "request":
            self.queue(key)

    def snapshot(self, page, source):
        data = page.evaluate(SNAPSHOT)
        for href, kind in data["links"]:
            self.collect(source, href, kind)
        return data

    def visit(self, page, key):
        source = self.url(key)
        name, query, fragment = key
        requests = set()

        def request_seen(request):
            if request.resource_type != "document":
                requests.add(request.url)

        page.on("request", request_seen)
        try:
            current = urlsplit(page.url)
            target = urlsplit(source)
            same_document = current._replace(fragment="") == target._replace(fragment="")
            if name == "learn.html" and same_document and current.fragment != target.fragment:
                # Wait until the SPA replaces its content before collecting the new route.
                page.evaluate("""fragment => {
                    window.linkAuditPrevious = document.querySelector("main").firstElementChild;
                    location.hash = fragment;
                }""", target.fragment)
                if fragment != "examples":
                    page.wait_for_function(
                        'document.querySelector("main").firstElementChild !== window.linkAuditPrevious'
                    )
            else:
                if same_document:
                    page.goto("about:blank")
                response = page.goto(source, wait_until="commit")
                if response is None or response.status >= 400:
                    raise RuntimeError(f"HTTP {response.status if response else 'no response'}")
            if name == "guides.html" and route_query(query).get("view") != "guides":
                dest = {"team": "example.html", "loop": "api.html", "export": "api.html"}.get(fragment, "start.html")
                page.wait_for_url(re.compile(r"/" + re.escape(dest) + r"(?:[?#]|$)"))
            elif name == "learn.html" and fragment == "examples":
                page.wait_for_url("**/example.html?lang=*")
            elif name == "example.html" and (
                route_query(query).get("game") in {"conveyor", "tanks"} or fragment in {"conveyor", "tanks"}
            ):
                page.wait_for_url("**/manual.html?*")
            page.wait_for_load_state("domcontentloaded")
            actual = route_path(urlsplit(page.url).path)
            ready = READY.get(actual)
            if actual == "manual.html":
                ready = "article .code, article > p" if route_query(urlsplit(page.url).query).get("page") else ".shelf a"
            if ready:
                page.wait_for_selector(ready, state="attached")
            if actual == "manual.html":
                page.wait_for_function("!document.querySelector(\"article img[src$='.gif']\")")
            data = self.snapshot(page, source)
            self.pages[key] = (document_key(page.url, route_query(query)["lang"]), data)
            if actual == "index.html":
                if page.locator("#older").count():
                    page.locator("#older").evaluate("(b) => b.click()")
                    self.snapshot(page, source)
                for button in page.locator(".gallery button").all():
                    button.evaluate("(b) => b.click()")
                    self.snapshot(page, source)
                    page.locator("#replay").evaluate("(d) => d.close()")
                for tab in page.locator(".tabs button").all():
                    tab.evaluate("(b) => b.click()")
                    self.snapshot(page, source)
                for control in ("#replay .next",):
                    page.locator(".gallery button").first.evaluate("(b) => b.click()")
                    count = page.locator(control).evaluate(
                        "(b) => +b.closest('.deck').querySelector('.deckhead span').textContent.split('/')[1]"
                    )
                    for _ in range(count):
                        self.snapshot(page, source)
                        page.locator(control).evaluate("(b) => b.click()")
            if actual == "models.html":
                for model in data["models"]:
                    self.queue((name, query, model))
                for moment in page.locator(".moments button").all():
                    moment.evaluate("(b) => b.click()")
                    self.snapshot(page, source)
        except (Error, RuntimeError) as error:
            self.errors["page did not render", str(error).splitlines()[0]].add(source)
        finally:
            page.remove_listener("request", request_seen)
        for href in sorted(requests):
            self.collect(source, href, "request")

    def validate(self):
        for (key, anchor), sources in self.local.items():
            name, query, fragment = key
            if not name.endswith(".html") or key not in self.pages:
                continue
            actual, data = self.pages[key]
            reason = None
            if name == "manual.html" and route_query(query).get("page") and not data["guide"]:
                reason = "unknown manual page"
            elif name == "example.html":
                if route_query(query).get("game") and not data["example"] and actual[0] == name:
                    reason = "unknown example"
                if fragment:
                    _, _, part = fragment.partition("/")
                    if route_query(query).get("game"):
                        part = fragment
                    elif not data["example"] and actual[0] == name:
                        reason = "unknown example"
                    if part and part not in data["anchors"]:
                        reason = "missing example anchor"
            elif name == "learn.html" and anchor:
                kind, _, suffix = anchor.partition("/")
                slug, _, detail = suffix.partition("/")
                if kind == "example":
                    filename, _, step = detail.partition("?step=")
                    if data["activeFile"] != (filename or "README.md"):
                        reason = "unknown project or project file"
                    elif step and (not step.isdigit() or not 1 <= int(step) <= self.lessons.get(slug, 0)):
                        reason = "invalid return step"
                elif kind == "lesson":
                    if slug not in self.lessons or not data["lesson"]:
                        reason = "unknown lesson"
                    elif detail and (not detail.isdigit() or not 1 <= int(detail) <= self.lessons[slug]):
                        reason = "invalid lesson step"
                elif kind == "reference" and slug and not data["selected"]:
                    reason = "unknown reference entry"
                elif kind not in {"tutorials", "examples", "reference"}:
                    reason = "unknown learning route"
            elif name == "models.html" and anchor in self.model_ids:
                if anchor not in data["models"]:
                    reason = "unknown model"
            elif actual[0] == name and anchor and anchor.lower() != "top" and anchor not in data["anchors"]:
                reason = "missing anchor"
            if reason:
                target = self.url((name, query, anchor)).partition(PREFIX)[2]
                self.errors[reason, target].update(sources)

    def print_sources(self, sources):
        labels = sorted({source.partition(PREFIX)[2] for source in sources})
        print("  from " + ", ".join(labels[:4]) + (f" (+{len(labels) - 4})" if len(labels) > 4 else ""))

    def report(self, check_external, verbose):
        for (reason, target), sources in sorted(self.errors.items()):
            print(f"BROKEN {reason}: {target}")
            self.print_sources(sources)
        counts = Counter()
        addresses = sorted(self.external)
        if check_external:
            # Fragments are not sent over HTTP. Probe each server target only once.
            targets = {address: address.split("#", 1)[0] for address in addresses}
            unique = sorted(set(targets.values()))
            with ThreadPoolExecutor(max_workers=12) as pool:
                results = dict(zip(unique, pool.map(external_probe, unique)))
            for address in addresses:
                status, detail = results[targets[address]]
                counts[status] += 1
                if status != "ok" or verbose:
                    print(f"{status.upper()} {address} ({detail})")
                    self.print_sources(self.external[address])
        elif verbose:
            for address in addresses:
                print(f"EXTERNAL {address}")
                self.print_sources(self.external[address])
        for address, sources in sorted(self.other.items()):
            print(f"SPECIAL {address}")
            if verbose:
                self.print_sources(sources)
        print(f"{len(self.pages)} rendered routes, {len(self.local)} internal targets, "
              f"{len(self.errors)} internal failures, {len(addresses)} external URLs, "
              f"{len(self.other)} special links.")
        if check_external:
            print(f"External HTTP: {counts['ok']} reachable, {counts['broken']} broken, "
                  f"{counts['unverified']} unverified.")
        return int(bool(self.errors or counts["broken"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--external", action="store_true", help="probe external HTTP URLs without downloading files")
    parser.add_argument("--verbose", action="store_true", help="print the full external inventory and its sources")
    args = parser.parse_args()
    handler = partial(PagesHandler, directory=SITE)
    with PagesServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        audit = Audit(f"http://127.0.0.1:{server.server_port}{PREFIX}")
        browser = pw.chromium.launch(executable_path=os.getenv("BROWSER_BIN"), args=["--enable-unsafe-swiftshader"])
        contexts = {
            language: browser.new_context(locale=language, reduced_motion="reduce")
            for language in ("fr", "en")
        }

        pages = {}
        for language, context in contexts.items():
            pages[language] = context.new_page()
            pages[language].set_default_timeout(30_000)
        audit.seed()
        while audit.todo:
            key = min(audit.todo)
            audit.todo.remove(key)
            language = route_query(key[1])["lang"]
            audit.visit(pages[language], key)
            if args.verbose and len(audit.pages) and len(audit.pages) % 50 == 0:
                print(f"Rendered {len(audit.pages)} routes ({len(audit.todo)} queued).", flush=True)
        browser.close()
        server.shutdown()
    audit.validate()
    raise SystemExit(audit.report(args.external, args.verbose))


if __name__ == "__main__":
    main()
