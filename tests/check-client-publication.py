"""Build isolated synthetic client entries and check the deployable output."""

from base64 import b64decode
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

from build_html import Page, REDIRECTS, redirect_errors


REPO = Path(__file__).resolve().parents[1]
FIELDS = ("title", "summary", "outcome", "body")
SECTIONS = (
    ("professional", "Professional"),
    ("projects", "Projects"),
    ("research", "Research"),
    ("about", "About"),
)
OVERVIEW_ROUTES = ("index.html", "design-study/index.html")
INTRO_CARD = "desk-home"
SECTION_ROUTES = {f"{section}/index.html": section for section, _ in SECTIONS}
SITE = "https://tanner-k.github.io"
BASE = "/portfolio"
PIXEL = b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP43+AAAARBAcAM0e2RAAAAAElFTkSuQmCC")


class BoardPage(Page):
    """Read both movable overview cards and ordinary publication entries."""

    def __init__(self, html):
        self.cards = {}
        self.card = None
        self.container_depth = 0
        self.anchor_depth = 0
        self.controls = []
        self.control_text = None
        self.in_details = False
        self.in_summary = False
        super().__init__(html)

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        _, attrs = self.tags[-1]
        if tag in ("a", "button"):
            self.control_text = []
            self.controls.append((tag, attrs, self.control_text))
        if tag == "a":
            self.anchor_depth += 1
        if tag in ("header", "section", "article"):
            self.container_depth += 1
        is_board_card = "data-board-card" in attrs
        if is_board_card or "data-publication-item" in attrs:
            card_id = attrs.get("id")
            expected_tags = ("header",) if card_id == INTRO_CARD else (("section",) if is_board_card else ("section", "article"))
            assert tag in expected_tags and not self.anchor_depth, f"{card_id}: invalid item wrapper"
            assert self.card is None and card_id and card_id not in self.cards, f"Invalid card ID: {card_id!r}"
            self.card = {"tags": [], "text": [], "details": [], "summary": [], "board": is_board_card}
            self.cards[card_id] = self.card
            self.card_depth = self.container_depth
        elif self.card is not None:
            if tag == "details":
                self.in_details = True
            if tag == "summary":
                self.in_summary = True
            if tag in ("h1", "h2", "summary") or self.in_summary:
                assert not self.anchor_depth, f"A card's {tag} is wrapped in an action link"
            self.card["tags"].append((tag, attrs))
            if self.in_details:
                self.card["details"].append((tag, attrs))

    def handle_endtag(self, tag):
        if tag in ("a", "button"):
            self.control_text = None
        if tag == "a":
            self.anchor_depth -= 1
        if tag == "summary":
            self.in_summary = False
        if tag == "details":
            self.in_details = False
        if tag in ("header", "section", "article"):
            if self.card is not None and self.container_depth == self.card_depth:
                self.card = None
            self.container_depth -= 1

    def handle_data(self, data):
        if self.control_text is not None:
            self.control_text.append(data)
        if self.card is not None:
            self.card["text"].append(data)
            if self.in_summary:
                self.card["summary"].append(data)


def card_links(card, *, expanded=False):
    # Board disclosures keep their actions inside <details>; publication items
    # expose the same actions directly in the ordinary reading flow.
    source = "details" if expanded and card["board"] else "tags"
    return {attrs.get("href") for tag, attrs in card[source] if tag == "a"}


def card_with_link(board, path):
    matches = [card for card in board.cards.values() if BASE + path in card_links(card, expanded=True)]
    assert len(matches) == 1, f"Expected one card with an action link to {path}, got {len(matches)}"
    return matches[0]


def marker(name, field):
    return f"FIXTURE-{name}-{field}"


