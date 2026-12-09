"""Shared parsing and expectations for the generated HTML validators."""

from html.parser import HTMLParser


REDIRECTS = {
    "work/index.html": "projects",
    "client-work/index.html": "professional",
    "writing/index.html": "research",
}


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.tags = []
        self.ids = set()
        self.canonicals = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))


def redirect_errors(dist, relative, page, site, base):
    section = REDIRECTS[relative]
    target = f"{base}/{section}/"
    refresh = [attrs.get("content") for tag, attrs in page.tags
               if tag == "meta" and attrs.get("http-equiv") == "refresh"]
    fallback = [attrs.get("href") for tag, attrs in page.tags if tag == "a"]
    robots = [attrs.get("content") for tag, attrs in page.tags
              if tag == "meta" and attrs.get("name") == "robots"]
    checks = (
        (page.canonicals == [site + target], f"expected redirect canonical {site + target!r}, got {page.canonicals!r}"),
        (refresh == [f"0;url={target}"], f"expected redirect refresh to {target!r}, got {refresh!r}"),
        (fallback == [target], f"expected redirect fallback link {target!r}, got {fallback!r}"),
        (robots == ["noindex"], "expected redirect to be marked noindex"),
        ((dist / section / "index.html").is_file(), f"redirect destination {target!r} has no generated page"),
    )
    return [f"{relative}: {message}" for passed, message in checks if not passed]
