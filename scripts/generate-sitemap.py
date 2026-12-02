"""Generate the checked-in GitHub Pages sitemap from indexable, self-canonical HTML."""
import argparse
import os
import re
import sys
import xml.etree.ElementTree as ET
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://qiuqiu.pet'
NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9'


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.noindex = False
        self.in_head = False

    def handle_starttag(self, tag, attributes):
        if tag == 'head':
            self.in_head = True
        if not self.in_head:
            return
        attrs = dict(attributes)
        if tag == 'link' and 'canonical' in attrs.get('rel', '').lower().split():
            self.canonical.append(attrs.get('href'))
        if tag == 'meta' and attrs.get('name', '').lower() in {'robots', 'googlebot'}:
            if {'noindex', 'none'} & set(re.split(r'[,\s]+', attrs.get('content', '').lower())):
                self.noindex = True

    def handle_endtag(self, tag):
        if tag == 'head':
            self.in_head = False


def googlebot_rules(text):
    groups = []
    agents, rules = [], []
    for line in text.splitlines():
        key, _, value = line.split('#', 1)[0].partition(':')
        key, value = key.strip().lower(), value.strip()
        if key == 'user-agent':
            if rules:
                groups.append((agents, rules))
                agents, rules = [], []
            agents.append(value.lower())
        elif key in {'allow', 'disallow'} and value:
            rules.append((value, key == 'allow'))
    groups.append((agents, rules))
    agent = 'googlebot' if any('googlebot' in agents for agents, _ in groups) else '*'
    return [rule for agents, rules in groups if agent in agents for rule in rules]


def crawlable(path, rules):
    matches = []
    for pattern, allow in rules:
        prefix = pattern.removesuffix('$')
        regex = re.escape(prefix).replace(r'\*', '.*') + ('$' if pattern.endswith('$') else '')
        if re.match(regex, path):
            matches.append((len(prefix.replace('*', '')), allow))
    return max(matches, default=(0, True))[1]


def public_urls():
    rules = googlebot_rules((ROOT / 'robots.txt').read_text())
    urls = set()
    for directory, children, files in os.walk(ROOT):
        children[:] = [d for d in children if not d.startswith('.') and d not in {'assets', 'tests', 'demos', 'scripts', 'node_modules'}]
        for name in files:
            if not name.endswith('.html'):
                continue
            file = Path(directory) / name
            relative = file.relative_to(ROOT).as_posix()
            route = '/' + quote(relative.removesuffix('index.html') if name == 'index.html' else relative)
            head = Head()
            head.feed(file.read_text(encoding='utf-8'))
            if head.noindex or not crawlable(route, rules):
                continue
            if name == 'index.html' and len(head.canonical) != 1:
                raise ValueError(f'{file.relative_to(ROOT)} must declare a single canonical URL')
            if head.canonical == [ORIGIN + route]:
                urls.add(ORIGIN + route)
    return urls


def render(updated, routes):
    output = ROOT / 'sitemap.xml'
    # Retain confirmed significant-change dates. A new page can omit lastmod.
    dates = {}
    if output.exists():
        for entry in ET.parse(output).getroot().findall(f'{{{NAMESPACE}}}url'):
            loc = entry.findtext(f'{{{NAMESPACE}}}loc')
            lastmod = entry.findtext(f'{{{NAMESPACE}}}lastmod')
            dates[loc] = date.fromisoformat(lastmod).isoformat() if lastmod else None
    urls = public_urls()
    if ORIGIN + '/' not in urls:
        raise ValueError('Missing indexable canonical homepage')
    for route in routes:
        if ORIGIN + route not in urls:
            raise ValueError(f'Unknown or excluded route: {route}')
        dates[ORIGIN + route] = updated.isoformat()
    document = ET.Element('urlset', {'xmlns': NAMESPACE})
    ordered = [url for url in dates if url in urls] + sorted(urls - dates.keys())
    for url in ordered:
        entry = ET.SubElement(document, 'url')
        ET.SubElement(entry, 'loc').text = url
        if dates.get(url):
            ET.SubElement(entry, 'lastmod').text = dates[url]
    ET.indent(document, space='  ')
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(document, encoding='unicode') + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='exit with an error if sitemap.xml is stale')
    parser.add_argument('--updated', type=date.fromisoformat, help='date of a significant page change (YYYY-MM-DD)')
    parser.add_argument('routes', nargs='*', help='changed canonical paths for --updated, e.g. / /product/')
    args = parser.parse_args()
    if bool(args.routes) != bool(args.updated):
        parser.error('--updated requires one or more changed routes')
    xml = render(args.updated, args.routes)
    output = ROOT / 'sitemap.xml'
    if args.check:
        if not output.exists() or output.read_text() != xml:
            sys.exit('sitemap.xml is stale; run python3 scripts/generate-sitemap.py')
    else:
        output.write_text(xml, encoding='utf-8')
