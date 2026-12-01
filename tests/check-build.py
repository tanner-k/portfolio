"""Check Astro's generated HTML against a site's origin and base path."""

import argparse
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.ids = set()
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
        if "id" in attrs:
            self.ids.add(attrs["id"])


def check_build(dist, site, base):
    base = base.rstrip("/")
    pages = {file: Page(file.read_text(encoding="utf-8")) for file in sorted(dist.rglob("*.html"))}
    if not pages:
        raise SystemExit(f"No HTML pages found in {dist}")

    errors = []
    checked = 0
    for file, page in pages.items():
        relative = file.relative_to(dist).as_posix()
        route = "/" + relative.removesuffix("index.html")
        page_url = site + base + route
        tags = page.tags
        canonicals = [attrs.get("href") for tag, attrs in tags
                      if tag == "link" and attrs.get("rel") == "canonical"]
        if canonicals != [page_url]:
            errors.append(f"{relative}: expected canonical {page_url!r}, got {canonicals!r}")

        section = route.split("/")[1]
        if section in {"work", "client-work", "writing", "research", "about"}:
            active = [attrs.get("href") for tag, attrs in tags
                      if tag == "a" and attrs.get("aria-current") == "page"]
            expected = f"{base}/{section}"
            if active != [expected]:
                errors.append(f"{relative}: expected current link {expected!r}, got {active!r}")

        for tag, attrs in tags:
            for name in ("href", "src"):
                value = attrs.get(name)
                if value is None:
                    continue
                url = urlsplit(urljoin(page_url, value))
                if f"{url.scheme}://{url.netloc}" != site:
                    continue
                checked += 1
                if not url.path.startswith(f"{base}/"):
                    errors.append(f"{relative}: {tag}[{name}] {value!r} is outside {base}/")
                    continue
                target = dist / unquote(url.path[len(base) + 1:])
                if not target.is_file():
                    target /= "index.html"
                if not target.is_file():
                    errors.append(f"{relative}: {tag}[{name}] {value!r} has no target in {dist}")
                    continue
                if url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
                    errors.append(f"{relative}: {tag}[{name}] {value!r} has no matching ID")

    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(pages)} HTML pages and {checked} local href/src attributes at {site}{base}/")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", type=Path, default=Path("dist"))
    parser.add_argument("--site", required=True)
    parser.add_argument("--base", required=True)
    args = parser.parse_args()
    check_build(args.dist, args.site.rstrip("/"), args.base)
