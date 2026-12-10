#!/usr/bin/env python3
"""Read-only inventory of the legacy Eldenbeta HTML monolith."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re

HTML = Path("index.html")
if not HTML.is_file():
    raise SystemExit("index.html not found")

source = HTML.read_text(encoding="utf-8")
style_blocks = re.findall(r"<style\b[^>]*>(.*?)</style\s*>", source, re.I | re.S)
script_matches = list(re.finditer(r"<script\b([^>]*)>(.*?)</script\s*>", source, re.I | re.S))
json_scripts = []
js_scripts = []
for match in script_matches:
    attrs, body = match.group(1), match.group(2)
    if re.search(r'type\s*=\s*["\']application/(?:json|ld\+json)["\']', attrs, re.I):
        json_scripts.append((attrs, body))
    else:
        js_scripts.append((attrs, body))

class InventoryParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.ids = Counter()
        self.inline_handlers = Counter()
        self.external_scripts = []
        self.external_styles = []
    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if values.get("id"):
            self.ids[values["id"]] += 1
        for key, value in attrs:
            if key.lower().startswith("on") and value is not None:
                self.inline_handlers[key.lower()] += 1
        if tag.lower() == "script" and values.get("src"):
            self.external_scripts.append(values["src"])
        if tag.lower() == "link" and values.get("rel", "").lower() == "stylesheet" and values.get("href"):
            self.external_styles.append(values["href"])

parser = InventoryParser()
parser.feed(source)
duplicates = sorted(key for key, count in parser.ids.items() if count > 1)

def size(text):
    return len(text.encode("utf-8"))

print("# Eldenbeta HTML inventory")
print(f"- File bytes: {size(source):,}")
print(f"- Lines: {source.count(chr(10)) + 1:,}")
print(f"- Inline style blocks: {len(style_blocks)} ({sum(size(x) for x in style_blocks):,} bytes)")
print(f"- Script blocks: {len(script_matches)}")
print(f"- Executable/other inline scripts: {len(js_scripts)} ({sum(size(x[1]) for x in js_scripts):,} bytes)")
print(f"- Embedded JSON scripts: {len(json_scripts)} ({sum(size(x[1]) for x in json_scripts):,} bytes)")
print(f"- HTML IDs: {sum(parser.ids.values()):,}; unique IDs: {len(parser.ids):,}; duplicate IDs: {len(duplicates):,}")
print(f"- Inline event handlers: {sum(parser.inline_handlers.values()):,}")
print(f"- External JS files: {len(parser.external_scripts)}")
print(f"- External CSS files: {len(parser.external_styles)}")
if parser.inline_handlers:
    print("\n## Inline handlers")
    for name, count in parser.inline_handlers.most_common():
        print(f"- {name}: {count}")
if parser.external_scripts:
    print("\n## External scripts")
    for item in parser.external_scripts:
        print(f"- {item}")
if parser.external_styles:
    print("\n## External stylesheets")
    for item in parser.external_styles:
        print(f"- {item}")
if duplicates:
    print("\n## Duplicate IDs (first 50)")
    for item in duplicates[:50]:
        print(f"- {item}")
