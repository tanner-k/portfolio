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
DESK_ROUTES = ("index.html", "design-study/index.html")
PIXEL = b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP43+AAAARBAcAM0e2RAAAAAElFTkSuQmCC")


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
    for name in names:
        assert not (dist / "work" / name).exists(), f"Unexpected public route for {name}"
        assert not list(dist.rglob(f"{name}-source.*")), f"Unexpected public Markdown image for {name}"
    private_markers = [marker(name, field).encode() for name in names for field in FIELDS]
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


def client_section(page):
    assert 'id="client-work"' in page, "Client work section is missing"
    return page.split('id="client-work"', 1)[1].split("</section>", 1)[0]


def check_nav(page, active=None, *, desk=False):
    sidebar = page.split("<aside ", 1)[1].split("</aside>", 1)[0]
    if not desk:
        assert 'href="/portfolio/"' in sidebar, "Reading sidebar has no link to the homepage"
    nav = sidebar.split("<nav ", 1)[1].split("</nav>", 1)[0]
    links = re.findall(r"<a\b([^>]*)>(.*?)</a>", nav, flags=re.S)
    prefix = "#" if desk else "/portfolio/"
    links = [(re.search(r'href="([^"]+)"', attrs)[1], label.split("<span", 1)[0].strip(), attrs)
             for attrs, label in links]
    assert [(href, label) for href, label, _ in links] == [(prefix + section, label) for section, label in SECTIONS]
    current = [href for href, _, attrs in links if 'aria-current="page"' in attrs]
    expected = [f"/portfolio/{active}"] if active else []
    assert current == expected, f"Expected current sidebar links {expected!r}, got {current!r}"


def check_paper_shell(dist):
    for file in dist.rglob("*.html"):
        relative = file.relative_to(dist).as_posix()
        if relative in REDIRECTS:
            continue
        html = file.read_text(encoding="utf-8")
        page = Page(html)
        body = [attrs for tag, attrs in page.tags if tag == "body"]
        sidebars = [attrs for tag, attrs in page.tags if tag == "aside" and "data-paper-sidebar" in attrs]
        mains = [attrs for tag, attrs in page.tags if tag == "main"]
        controls = [attrs for tag, attrs in page.tags if tag == "fieldset" and "data-paper-cursor" in attrs]
        canvases = [attrs for tag, attrs in page.tags if tag == "canvas" and "data-paper-cursor-canvas" in attrs]
        assert len(body) == 1 and "design-study" in body[0].get("class", "").split(), f"{relative}: missing paper body"
        assert len(sidebars) == len(mains) == 1, f"{relative}: expected one paper sidebar and main"
        assert len(controls) == len(canvases) == 1, f"{relative}: expected one cursor component"
        assert canvases[0].get("aria-hidden") == "true", f"{relative}: decorative canvas is exposed"

        worlds = [attrs for _, attrs in page.tags if "data-desk-world" in attrs]
        switches = [attrs for tag, attrs in page.tags if tag == "input" and "data-desk-toggle" in attrs]
        if relative in DESK_ROUTES:
            assert mains[0].get("id") == "desk-content" and len(worlds) == 1, relative
            assert len(switches) == 1 and switches[0].get("role") == "switch" and "checked" in switches[0], relative
            jumps = {attrs.get("href") for tag, attrs in page.tags if tag == "a" and "data-desk-jump" in attrs}
            assert jumps == {"#desk-home", "#professional", "#projects", "#research", "#about"}, relative
            assert {href[1:] for href in jumps} <= page.ids, f"{relative}: desk navigation is missing a target"
            heading_suffix = "heading" if relative == "index.html" else "title"
            for section, _ in SECTIONS:
                heading = f"{section}-{heading_suffix}"
                assert any(tag == "h2" and attrs.get("id") == heading for tag, attrs in page.tags), heading
            if relative == "index.html":
                assert "main" in page.ids, "Home is missing its original #main fragment"
            check_nav(html, desk=True)
        else:
            assert mains[0].get("id") == "main" and "data-paper-reader" in mains[0], relative
            assert not worlds and not switches, f"{relative}: reading page has desk controls"
            if relative == "professional/index.html":
                assert "strider-heading" in page.ids, "Professional is missing its Strider heading fragment"


