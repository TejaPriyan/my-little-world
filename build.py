#!/usr/bin/env python3
"""Build My Little World (src/ -> index.html) with comment stripping and compact output.

Copyright (c) 2026 Teja Priyan. All Rights Reserved.
"""
import pathlib
import re


def strip_js_comments(src: str) -> str:
    """Safely strip /* ... */ and // ... comments outside strings, templates, and regexes."""
    out = []
    i = 0
    n = len(src)
    prev_sig = ""
    regex_prev = set("([{:;,=!?&|+-*~^%<>")
    while i < n:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ""
        # String or template literal
        if ch in ("'", '"', "`"):
            quote = ch
            out.append(ch)
            i += 1
            while i < n:
                c = src[i]
                out.append(c)
                if c == "\\" and i + 1 < n:
                    out.append(src[i + 1])
                    i += 2
                    continue
                i += 1
                if c == quote:
                    break
            prev_sig = quote
            continue
        # Block comment
        if ch == "/" and nxt == "*":
            i += 2
            while i + 1 < n and not (src[i] == "*" and src[i + 1] == "/"):
                if src[i] == "\n":
                    out.append("\n")
                i += 1
            i += 2
            continue
        # Line comment
        if ch == "/" and nxt == "/":
            i += 2
            while i < n and src[i] != "\n":
                i += 1
            continue
        # Regex literal heuristic (after operator/punctuator or return/case/throw)
        if ch == "/" and nxt not in ("/", "*") and (prev_sig in regex_prev or prev_sig == ""):
            j = i + 1
            in_class = False
            closed = False
            while j < n and src[j] != "\n":
                c = src[j]
                if c == "\\" and j + 1 < n:
                    j += 2
                    continue
                if c == "[":
                    in_class = True
                elif c == "]":
                    in_class = False
                elif c == "/" and not in_class:
                    closed = True
                    j += 1
                    break
                j += 1
            if closed:
                while j < n and src[j].isalpha():
                    j += 1
                out.append(src[i:j])
                i = j
                prev_sig = "/"
                continue
        out.append(ch)
        if not ch.isspace():
            prev_sig = ch
        i += 1
    # Remove blank lines and trim leading/trailing whitespace on lines
    lines = [line.strip() for line in "".join(out).splitlines()]
    return "\n".join(line for line in lines if line)


def main() -> None:
    root = pathlib.Path(__file__).parent
    page = (root / "src" / "page.html").read_text(encoding="utf-8")
    raw_code = "\n".join(
        p.read_text(encoding="utf-8") for p in sorted((root / "src").glob("[0-9]*.js"))
    )
    compact_code = strip_js_comments(raw_code)
    built = page.replace("/*__JS__*/", compact_code)
    (root / "index.html").write_text(built, encoding="utf-8")
    print(f"built index.html ({len(built):,} bytes)")


if __name__ == "__main__":
    main()