def write_client(root, name, permission=None):
    permission_line = f"  permission: {permission}\n" if permission else ""
    source = root / "src/content/projects"
    (source / f"{name}-source.png").write_bytes(PIXEL)
    (source / f"{name}.md").write_text(f"""---
title: "{marker(name, "title")}"
tagline: "Synthetic project"
summary: "{marker(name, "summary")}"
year: "2026"
role: "Engineering"
status: "Complete"
kind: client
client:
  sector: "Synthetic sector"
  outcome: "{marker(name, "outcome")}"
{permission_line}stack: ["Python"]
---

{marker(name, "body")}

![Synthetic image](./{name}-source.png)
""", encoding="utf-8")


def build(root, *, error=None):
    result = subprocess.run(
        ["node", str(REPO / "node_modules/.bin/astro"), "build"],
        cwd=root,
        env={**os.environ, "ASTRO_TELEMETRY_DISABLED": "1"},
        check=False,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
    if error is None:
        assert result.returncode == 0, result.stdout
    else:
        assert result.returncode != 0 and error in result.stdout, result.stdout


def assert_omitted(dist, names):
    private_markers = []
    for name in names:
        assert not (dist / "work" / name).exists(), f"Unexpected public route for {name}"
        assert not list(dist.rglob(f"{name}-source.*")), f"Unexpected public Markdown image for {name}"
        private_markers.extend((f"/work/{name}".encode(), f"/images/clients/{name}".encode()))
        private_markers.extend(marker(name, field).encode() for field in FIELDS)
    for file in dist.rglob("*"):
        if file.is_file():
            data = file.read_bytes()
            for private_marker in private_markers:
                assert private_marker not in data, f"{private_marker!r} leaked in {file.relative_to(dist)}"


def write_asset(root, name):
    path = root / f"public/images/clients/{name}/sample.txt"
    path.parent.mkdir(parents=True)
    path.write_text("synthetic asset", encoding="utf-8")
    return path


def check_nav(page, active=None):
    is_desk = any(tag == "aside" and "data-paper-sidebar" in attrs for tag, attrs in Page(page).tags)
    container_tag = "aside" if is_desk else "header"
    container = page.split(f"<{container_tag} ", 1)[1].split(f"</{container_tag}>", 1)[0]
    container_tags = Page(container.split(">", 1)[1]).tags
    assert any(tag == "a" and attrs.get("aria-label") == "Tanner Kunz — portfolio home" and attrs.get("href") == BASE + "/"
               for tag, attrs in container_tags), "Navigation has no link to the homepage"
    if is_desk:
        assert "Fieldnotes" not in container, "Fieldnotes branding remains in the sidebar"
        assert not any("data-sidebar-show" in attrs for _, attrs in container_tags), "Reopen control is inside the hidden panel"
    nav = container.split("<nav ", 1)[1].split("</nav>", 1)[0]
    assert 'aria-label="Portfolio sections"' in nav.split(">", 1)[0], "Section navigation has no accessible label"
    links = re.findall(r"<a\b([^>]*)>(.*?)</a>", nav, flags=re.S)
    links = [(re.search(r'href="([^"]+)"', attrs)[1], label.split("<span", 1)[0].strip(), attrs)
             for attrs, label in links]
    assert [(href, label) for href, label, _ in links] == [(f"{BASE}/{section}", label) for section, label in SECTIONS]
    current = [href for href, _, attrs in links if 'aria-current="page"' in attrs]
    expected = [f"{BASE}/{active}"] if active else []
    assert current == expected, f"Expected current navigation links {expected!r}, got {current!r}"


def check_paper_shell(dist):
    board_ids = set()
    for file in dist.rglob("*.html"):
        relative = file.relative_to(dist).as_posix()
        if relative in REDIRECTS:
            continue
        html = file.read_text(encoding="utf-8")
        page = BoardPage(html)
        body = [attrs for tag, attrs in page.tags if tag == "body"]
        sidebars = [attrs for tag, attrs in page.tags if tag == "aside" and "data-paper-sidebar" in attrs]
        mains = [attrs for tag, attrs in page.tags if tag == "main"]
        controls = [attrs for tag, attrs in page.tags if tag == "fieldset" and "data-paper-cursor" in attrs]
        canvases = [attrs for tag, attrs in page.tags if tag == "canvas" and "data-paper-cursor-canvas" in attrs]
        assert len(body) == len(mains) == 1, f"{relative}: expected one body and main"
        assert sum(tag == "h1" for tag, _ in page.tags) == 1, f"{relative}: expected one page title"
        canonical = SITE + BASE + "/" + relative.removesuffix("index.html")
        assert page.canonicals == [canonical], f"{relative}: expected canonical {canonical}"
        robots = [attrs.get("content") for tag, attrs in page.tags if tag == "meta" and attrs.get("name") == "robots"]
        assert robots == (["noindex"] if relative == "design-study/index.html" else []), relative
        assert "study-sketch" not in html and "Set the test first." not in html, f"{relative}: graph sketch remains"

        worlds = [attrs for _, attrs in page.tags if "data-desk-world" in attrs]
        switches = [attrs for tag, attrs in page.tags if tag == "input" and "data-desk-toggle" in attrs]
        if relative in OVERVIEW_ROUTES:
            assert {"design-study", "study-grid"} <= set(body[0].get("class", "").split()), relative
            assert len(sidebars) == 1, f"{relative}: expected one paper sidebar"
            assert sidebars[0].get("id") == "portfolio-sidebar" and "hidden" not in sidebars[0], f"{relative}: sidebar unavailable without JavaScript"
            for action, label in (("hide", "Hide sidebar"), ("show", "Show sidebar")):
                buttons = [attrs for tag, attrs in page.tags if tag == "button" and f"data-sidebar-{action}" in attrs]
                assert len(buttons) == 1, f"{relative}: missing or duplicate sidebar {action} control"
                assert buttons[0].get("aria-label") == label and buttons[0].get("aria-controls") == "portfolio-sidebar", relative
                assert buttons[0].get("aria-expanded") in ("true", "false"), relative
                assert "hidden" in buttons[0], f"{relative}: nonfunctional sidebar control exposed without JavaScript"
            assert len(controls) == len(canvases) == 1, f"{relative}: expected one cursor component"
            assert canvases[0].get("aria-hidden") == "true", f"{relative}: decorative canvas is exposed"
            settings = [attrs for tag, attrs in page.tags if tag == "details" and "data-sidebar-settings" in attrs]
            assert len(settings) == 1 and "open" not in settings[0], f"{relative}: expected one closed Settings menu"
            start = html.index("data-sidebar-settings")
            menu = html[start:html.index("</details>", start)]
            assert "data-desk-toggle" in menu and "data-paper-cursor" in menu, f"{relative}: desk or cursor controls sit outside Settings"
            assert mains[0].get("id") == "desk-content" and len(worlds) == 1, relative
            assert "data-paper-reader" not in mains[0], relative
            board_id = mains[0].get("data-board-id")
            assert board_id and board_id not in board_ids, f"{relative}: missing or repeated board ID"
            board_ids.add(board_id)
            assert len(switches) == 1 and switches[0].get("role") == "switch" and "checked" in switches[0], relative
            for zoom_action in ("out", "in", "reset", "fit"):
                assert any(tag == "button" and f"data-desk-zoom-{zoom_action}" in attrs
                           for tag, attrs in page.tags), f"{relative}: missing zoom {zoom_action} control"
            assert any(tag == "button" and "data-board-reset" in attrs for tag, attrs in page.tags), relative
            for card_id, card in page.cards.items():
                assert card["board"], f"{relative}#{card_id}: overview item is not movable"
                heading = "h1" if card_id == INTRO_CARD else "h2"
                headings = [tag for tag, _ in card["tags"] if tag in ("h1", "h2")]
                assert headings == [heading], f"{relative}#{card_id}: invalid card heading"
                move_controls = [attrs for tag, attrs in card["tags"] if tag == "button" and "data-board-move" in attrs]
                assert len(move_controls) == 1, f"{relative}#{card_id}: expected one move button"
                assert "disabled" not in move_controls[0] and move_controls[0].get("tabindex") != "-1", card_id
                instructions = set(move_controls[0].get("aria-describedby", "").split())
                assert instructions and instructions <= page.ids, f"{relative}#{card_id}: missing move instructions"
                assert not card["details"], f"{relative}#{card_id}: overview card has an inline disclosure"
            check_nav(html)
        else:
            assert "publication" in body[0].get("class", "").split(), f"{relative}: publication styling is missing"
            theme = body[0].get("data-publication")
            assert theme in dict(SECTIONS), f"{relative}: missing publication theme"
            if relative in SECTION_ROUTES:
                assert theme == SECTION_ROUTES[relative], f"{relative}: wrong publication theme"
                assert page.cards, f"{relative}: no publication items"
            assert not sidebars and not controls and not canvases, f"{relative}: desk chrome remains on publication"
            assert mains[0].get("id") == "main" and "data-paper-reader" in mains[0], relative
            assert not worlds and not switches, f"{relative}: reading page has a board"
            assert not any("data-board-move" in attrs or "data-board-card" in attrs for _, attrs in page.tags), relative
            for card_id, card in page.cards.items():
                assert not card["board"] and not card["details"], f"{relative}#{card_id}: publication item uses board disclosure"
                assert any(tag == "h2" for tag, _ in card["tags"]), f"{relative}#{card_id}: publication item has no heading"
                assert any(tag == "p" for tag, _ in card["tags"]) and card_links(card), f"{relative}#{card_id}: empty publication item"
            check_nav(html, theme)

    for file in (*dist.rglob("*.css"), *dist.rglob("*.html")):
        css = file.read_text(encoding="utf-8")
        for tape in ("--paper-tape", ".study-sheet::before", ".reader-sheet::before"):
            assert tape not in css, f"{file.relative_to(dist)}: decorative tape remains"


def check_overviews(dist):
    expected_cards = {INTRO_CARD} | {section for section, _ in SECTIONS}
    contact_links = {
        "mailto:tanner.kunz22@gmail.com",
        "https://github.com/tanner-k",
        "https://www.linkedin.com/in/tanner-kunz",
    }
    for relative in OVERVIEW_ROUTES:
        html = (dist / relative).read_text(encoding="utf-8")
        board = BoardPage(html)
        is_home = relative == "index.html"
        assert set(board.cards) == expected_cards, (
            f"{relative}: expected a movable introduction and four section cards"
        )
        assert next(iter(board.cards)) == INTRO_CARD, f"{relative}: introduction must come first"
        intro = board.cards[INTRO_CARD]
        intro_heading = "main" if is_home else "intro-title"
        assert {"client-work", "client-work-heading"} <= board.ids, relative
        assert any(tag == "h1" and attrs.get("id") == intro_heading for tag, attrs in intro["tags"]), relative
        assert any(tag == "p" for tag, _ in intro["tags"]), f"{relative}: missing introduction summary"
        assert contact_links <= card_links(intro), f"{relative}: introduction contact links are missing"
        for section, label in SECTIONS:
            card = board.cards[section]
            heading = f"{section}-{'heading' if is_home else 'title'}"
            assert any(tag == "h2" and attrs.get("id") == heading for tag, attrs in card["tags"]), heading
            assert card_links(card) == {f"{BASE}/{section}"}, f"{relative}#{section}: expected one section action"
            assert label in card["text"] and "See more" in "".join(card["text"]), heading
            assert any(tag == "p" for tag, _ in card["tags"]), f"{relative}#{section}: missing section summary"

        main = html.split("<main", 1)[1].split("</main>", 1)[0]
        for path in ("work/", "writing/", "professional/strider", "about/details"):
            assert f'href="{BASE}/{path}' not in main, f"{relative}: overview links directly to {path}"
        for fact in ("Stories Restored", "Public case study · reproducible", "71%", "97.5%"):
            assert fact not in main, f"{relative}: overview includes item content {fact!r}"


def check_professional_desk(page):
    # Local links must still identify real files in the generated HTML before JS runs.
    links = {}
    buttons = []
    for tag, attrs, text in page.controls:
        label = " ".join((attrs.get("aria-label") or " ".join(text)).split())
        if tag == "button":
            buttons.append((attrs, label))
        elif label and "hidden" not in attrs and attrs.get("aria-hidden") != "true" and attrs.get("tabindex") != "-1":
            links.setdefault(attrs.get("href"), []).append(label)

    for name in ("records", "expertise", "fairness", "experience", "education"):
        target = f"file-{name}"
        assert target in page.ids, f"Professional is missing the file #{target}"
        labels = links.get(f"#{target}", [])
        assert labels, f"Professional needs a labelled, keyboard-accessible link to #{target}"
        if name in ("experience", "education"):
            assert any(name in label.lower() for label in labels), f"Missing {name.title()} drawer label"

    assert any(attrs.get("role") == "switch" and attrs.get("aria-label") == "Desk lamp"
               and attrs.get("aria-checked") == "true" for attrs, _ in buttons), "Desk lamp must start on"
    assert any("reading view" in label.lower() for _, label in buttons), "Missing Reading view button"
    assert any(tag == "figure" and "data-merge" in attrs for tag, attrs in page.tags), "Missing record merge figure"
    content = " ".join(text for card in page.cards.values() for text in card["text"])
    content = " ".join(content.split())
    for organization in ("CREWASIS", "Springboard", "Brigham Young University"):
        assert organization in content, f"Professional files are missing {organization}"


def check_sections(dist, granted):
    listings = {section: (dist / section / "index.html").read_text(encoding="utf-8") for section, _ in SECTIONS}
    boards = {section: BoardPage(html) for section, html in listings.items()}
    for section, title in SECTIONS:
        main = listings[section].split("<main", 1)[1].split("</main>", 1)[0]
        assert re.search(fr"<h1\b[^>]*>\s*{title}\s*</h1>", main), f"{section} publication title is missing"
        assert f'href="{BASE}/"' in main, f"{section} publication has no link to the overview"

    fragments = {
        "professional": {"professional-title", "strider-heading", "client-work", "client-work-heading"},
        "projects": {"projects-title"},
        "research": {"research-title", "layoffs-study", "studies-heading", "writing-heading"},
        "about": {"about-title", "work-heading", "role-heading"},
    }
    for section, ids in fragments.items():
        missing = (ids | {"main"}) - boards[section].ids
        assert not missing, f"{section}: missing existing fragments {missing}"

    check_professional_desk(boards["professional"])

    product_card = card_with_link(boards["projects"], "/work/stories-restored")
    product = "".join(product_card["text"])
    for fact in ("Product", "2026", "Next.js 15", "TypeScript", "Supabase", "Google Gemini", "OpenAI", "Live in production"):
        assert fact in product, f"Stories Restored card is missing {fact!r}"
    assert "Lemon Squeezy" not in product, "Stories Restored card should show the first five technologies"
    assert "https://storiesrestored.com" in card_links(product_card, expanded=True), "Stories Restored website link is missing"
    study = "".join(card_with_link(boards["research"], "/work/deere-farm-roi-copilot")["text"])
    assert "Public case study · reproducible" in study, "Deere card is missing its status"
    assert "Independent case study" in study

    for route, section in (
        ("professional/strider", "professional"),
        (f"work/{granted}", "professional"),
        ("work/stories-restored", "projects"),
        ("work/all-around-foods", "projects"),
        ("work/fixture-product", "projects"),
        ("work/deere-farm-roi-copilot", "research"),
        ("work/fixture-research", "research"),
        ("writing/new-ai-businesses", "research"),
        ("writing/fixture-published", "research"),
        ("about/details#background", "about"),
        ("about/details#work-heading", "about"),
        ("about/details#role-heading", "about"),
    ):
        card_with_link(boards[section], f"/{route}")
        link = f'href="{BASE}/{route}"'
        assert [name for name, page in listings.items() if link in page] == [section], route
        detail_route, _, fragment = route.partition("#")
        detail = (dist / detail_route / "index.html").read_text(encoding="utf-8")
        check_nav(detail, section)
        assert f'href="{BASE}/{section}"' in detail.split("<main", 1)[1], f"No back link on {route}"
        assert not fragment or fragment in Page(detail).ids, f"Missing detail fragment on {route}"

    strider = (dist / "professional/strider/index.html").read_text(encoding="utf-8")
    for fact in ("hundreds of millions", "71%", "83%", "86%", "90%", "97.5%", "bias tests"):
        assert fact in strider, f"Strider write-up is missing {fact!r}"
    paper = card_with_link(boards["research"], "/writing/new-ai-businesses")
    paper_title = "Layoffs, AI and New Businesses: Early Evidence from US States"
    assert sum(card["text"].count(paper_title) for card in boards["research"].cards.values()) == 1
    assert f"{BASE}/papers/new-ai-businesses/new-ai-businesses.pdf" in card_links(paper, expanded=True)
    assert "https://github.com/tanner-k/new-ai-businesses-research" in card_links(paper, expanded=True)
    assert not (dist / "writing/fixture-draft").exists(), "Draft post has a public detail route"
    for file in dist.rglob("*"):
        if file.is_file():
            data = file.read_bytes()
            assert b"fixture-draft" not in data and b"Fixture draft article" not in data, f"{file}: draft post leaked"
    assert not list(dist.rglob("fixture-draft-source.*")), "Draft post has a public Markdown image"

    for relative in REDIRECTS:
        page = Page((dist / relative).read_text(encoding="utf-8"))
        errors = redirect_errors(dist, relative, page, SITE, BASE)
        assert not errors, "\n".join(errors)


def copy_fixture(root):
    for directory in ("src", "public"):
        shutil.copytree(REPO / directory, root / directory)
    for filename in ("astro.config.mjs", "package.json", "tsconfig.json"):
        shutil.copy2(REPO / filename, root)
    # Share packages, with a separate dependency directory for Astro and Vite caches.
    (root / "node_modules").mkdir()
    for package in (REPO / "node_modules").iterdir():
        if not package.name.startswith("."):
            (root / "node_modules" / package.name).symlink_to(package)


def check_publication(root):
    copy_fixture(root)
    (root / "src/content/projects/fixture-product.md").write_text(
        '---\ntitle: "Fixture product"\ntagline: "An additional product"\n'
        'summary: "A published product without showcase-specific assets"\n'
        'year: "2026"\nrole: "Engineering"\nstatus: "Complete"\nkind: product\n'
        'stack: ["TypeScript"]\n---\nA published product.\n', encoding="utf-8",
    )
    granted = "fixture-alpha"
    pending = "fixture-beta"
    denied = "fixture-gamma"
    omitted = "fixture-delta"
    for name, state in ((granted, "granted"), (pending, "pending"), (denied, "denied"), (omitted, None)):
        write_client(root, name, state)
    asset = write_asset(root, granted)
    (root / "src/content/projects/fixture-research.md").write_text(
        """---
title: "Fixture research"
tagline: "Synthetic research project"
summary: "A test of research project publication"
year: "2026"
role: "Research"
status: "Complete"
kind: research
stack: ["Python"]
---
Synthetic research project.
""", encoding="utf-8",
    )
    (root / "src/content/posts/fixture-published.md").write_text(
        '---\ntitle: "Fixture article"\ndescription: "Synthetic article"\ndate: 2026-01-01\n---\n',
        encoding="utf-8",
    )
    (root / "src/content/posts/fixture-draft.md").write_text(
        """---
title: "Fixture draft article"
description: "Synthetic draft"
date: 2026-01-02
draft: true
---

![Synthetic draft image](./fixture-draft-source.png)
""", encoding="utf-8",
    )
    (root / "src/content/posts/fixture-draft-source.png").write_bytes(PIXEL)

    build(root)
    dist = root / "dist"
    assert_omitted(dist, [pending, denied, omitted])
    detail = (dist / f"work/{granted}/index.html").read_text(encoding="utf-8")
    for field in FIELDS:
        assert marker(granted, field) in detail, f"Granted detail is missing {field}"
    assert list(dist.rglob(f"{granted}-source.*")), "Granted Markdown image is missing"
    assert (dist / asset.relative_to(root / "public")).read_bytes() == asset.read_bytes()
    check_paper_shell(dist)
    check_overviews(dist)
    check_sections(dist, granted)

    professional = dist / "professional/index.html"
    professional_html = professional.read_text(encoding="utf-8")
    client = card_with_link(BoardPage(professional_html), f"/work/{granted}")
    client_text = "".join(client["text"])
    assert marker(granted, "title") in client_text, "Professional is missing the granted project card"
    assert marker(granted, "outcome") in client_text, "Professional is missing the granted project outcome"
    assert "Deere Farm ROI Copilot" not in professional_html, "Research case study is listed as client work"
    approved_pages = {professional, dist / f"work/{granted}/index.html"}
    for file in set(dist.rglob("*.html")) - approved_pages:
        html = file.read_text(encoding="utf-8")
        assert f"/work/{granted}" not in html, f"{file}: granted client listed outside Professional"
        for field in FIELDS:
            assert marker(granted, field) not in html, f"{file}: granted client content outside Professional"

    write_client(root, granted, "pending")
    build(root, error=f"public/images/clients/{granted}")
    shutil.rmtree(asset.parent)
    build(root)
    assert_omitted(dist, [granted, pending, denied, omitted])
    assert not (dist / asset.relative_to(root / "public")).exists(), "Revoked client's asset is stale"
    client_intro = BoardPage(professional.read_text(encoding="utf-8")).cards["client-work"]
    assert "I help teams turn data and AI ideas into useful systems" in "".join(client_intro["text"])
    assert "mailto:tanner.kunz22@gmail.com" in card_links(client_intro, expanded=True), "Client contact link is missing"

    unknown_asset = write_asset(root, "fixture-unknown")
    build(root, error="public/images/clients/fixture-unknown")
    assert not (dist / unknown_asset.relative_to(root / "public")).exists(), "Unknown client's asset was copied"


def check_empty_project_store(root):
    projects = root / "src/content/projects"
    shutil.rmtree(projects)
    projects.mkdir()
    client_assets = root / "public/images/clients"
    if client_assets.exists():
        shutil.rmtree(client_assets)

    granted = "fixture-removed"
    write_client(root, granted, "granted")
    asset = write_asset(root, granted)
    build(root)
    dist = root / "dist"
    assert (dist / f"work/{granted}/index.html").is_file()

    for project_file in projects.rglob("*.md"):
        project_file.unlink()
    build(root, error=f"public/images/clients/{granted}")
    shutil.rmtree(asset.parent)
    build(root)
    assert_omitted(dist, [granted])
    assert not (dist / asset.relative_to(root / "public")).exists(), "Deleted client's asset is stale"
    projects_html = (dist / "projects/index.html").read_text(encoding="utf-8")
    for removed in ("Stories Restored", "All Around Foods", "Fixture product"):
        assert removed not in projects_html, f"Removed product remains in showcase: {removed}"
    for preview in ("Onigiri", "Floor Coach"):
        assert preview not in projects_html, f"Placeholder preview is public before it has real screens (PORT-67): {preview}"
    for slug in ("onigiri", "floor-coach"):
        assert not (dist / "work" / slug).exists(), f"Draft preview has a fabricated detail route: {slug}"


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="portfolio-client-publication-") as temp:
        check_publication(Path(temp))
    with tempfile.TemporaryDirectory(prefix="portfolio-client-publication-") as temp:
        root = Path(temp)
        copy_fixture(root)
        # Exercise the scenario with an approved client already in the copied source.
        write_client(root, "fixture-existing-client", "granted")
        write_asset(root, "fixture-existing-client")
        check_empty_project_store(root)
    print("Verified movable overview, scrolling publications, and client permission in isolated Astro builds")
