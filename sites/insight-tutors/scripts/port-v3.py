#!/usr/bin/env python3
"""Port the v3 design boards (design/v3/*.dc.html) into Astro pages.

Run from sites/insight-tutors:  python3 scripts/port-v3.py

For each page it merges the desktop board and the mobile board into one
responsive page: desktop-only CSS is wrapped in @media (min-width:821px),
mobile-only CSS in @media (max-width:820px). Markup comes from the mobile
board (a superset) with a few desktop-only blocks re-added.

Outputs:
  src/styles/v3/<page>.css
  src/components/v3/generated/<Page>Body.astro
Shared components (V3Header, V3Footer, V3Book, V3Reviews, TutorCards,
TutorProfiles) are hand-written in src/components/v3/.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESIGN = os.path.join(ROOT, "design", "v3")
OUT_CSS = os.path.join(ROOT, "src", "styles", "v3")
OUT_AST = os.path.join(ROOT, "src", "components", "v3", "generated")

BLOBS = {
    "/_blob/3924ce9000d60724d7901bfbee0af787": "/v3/cloud-1.png",
    "/_blob/9ced66f63a678d4ee5833101a1fd4ce8": "/v3/cloud-2.png",
    "/_blob/5ae98fdcfbd2674230c8610bf0a0ba8e": "/v3/cloud-3.png",
    "/_blob/b9dc1ca2aa59e22073d7f804c1e61225": "/v3/icon-checklist.png",
    "/_blob/9b040b8cfeda94974e989c3b48975e44": "/v3/icon-lesson.png",
    "/_blob/8f7b78e26b319abbb1a59cbc425e9159": "/v3/icon-puzzle.png",
    "/_blob/915d100527fd9acb8d38aa5b60c40645": "/v3/exam-vault.jpg",
    "/_blob/d20fdd42de9be693e5ecd50d134e55ae": "/tutors/samantha.png",
    "/_blob/57f1e52e31708b2f189938f49c95177d": "/tutors/georgia.png",
    "/_blob/c35303c3925ccaeb17cb63cdc4a52dc1": "/tutors/sophie.png",
    "/_blob/60db1e439f403e89c9a3b125303140aa": "/tutors/stephanie.png",
    "/_blob/7df93230245823894186ba1fa84aa565": "/tutors/alyssa.png",
    "/_blob/e0ecd1d44dec721e78639bfe9c889f51": "/tutors/alex.png",
    "/_blob/976774475c7240886bd2b6d0f49ecf66": "/tutors/michaela.png",
    "/_blob/9db7b5676c87ca02ee6134ccce131ccd": "/tutors/zara.png",
}

PAGES = {
    # name: (desktop file, mobile file, tutor filter default)
    "home": ("home-desktop", "home-mobile", "all"),
    "tutors": ("tutors", "tutors-mobile", "all"),
    "pricing": ("pricing", "pricing-mobile", None),
    "subjects": ("subjects", "subjects-mobile", None),
    "subject-maths": ("subject-maths", "subject-maths-mobile", "math"),
    "subject-english": ("subject-english", "subject-english-mobile", "english"),
}

SUB_PAGES = ["pricing", "subjects", "subject-maths", "subject-english"]
CSS_FILE = {"home": "home", "tutors": "tutors", **{p: "sub" for p in SUB_PAGES}}

# ---------------------------------------------------------------- parsing

def read(name):
    with open(os.path.join(DESIGN, name + ".dc.html"), encoding="utf-8") as f:
        return f.read()


def parts(s):
    css = s[s.find("<style>") + 7 : s.find("</style>")]
    body = s[s.find("</helmet>") + 9 : s.find("</x-dc>")]
    script = s[s.find('<script type="text/x-dc"') :]
    return css, body, script


def css_rules(css):
    """Split CSS into top-level rules (brace-balanced)."""
    out, depth, cur = [], 0, []
    for ch in css:
        cur.append(ch)
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                out.append("".join(cur).strip())
                cur = []
    tail = "".join(cur).strip()
    if tail:
        out.append(tail)
    return [r for r in out if r]


def norm(r):
    return re.sub(r"\s+", " ", r).strip()


def is_media(r):
    return r.startswith("@media")


def wrap(r, q):
    if is_media(r):
        return r
    return "@media %s{%s}" % (q, r)


def merge_css(desk, mob):
    d = css_rules(desk)
    m = css_rules(mob)
    dn = {norm(r) for r in d}
    mn = {norm(r) for r in m}
    out = []
    for r in d:
        if norm(r) in mn:
            out.append(r)
        else:
            out.append(wrap(r, "(min-width:821px)"))
    for r in m:
        if norm(r) not in dn:
            out.append(wrap(r, "(max-width:820px)"))
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------- markup

# The boards link to each other (canvas prototype links); the site links to routes.
BOARD_ROUTES = {
    "Clouds.dc.html": "/", "Mobile.dc.html": "/",
    "V3Tutors.dc.html": "/tutors", "V3TutorsM.dc.html": "/tutors",
    "V3Pricing.dc.html": "/pricing", "V3PricingM.dc.html": "/pricing",
    "V3Subjects.dc.html": "/subjects", "V3SubjectsM.dc.html": "/subjects",
    "V3SubjectMaths.dc.html": "/subjects/maths", "V3SubjectMathsM.dc.html": "/subjects/maths",
    "V3SubjectEnglish.dc.html": "/subjects/english", "V3SubjectEnglishM.dc.html": "/subjects/english",
}


def routes(s):
    def one(m):
        board, frag = m.group(1), m.group(2) or ""
        return 'href="%s%s"' % (BOARD_ROUTES[board], frag)
    s = re.sub(r'href="([A-Za-z0-9]+\.dc\.html)(#[a-z]+)?"', one, s)
    if ".dc.html" in s:
        raise SystemExit("unmapped board link")
    return s


def blobs(s):
    for k, v in BLOBS.items():
        s = s.replace(k, v)
    if "/_blob/" in s:
        raise SystemExit("unmapped blob in output")
    return s


def cut(b, start, end_tag):
    """Return (before, block, after) for the first block starting with `start`
    and ending with the matching closing `end_tag` (nesting-aware)."""
    i = b.find(start)
    if i < 0:
        return b, "", ""
    tag = end_tag[2:-1]
    opener = re.compile(r"<%s(?=[\s>])" % re.escape(tag))
    depth, pos = 0, i
    while True:
        om = opener.search(b, pos)
        o = om.start() if om else -1
        c = b.find(end_tag, pos)
        if c < 0:
            raise SystemExit("unbalanced " + end_tag)
        if o >= 0 and o < c:
            depth += 1
            pos = o + 1
        else:
            depth -= 1
            pos = c + len(end_tag)
            if depth == 0:
                return b[:i], b[i:pos], b[pos:]


def drop_section(b, sid):
    before, blk, after = cut(b, '<section id="%s"' % sid, "</section>")
    return before + after if blk else b


def astro_safe(s):
    # Astro treats {..} in template as expressions: escape stray braces.
    return s.replace("{", "&#123;").replace("}", "&#125;")


def port_page(name, desk_name, mob_name, filt):
    dcss, dbody, dscript = parts(read(desk_name))
    mcss, mbody, mscript = parts(read(mob_name))
    css = merge_css(dcss, mcss)
    body = mbody

    # dead sections
    for sid in ("offer-prev", "offer-old"):
        body = drop_section(body, sid)

    # header / footer / book / reviews -> components
    before, hdr, after = cut(body, "<header", "</header>")
    body = before + "<V3Header />" + after
    before, ftr, after = cut(body, "<footer", "</footer>")
    body = before + "<V3Footer />" + after
    before, book, after = cut(body, '<section id="book"', "</section>")
    if book:
        body = before + '<V3Book variant="%s" />' % ("home" if name == "home" else "sub") + after
    before, rev, after = cut(body, '<section id="reviews"', "</section>")
    if rev:
        body = before + '<V3Reviews variant="%s" />' % ("home" if name == "home" else "sub") + after

    # home hero: desktop marquee next to mobile static cards
    if name == "home":
        k = dbody.find('<div class="pmq"')
        e = dbody.find("</sc-for>\n</div></div>", k) + len("</sc-for>\n</div></div>")
        marquee = dbody[k:e]
        assert marquee.count("<sc-for") == 2 and marquee.endswith("</div></div>"), marquee[-200:]
        marquee = re.sub(
            r'<sc-for list="\{\{ tutors \}\}" as="t" hint-placeholder-count="8">\s*(.*?)\s*</sc-for>',
            lambda m: "<MarqueeCards />",
            marquee,
            flags=re.S,
        )
        marquee = marquee.replace('class="pmq"', 'class="pmq hero-desk"')
        k2 = body.find('<div style="flex:2 1 520px;min-width:0;display:flex;flex-wrap:wrap;gap:12px">')
        assert k2 > 0
        body = body[:k2] + marquee + "\n" + body[k2:].replace(
            '<div style="flex:2 1 520px;min-width:0;display:flex;flex-wrap:wrap;gap:12px">',
            '<div class="hero-mob" style="flex:2 1 520px;min-width:0;display:flex;flex-wrap:wrap;gap:12px">',
            1,
        )
        css += "@media (max-width:820px){.hero-desk{display:none!important}}\n@media (min-width:821px){.hero-mob{display:none!important}}\n"

    # board-specific differences, mirrored with v3-mhide / v3-dhide (see src/styles/v3/ui.css)
    if name == "tutors":
        # mobile board adds a 4th stat card ("2 grades"); desktop board has three
        anchor = '<div class="stc" style="border-radius:20px;padding:22px 22px 24px;background:rgba(255,255,255,0.7);display:flex;flex-direction:column;gap:14px"><span style="width:44px;height:44px;border-radius:50%;background:#E4ECF8;display:flex;align-items:center;justify-content:center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2F6FBF" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l5-5 4 4 7-8"></path>'
        assert body.count(anchor) == 1, body.count(anchor)
        body = body.replace(anchor, anchor.replace('class="stc"', 'class="stc v3-dhide"', 1), 1)
    if name == "subject-english":
        # the 04 VCE English Language card was removed on the desktop board; drop it on mobile too
        k = body.find('<div class="skycard rise d2" style="border-radius:32px;padding:40px;min-height:0;height:auto;box-sizing:border-box"><span style="font-size:15px;font-weight:600;color:#0B1D48;letter-spacing:0.04em;opacity:0.8">04</span>')
        if k > 0:
            e = body.find("</div></div>", body.find("Essay structure", k)) + len("</div></div>")
            body = body[:k] + body[e:]

    # tutors: sc-for cards + profile panel -> components
    if filt is not None:
        before, blk, after = cut(body, '<sc-for list="{{ tutors }}"', "</sc-for>")
        if blk:
            body = before + '<TutorCards filter="%s" />' % filt + after
        before, blk, after = cut(body, '<sc-if value="{{ hasOpen }}"', "</sc-if>")
        if blk:
            body = before + '<TutorProfiles filter="%s" />' % filt + after
        body = body.replace('onClick="{{ setAll }}"', 'data-act="filter" data-filter="all"')
        body = body.replace('onClick="{{ setMath }}"', 'data-act="filter" data-filter="math"')
        body = body.replace('onClick="{{ setEng }}"', 'data-act="filter" data-filter="english"')
        on = "background:rgba(255,255,255,0.72);color:#111111"
        off = "background:transparent;color:#111111"
        body = body.replace("{{allStyle}}", on if filt == "all" else off)
        body = body.replace("{{mathStyle}}", on if filt == "math" else off)
        body = body.replace("{{engStyle}}", on if filt == "english" else off)
        body = body.replace('onClick="{{ prev }}"', 'data-act="prev"')
        body = body.replace('onClick="{{ next }}"', 'data-act="next"')

    # philosophy toggle
    if "{{ setPhilMath }}" in body:
        body = body.replace('onClick="{{ setPhilMath }}"', 'data-act="phil" data-phil="math"')
        body = body.replace('onClick="{{ setPhilEng }}"', 'data-act="phil" data-phil="eng"')
        body = body.replace("{{philMathStyle}}", "background:#FFFFFF;color:#111111")
        body = body.replace("{{philEngStyle}}", "background:transparent;color:#3B4660")
        body = body.replace('<sc-if value="{{ philMath }}">', '<div data-phil-panel="math">')
        body = body.replace('<sc-if value="{{ philEng }}">', '<div data-phil-panel="eng" style="display:none">')
        body = body.replace("</sc-if>", "</div>")

    body = routes(blobs(body))
    leftovers = re.findall(r"\{\{[^}]*\}\}|<sc-(?:for|if)|onClick=", body)
    if leftovers:
        raise SystemExit("%s: unported bindings: %s" % (name, leftovers[:10]))

    # strip the top-level wrapper div? keep it: it carries the page gradient.
    body = body.strip()
    comp = "".join(w.capitalize() for w in name.split("-")) + "Body"
    imports = [
        "import V3Header from '../V3Header.astro';",
        "import V3Footer from '../V3Footer.astro';",
        "import V3Book from '../V3Book.astro';",
    ]
    if "<V3Reviews" in body:
        imports.append("import V3Reviews from '../V3Reviews.astro';")
    if "<TutorCards" in body:
        imports.append("import TutorCards from '../TutorCards.astro';")
        imports.append("import TutorProfiles from '../TutorProfiles.astro';")
    if "<MarqueeCards" in body:
        imports.append("import MarqueeCards from '../MarqueeCards.astro';")
    astro = "---\n" + "\n".join(imports) + "\n---\n" + body + "\n"

    os.makedirs(OUT_CSS, exist_ok=True)
    os.makedirs(OUT_AST, exist_ok=True)
    # profile panel: one per tutor in the port, so it is a class, not an id
    css = css.replace("#tprofile", ".tprofile")
    body = body.replace("#tprofile", ".tprofile")
    css_name = CSS_FILE[name]
    css_out = blobs(css)
    target = os.path.join(OUT_CSS, css_name + ".css")
    if os.path.exists(target) and name in SUB_PAGES[1:]:
        with open(target, encoding="utf-8") as f:
            if f.read() != css_out:
                raise SystemExit("%s: sub-page CSS differs from %s; split the files" % (name, css_name))
    with open(target, "w", encoding="utf-8") as f:
        f.write(css_out)
    with open(os.path.join(OUT_AST, comp + ".astro"), "w", encoding="utf-8") as f:
        f.write(astro)
    return hdr, ftr, book, rev


def main():
    shared = {}
    for name, (d, m, filt) in PAGES.items():
        hdr, ftr, book, rev = port_page(name, d, m, filt)
        shared[name] = dict(header=hdr, footer=ftr, book=book, reviews=rev)
    print("ported", ", ".join(PAGES))


if __name__ == "__main__":
    main()
