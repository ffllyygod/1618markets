#!/usr/bin/env python3
"""Build the 1618 Markets static site.

src/pages/*.html  -> site/*.html   (wrapped with src/partials/*)
public/           -> site/         (copied as-is)

Each page starts with a front-matter comment:
<!--
title: Page title
description: Meta description
nav: home | markets | tools | learn | book | none
-->
Placeholders: {{name}}, {{instagram}}, any key of site.config.json.
Usage: python3 build.py
"""
import json, re, shutil
from pathlib import Path

ROOT = Path(__file__).parent
SRC, PUBLIC, OUT = ROOT / "src", ROOT / "public", ROOT / "site"
cfg = json.loads((ROOT / "site.config.json").read_text())
partials = {p.stem: p.read_text() for p in (SRC / "partials").glob("*.html")}

def fill(text, extra):
    vals = {**{k: str(v) for k, v in cfg.items()}, **extra}
    for _ in range(3):  # partials may contain placeholders
        text = re.sub(r"\{\{(\w+)\}\}", lambda m: vals.get(m[1], m[0]), text)
    return text

if OUT.exists():
    shutil.rmtree(OUT)
shutil.copytree(PUBLIC, OUT)

# runtime config for scripts
(OUT / "assets/js/config.js").write_text(
    "window.SITE = " + json.dumps({k: v for k, v in cfg.items() if not k.startswith("_")}, indent=2) + ";\n")

urls = []
for page in sorted((SRC / "pages").glob("*.html")):
    raw = page.read_text()
    m = re.match(r"\s*<!--(.*?)-->", raw, re.S)
    meta = dict(re.findall(r"^\s*(\w+):\s*(.+?)\s*$", m[1], re.M)) if m else {}
    body = raw[m.end():] if m else raw
    slug = "" if page.stem == "index" else page.name
    nav = meta.get("nav", "none")
    header = partials["header"]
    header = header.replace(f'data-nav="{nav}"', f'data-nav="{nav}" aria-current="page"')
    html = fill(partials["layout"], {
        "title": meta.get("title", cfg["name"]),
        "description": meta.get("description", cfg["tagline"]),
        "canonical": cfg["siteUrl"].rstrip("/") + "/" + slug,
        "page": page.stem,
        "header": header,
        "footer": partials["footer"],
        "content": body,
        "scripts": meta.get("scripts", ""),
    })
    html = fill(html, {})
    if page.stem == "404":  # served from any path, so resolve links from the site root
        html = html.replace("<head>", '<head>\n  <base href="/">', 1)
    (OUT / page.name).write_text(html)
    if page.stem != "404":
        urls.append(cfg["siteUrl"].rstrip("/") + "/" + slug)
    print("built", page.name)

(OUT / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n")
(OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {cfg['siteUrl'].rstrip('/')}/sitemap.xml\n")
print("done ->", OUT)
