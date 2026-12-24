#!/usr/bin/env python3
"""Static checks for a single-file site or PWA. Standard library only. Changes nothing.

Usage (from the repo root):  python3 .claude/skills/<skill>/scripts/check_site.py [page.html ...]
Default page: index.html. Exit code 1 when there is a FAIL.
"""
import json, os, re, sys
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

ROOT = os.getcwd()
fails, warns = [], []


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs, self.ids, self.meta, self.imgs_no_alt = [], [], {}, 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "meta":
            self.meta[a.get("property") or a.get("name") or ""] = a.get("content") or ""
        if tag == "img" and "alt" not in a:
            self.imgs_no_alt += 1
        for k in ("src", "poster"):
            if a.get(k):
                self.refs.append(a[k])
        if tag in ("a", "link") and a.get("href"):
            self.refs.append(a["href"])


def local(ref, base):
    """Path on disk for a relative link, or None when it is external or built by script."""
    u = urlsplit(ref.strip())
    if u.scheme or u.netloc or not u.path or u.path.startswith("/") or re.search(r"[${}<>'\"+]", ref):
        return None
    p = os.path.normpath(os.path.join(base, unquote(u.path)))
    return os.path.join(p, "index.html") if u.path.endswith("/") or os.path.isdir(p) else p


def check_page(name):
    if not os.path.exists(name):
        fails.append(f"{name}: file not found")
        return
    p = Page()
    with open(name, encoding="utf-8", errors="replace") as f:
        p.feed(f.read())
    base = os.path.dirname(os.path.abspath(name))
    for r in sorted(set(p.refs)):
        path = local(r, base)
        if path and not os.path.exists(path):
            fails.append(f"{name}: missing file '{r}'")
    for i in sorted({x for x in p.ids if p.ids.count(x) > 1}):
        warns.append(f"{name}: id '{i}' is used more than once")
    if "viewport" not in p.meta:
        fails.append(f"{name}: no viewport meta tag (page will look tiny on a phone)")
    img = p.meta.get("og:image", "")
    if not img:
        warns.append(f"{name}: no og:image (WhatsApp shows no preview picture)")
    elif not img.startswith("https://"):
        fails.append(f"{name}: og:image must be a full https:// address")
    if p.imgs_no_alt:
        warns.append(f"{name}: {p.imgs_no_alt} image(s) without alt text")


def check_pwa():
    if os.path.exists("sw.js"):
        sw = open("sw.js", encoding="utf-8", errors="replace").read()
        for arr in re.findall(r"(?:const|let|var)\s+\w+\s*=\s*\[([^\]]*)\]", sw):
            for r in re.findall(r"['\"]([^'\"]+)['\"]", arr):
                path = local(r, ROOT)
                if path and not os.path.exists(path):
                    fails.append(f"sw.js: caches '{r}' which does not exist, so offline install can fail")
    for m in ("manifest.json", "manifest.webmanifest"):
        if os.path.exists(m):
            try:
                data = json.load(open(m, encoding="utf-8"))
            except ValueError as e:
                fails.append(f"{m}: not valid JSON ({e})")
                continue
            for icon in data.get("icons", []):
                path = local(icon.get("src", ""), ROOT)
                if path and not os.path.exists(path):
                    fails.append(f"{m}: missing icon '{icon['src']}'")


for page in sys.argv[1:] or ["index.html"]:
    check_page(page)
check_pwa()
for w in warns:
    print("WARN ", w)
for f in fails:
    print("FAIL ", f)
print(f"{len(fails)} fail, {len(warns)} warn")
sys.exit(1 if fails else 0)
