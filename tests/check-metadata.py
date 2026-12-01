"""Verify sharing metadata and sitemap against the actual rendered pages."""

import argparse
from html.parser import HTMLParser
from pathlib import Path
import struct
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET


class Head(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.meta = {}
        self.canonical = None
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'meta':
            self.meta[attrs.get('property', attrs.get('name'))] = attrs.get('content')
        elif tag == 'link' and attrs.get('rel') == 'canonical':
            self.canonical = attrs.get('href')


def check_metadata(dist, site, base):
    origin = site.rstrip('/')
    prefix = origin + base.rstrip('/')
    expected_image = prefix + '/social-card.png'
    canonical_urls = set()
    for page in dist.rglob('*.html'):
        head = Head(page.read_text())
        assert head.canonical, f'{page}: missing canonical'
        canonical_urls.add(head.canonical)
        assert head.meta.get('og:url') == head.canonical, f'{page}: Open Graph URL differs from canonical'
        assert head.meta.get('og:image') == expected_image, f'{page}: missing or incorrect share image'
        assert head.meta.get('twitter:card') == 'summary_large_image', f'{page}: missing large social card'
        assert head.meta.get('twitter:image') == expected_image, f'{page}: missing Twitter image'
        for key in ('og:title', 'og:description', 'og:image:alt'):
            assert head.meta.get(key), f'{page}: missing {key}'
    assert canonical_urls, 'No rendered pages to check'
    png = (dist / 'social-card.png').read_bytes()
    assert png[:8] == b'\x89PNG\r\n\x1a\n', 'Share image is not a PNG'
    assert struct.unpack('>II', png[16:24]) == (1200, 630), 'Share image has unexpected dimensions'

    namespace = {'sm': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
    index = ET.parse(dist / 'sitemap-index.xml')
    sitemap_urls = set()
    for loc in index.findall('.//sm:loc', namespace):
        assert loc.text.startswith(prefix + '/'), f'Sitemap outside configured site: {loc.text}'
        path = dist / urlsplit(loc.text).path.removeprefix(base.rstrip('/') + '/')
        sitemap = ET.parse(path)
        sitemap_urls.update(node.text for node in sitemap.findall('.//sm:loc', namespace))
    assert sitemap_urls == canonical_urls, f'Sitemap differs from rendered pages: {sitemap_urls ^ canonical_urls}'
    robots = (dist / 'robots.txt').read_text()
    assert f'Sitemap: {prefix}/sitemap-index.xml' in robots, 'robots.txt points to the wrong sitemap'
    print(f'Checked sharing metadata, PNG and sitemap for {len(canonical_urls)} pages at {prefix}/')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=Path('dist'))
    parser.add_argument('--site', required=True)
    parser.add_argument('--base', required=True)
    args = parser.parse_args()
    check_metadata(args.dist, args.site, args.base)
