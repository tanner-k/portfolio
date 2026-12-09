"""Exercise fragment validation against a small static build."""

from pathlib import Path
import subprocess
import sys
import tempfile


SITE = "https://portfolio.example"
BASE = "/portfolio"


def check_links(dist):
    return subprocess.run(
        [
            sys.executable, str(Path(__file__).with_name("check-build.py")),
            "--dist", str(dist), "--site", SITE, "--base", BASE,
        ],
        capture_output=True,
        text=True,
        check=False,
    )


with tempfile.TemporaryDirectory(prefix="portfolio-build-links-") as temp:
    dist = Path(temp)
    project = dist / "project"
    project.mkdir()
    (project / "index.html").write_text(
        f'<link rel="canonical" href="{SITE}{BASE}/project/">'
        '<h1 id="résumé">Résumé</h1>',
        encoding="utf-8",
    )
    (dist / "manual.pdf").write_bytes(b"%PDF-1.0")
    home = dist / "index.html"
    valid_markup = (
        f'<link rel="canonical" href="{SITE}{BASE}/">'
        '<a href="project/#r%C3%A9sum%C3%A9">Résumé</a>'
        '<a href="manual.pdf#page=2">Manual</a>'
    )
    home.write_text(valid_markup, encoding="utf-8")
    result = check_links(dist)
    assert result.returncode == 0, result.stderr

    broken_link = f"{BASE}/project/#missing"
    home.write_text(valid_markup + f'<a href="{broken_link}">Missing section</a>', encoding="utf-8")
    result = check_links(dist)
    assert result.returncode != 0, "Checker accepted a missing fragment on another HTML page"
    assert f"index.html: a[href] {broken_link!r} has no matching ID" in result.stderr, result.stderr

    home.write_text(valid_markup, encoding="utf-8")
    retired = dist / "work/index.html"
    retired.parent.mkdir()
    destination = dist / "projects/index.html"
    destination.parent.mkdir()
    target = f"{BASE}/projects/"
    destination.write_text(
        f'<link rel="canonical" href="{SITE}{target}">'
        f'<a aria-current="page" href="{target.rstrip("/")}">Projects</a>',
        encoding="utf-8",
    )
    redirect_markup = (
        f'<link rel="canonical" href="{SITE}{target}">'
        '<meta name="robots" content="noindex">'
        f'<meta http-equiv="refresh" content="0;url={target}">'
        f'<a href="{target}">Projects</a>'
    )
    retired.write_text(redirect_markup, encoding="utf-8")
    result = check_links(dist)
    assert result.returncode == 0, result.stderr

    retired.write_text(redirect_markup.replace(f"0;url={target}", "0;url=/projects/"), encoding="utf-8")
    result = check_links(dist)
    assert result.returncode != 0, "Checker accepted an out-of-base redirect refresh"
    assert "work/index.html: expected redirect refresh" in result.stderr, result.stderr

    retired.write_text(redirect_markup, encoding="utf-8")
    destination.unlink()
    result = check_links(dist)
    assert result.returncode != 0, "Checker accepted a missing redirect destination"
    assert "work/index.html: redirect destination" in result.stderr, result.stderr

print("Verified cross-page fragments, PDF links, and legacy redirect destinations")
