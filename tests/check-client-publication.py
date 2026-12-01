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


def client_section(home):
    return home.split('id="client-work"', 1)[1].split("</section>", 1)[0]


def check_nav(page, active=None):
    nav = page.split('<nav ', 1)[1].split('</nav>', 1)[0]
    links = re.findall(r'<a\b([^>]*)>(.*?)</a>', nav, flags=re.S)
    assert [(re.search(r'href="([^"]+)"', attrs)[1], label.strip()) for attrs, label in links] == [
        ("/portfolio/", "Tanner&nbsp;Kunz"),
        ("/portfolio/professional", "Professional"),
        ("/portfolio/projects", "Projects"),
        ("/portfolio/research", "Research"),
        ("/portfolio/about", "About"),
    ]
    assert [re.search(r'href="([^"]+)"', attrs)[1] for attrs, _ in links if 'aria-current="page"' in attrs] == (
        [f"/portfolio/{active}"] if active else []
    )


def check_sections(root, granted):
    dist = root / "dist"
    home = (dist / "index.html").read_text(encoding="utf-8")
    assert (dist / "professional/index.html").is_file(), "Professional page is missing"
    professional = (dist / "professional/index.html").read_text(encoding="utf-8")
    projects = (dist / "projects/index.html").read_text(encoding="utf-8")
    research = (dist / "research/index.html").read_text(encoding="utf-8")
    about = (dist / "about/index.html").read_text(encoding="utf-8")
    check_nav(home)
    for section, page in (
        ("professional", professional), ("projects", projects), ("research", research), ("about", about),
    ):
        check_nav(page, section)
        assert f'href="/portfolio/{section}"' in home.split('<main', 1)[1], f"Home has no link to {section}"
    assert home.index('id="client-work"') < home.index(">Projects</h2>")

    study = Page((dist / "design-study/index.html").read_text(encoding="utf-8"))
    jump_links = {attrs.get("href") for tag, attrs in study.tags if tag == "a" and "data-desk-jump" in attrs}
    assert jump_links == {"#desk-home", "#professional", "#projects", "#research", "#about"}
    assert {href[1:] for href in jump_links} <= study.ids, "Desk navigation is missing a target"
    switches = [attrs for tag, attrs in study.tags if tag == "input" and "data-desk-toggle" in attrs]
    assert len(switches) == 1 and switches[0].get("role") == "switch" and "checked" in switches[0]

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
    assert "fixture-draft" not in research and "Fixture draft article" not in research, "Draft post is listed"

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
""", encoding="utf-8",
    )

    build(root)
    dist = root / "dist"
    assert_omitted(dist, [pending, denied, omitted])
    detail = (dist / f"work/{granted}/index.html").read_text(encoding="utf-8")
    for field in FIELDS:
        assert marker(granted, field) in detail, f"Granted detail is missing {field}"
    assert list(dist.rglob(f"{granted}-source.*")), "Granted Markdown image is missing"
    assert (dist / asset.relative_to(root / "public")).read_bytes() == asset.read_bytes()
    check_sections(root, granted)

    home = (dist / "index.html").read_text(encoding="utf-8")
    home_clients = client_section(home)
    professional = (dist / "professional/index.html").read_text(encoding="utf-8")
    design_study = (dist / "design-study/index.html").read_text(encoding="utf-8")
    for page in (home_clients, professional, design_study):
        assert marker(granted, "title") in page, "Granted project card is missing"
        assert f'/work/{granted}"' in page, "Granted project card has no detail link"
    assert "Deere Farm ROI Copilot" not in home_clients

    write_client(root, granted, "pending")
    build(root, error=f"public/images/clients/{granted}")
    shutil.rmtree(asset.parent)
    build(root)
    assert_omitted(dist, [granted, pending, denied, omitted])
    assert not (dist / asset.relative_to(root / "public")).exists(), "Revoked client's asset is stale"
    home = (dist / "index.html").read_text(encoding="utf-8")
    professional = (dist / "professional/index.html").read_text(encoding="utf-8")
    for page in (client_section(home), client_section(professional)):
        assert 'href="mailto:tanner.kunz22@gmail.com"' in page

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
    print("Verified section navigation, listing groups, and client permission in isolated Astro builds")