def check_sections(root, granted):
    dist = root / "dist"
    home = (dist / "index.html").read_text(encoding="utf-8")
    home_main = home.split("<main", 1)[1].split("</main>", 1)[0]
    assert (dist / "professional/index.html").is_file(), "Professional page is missing"
    professional = (dist / "professional/index.html").read_text(encoding="utf-8")
    projects = (dist / "projects/index.html").read_text(encoding="utf-8")
    research = (dist / "research/index.html").read_text(encoding="utf-8")
    about = (dist / "about/index.html").read_text(encoding="utf-8")
    for section, page in (
        ("professional", professional), ("projects", projects), ("research", research), ("about", about),
    ):
        check_nav(page, section)
        assert f'href="/portfolio/{section}"' in home_main, f"Home has no link to {section}"
    assert home.index('id="client-work"') < home.index('id="projects"')

    product_href = 'href="/portfolio/work/stories-restored"'
    product = home_main.split(product_href, 1)[1].split("</a>", 1)[0]
    for fact in ("Product", "2026", "Next.js 15", "TypeScript", "Supabase", "Google Gemini", "OpenAI", "Live in production"):
        assert fact in product, f"Stories Restored desk entry is missing {fact!r}"
    assert "Lemon Squeezy" not in product, "Stories Restored desk entry should show the first five technologies"
    study_href = 'href="/portfolio/work/deere-farm-roi-copilot"'
    study = home_main.split(study_href, 1)[1].split("</article>", 1)[0]
    assert "Public case study · reproducible" in study, "Deere desk entry is missing its status"

    listings = {"professional": professional, "projects": projects, "research": research}
    for route, section in (
        (f"work/{granted}", "professional"),
        ("work/stories-restored", "projects"),
        ("work/all-around-foods", "projects"),
        ("work/deere-farm-roi-copilot", "research"),
        ("work/fixture-research", "research"),
        ("writing/new-ai-businesses", "research"),
        ("writing/fixture-published", "research"),
    ):
        link = f'href="/portfolio/{route}"'
        assert [name for name, page in listings.items() if link in page] == [section], route
        detail = (dist / route / "index.html").read_text(encoding="utf-8")
        check_nav(detail, section)
        assert f'href="/portfolio/{section}"' in detail.split('<main', 1)[1], f"No back link on {route}"
    assert research.count("Layoffs, AI and New Businesses: Early Evidence from US States") == 1
    assert "Independent case study" in research
    assert not (dist / "writing/fixture-draft").exists(), "Draft post has a public detail route"
    assert not list(dist.rglob("fixture-draft-source.*")), "Draft post has a public Markdown image"
    for file in dist.rglob("*.html"):
        page = file.read_text(encoding="utf-8")
        assert "fixture-draft" not in page and "Fixture draft article" not in page, f"{file}: draft post is listed"

    for relative in REDIRECTS:
        page = Page((dist / relative).read_text(encoding="utf-8"))
        errors = redirect_errors(dist, relative, page, "https://tanner-k.github.io", "/portfolio")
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
    check_sections(root, granted)

    client_pages = (*DESK_ROUTES, "professional/index.html")
    for route in client_pages:
        clients = client_section((dist / route).read_text(encoding="utf-8"))
        assert marker(granted, "title") in clients, f"{route}: granted project card is missing"
        assert marker(granted, "outcome") in clients, f"{route}: granted project outcome is missing"
        assert f'href="/portfolio/work/{granted}"' in clients, f"{route}: granted project card has no detail link"
        assert "Deere Farm ROI Copilot" not in clients, f"{route}: research case study is listed as client work"

    write_client(root, granted, "pending")
    build(root, error=f"public/images/clients/{granted}")
    shutil.rmtree(asset.parent)
    build(root)
    assert_omitted(dist, [granted, pending, denied, omitted])
    assert not (dist / asset.relative_to(root / "public")).exists(), "Revoked client's asset is stale"
    for route in client_pages:
        clients = client_section((dist / route).read_text(encoding="utf-8"))
        assert "I help teams turn data and AI ideas into useful systems" in clients, f"{route}: client intro is missing"
        assert 'href="mailto:tanner.kunz22@gmail.com"' in clients, f"{route}: client contact link is missing"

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
    print("Verified paper layouts, section navigation, listing groups, and client permission in isolated Astro builds")
