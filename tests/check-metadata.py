"""Verify sharing metadata and sitemap against the actual rendered pages."""

import argparse
from pathlib import Path
import struct
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

from build_html import Page, REDIRECTS, redirect_errors


DESIGN_STUDY = 'design-study/index.html'


def check_metadata(dist, site, base):
    origin = site.rstrip('/')
    base = base.rstrip('/')
    prefix = origin + base
    expected_image = prefix + '/social-card.png'
    canonical_urls = set()
    redirects = set()
    for file in dist.rglob('*.html'):
        html = file.read_text(encoding='utf-8')
        page = Page(html)
        relative = file.relative_to(dist).as_posix()
        assert '<!-- TODO' not in html, f'{file}: a TODO comment ships in the page source'
        if relative in REDIRECTS:
            errors = redirect_errors(dist, relative, page, origin, base)
            assert not errors, '\n'.join(errors)
            redirects.add(relative)
            continue

        assert len(page.canonicals) == 1 and page.canonicals[0], f'{file}: expected one canonical URL'
        canonical = page.canonicals[0]
        robots = [attrs.get('content', '') for tag, attrs in page.tags
                  if tag == 'meta' and attrs.get('name', '').lower() == 'robots']
        if relative == DESIGN_STUDY:
            assert robots == ['noindex'], f'{file}: expected design study to be marked noindex'
            assert canonical == prefix + '/design-study/', f'{file}: unexpected canonical {canonical}'
        else:
            if relative == 'index.html':
                directives = {value.strip().lower() for content in robots for value in content.split(',')}
                assert not directives & {'noindex', 'none'}, f'{file}: homepage must be indexable'
                assert canonical == prefix + '/', f'{file}: unexpected homepage canonical {canonical}'
            canonical_urls.add(canonical)
        meta = {attrs.get('property', attrs.get('name')): attrs.get('content')
                for tag, attrs in page.tags if tag == 'meta'}
        assert meta.get('og:url') == canonical, f'{file}: Open Graph URL differs from canonical'
        assert meta.get('og:image') == expected_image, f'{file}: missing or incorrect share image'
        assert meta.get('twitter:card') == 'summary_large_image', f'{file}: missing large social card'
        assert meta.get('twitter:image') == expected_image, f'{file}: missing Twitter image'
        for key in ('og:title', 'og:description', 'og:image:alt'):
            assert meta.get(key), f'{file}: missing {key}'
        icons = [attrs.get('href') for tag, attrs in page.tags if tag == 'link' and attrs.get('rel') == 'icon']
        assert icons == [base + '/favicon.ico'], f'{file}: expected one favicon link under the base path, got {icons}'
    assert canonical_urls, 'No rendered pages to check'
    assert (dist / 'index.html').is_file(), 'Homepage is missing'
    assert (dist / DESIGN_STUDY).is_file(), 'Design study is missing'
    assert redirects == REDIRECTS.keys(), f'Missing redirects: {REDIRECTS.keys() - redirects}'
    png = (dist / 'social-card.png').read_bytes()
    assert png[:8] == b'\x89PNG\r\n\x1a\n', 'Share image is not a PNG'
    assert struct.unpack('>II', png[16:24]) == (1200, 630), 'Share image has unexpected dimensions'

    namespace = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
    index = ET.parse(dist / 'sitemap-index.xml')
    sitemap_urls = set()
    for loc in index.findall('.//sm:loc', namespace):
        assert loc.text.startswith(prefix + '/'), f'Sitemap outside configured site: {loc.text}'
        path = dist / urlsplit(loc.text).path.removeprefix(base + '/')
        sitemap = ET.parse(path)
        sitemap_urls.update(node.text for node in sitemap.findall('.//sm:loc', namespace))
    assert sitemap_urls == canonical_urls, f'Sitemap differs from rendered pages: {sitemap_urls ^ canonical_urls}'
    robots = (dist / 'robots.txt').read_text()
    assert f'Sitemap: {prefix}/sitemap-index.xml' in robots, 'robots.txt points to the wrong sitemap'
    print(f'Checked sharing metadata, PNG, sitemap and {len(redirects)} redirects for '
          f'{len(canonical_urls)} indexable pages and the design study at {prefix}/')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path('dist'))
    parser.add_argument('--site', required=True)
    parser.add_argument('--base', required=True)
    args = parser.parse_args()
    check_metadata(args.dist, args.site, args.base)
