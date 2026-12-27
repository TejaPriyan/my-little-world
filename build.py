#!/usr/bin/env python3
"""Put the parts in src/ together into index.html."""
import pathlib

root = pathlib.Path(__file__).parent
page = (root / "src" / "page.html").read_text(encoding="utf-8")
code = "\n".join(p.read_text(encoding="utf-8") for p in sorted((root / "src").glob("[0-9]*.js")))
(root / "index.html").write_text(page.replace("/*__JS__*/", code), encoding="utf-8")
print("built index.html")
