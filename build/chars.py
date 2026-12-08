"""Recurring characters for karunyadigital.online: Dr. Asha, Dr. Arjun, patient Sunita and the K mascot.
Original flat-vector figures in the Karunya palette. One drawing function, many poses and moods, so the same
character can appear in every section of the site.

Coordinate frame: viewBox 0 0 160 240, feet on y=236, centre x=80. Use c(...) to get a complete <svg>, or
body(...) to get the inner <g> for placing inside a bigger scene (translate + scale it yourself)."""

INK = "#012A5E"; BLUE = "#0251B0"; NAVY = "#012A5E"; LIME = "#D1FF42"; SKY = "#B0E0E6"
GREY = "#C7D1DD"; PAPER = "#F3F6FA"; WHITE = "#FFFFFF"; HAIR = "#1D2340"; RED = "#E0475B"; WA = "#25D366"

CHARS = {
    "asha":   dict(skin="#E8B088", hair="long",  glasses=False, coat=WHITE, under=SKY,   badge=LIME, name="Dr. Asha",  bindi=True,  sex="f"),
    "arjun":  dict(skin="#C98D5E", hair="short", glasses=True,  coat=WHITE, under=BLUE,  badge=LIME, name="Dr. Arjun", bindi=False, sex="m"),
    "meera":  dict(skin="#F2C29B", hair="bun",   glasses=True,  coat=WHITE, under=NAVY,  badge=LIME, name="Dr. Meera", bindi=True,  sex="f"),  # dental / ivf variant
    "sunita": dict(skin="#D9A070", hair="long",  glasses=False, coat=None,  under="#7B5CD6", badge=None, name="Sunita", bindi=True, sex="f"),  # patient
}

SW = 3  # outline width


def _hair(kind, skin):
    if kind == "long":
        back = f'<path d="M50 64 Q48 18 80 16 Q112 18 110 64 L116 118 Q80 128 44 118Z" fill="{HAIR}"/>'
        front = f'<path d="M54 60 Q56 30 80 28 Q104 30 106 60 Q96 44 80 44 Q64 44 54 60Z" fill="{HAIR}"/>'
        return back, front
    if kind == "bun":
        return "", f'<circle cx="80" cy="18" r="12" fill="{HAIR}"/><path d="M54 62 Q54 30 80 28 Q106 30 106 62 Q96 44 80 44 Q64 44 54 62Z" fill="{HAIR}"/>'
    # short
    return "", f'<path d="M54 60 Q52 26 80 24 Q108 26 106 58 L100 48 Q88 40 70 44 Q60 48 54 60Z" fill="{HAIR}"/>'


def _face(c, mood):
    """eyes + mouth + brows by mood: neutral, happy, worried, surprised, wink, proud"""
    eyes = {
        "surprised": f'<circle cx="70" cy="58" r="3.6" fill="{INK}"/><circle cx="90" cy="58" r="3.6" fill="{INK}"/>',
        "wink":      f'<circle cx="70" cy="58" r="2.6" fill="{INK}"/><path d="M85 58 q5 -4 10 0" stroke="{INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
        "happy":     f'<path d="M66 59 q4 -5 8 0 M86 59 q4 -5 8 0" stroke="{INK}" stroke-width="2.8" fill="none" stroke-linecap="round"/>',
    }.get(mood, f'<g class="ch-eyes"><circle cx="70" cy="58" r="2.6" fill="{INK}"/><circle cx="90" cy="58" r="2.6" fill="{INK}"/></g>')
    mouth = {
        "happy":     f'<path d="M70 70 Q80 80 90 70" fill="{INK}" opacity=".9"/><path d="M73 72 Q80 76 87 72" fill="#FF8A98"/>',
        "proud":     f'<path d="M70 69 Q80 77 90 69" fill="none" stroke="{INK}" stroke-width="2.8" stroke-linecap="round"/>',
        "worried":   f'<path d="M72 73 Q80 68 88 73" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>',
        "surprised": f'<ellipse cx="80" cy="72" rx="4" ry="5.5" fill="{INK}"/>',
    }.get(mood, f'<path d="M72 69 Q80 75 88 69" fill="none" stroke="{INK}" stroke-width="2.6" stroke-linecap="round"/>')
    brows = {
        "worried":   f'<path d="M64 48 l10 3 M96 48 l-10 3" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>',
        "surprised": f'<path d="M64 46 q6 -5 12 -1 M84 45 q6 -4 12 1" stroke="{INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    }.get(mood, "")
    glasses = (f'<rect x="60" y="51" width="15" height="12" rx="5" fill="#ffffff66" stroke="{INK}" stroke-width="2.4"/>'
               f'<rect x="85" y="51" width="15" height="12" rx="5" fill="#ffffff66" stroke="{INK}" stroke-width="2.4"/><path d="M75 56h10" stroke="{INK}" stroke-width="2"/>') if c["glasses"] else ""
    bindi = f'<circle cx="80" cy="47" r="2.2" fill="{RED}"/>' if c["bindi"] else ""
    blush = f'<circle cx="62" cy="66" r="4" fill="#FF8A98" opacity=".35"/><circle cx="98" cy="66" r="4" fill="#FF8A98" opacity=".35"/>' if mood in ("happy", "proud") else ""
    return eyes + mouth + brows + glasses + bindi + blush


def _arm(side, pose, c, hand_extra=""):
    """side: 'l' (viewer's left) or 'r'. Returns a stroke arm ending in a hand circle."""
    skin = c["skin"]; sleeve = c["coat"] or c["under"]
    x0 = 52 if side == "l" else 108
    sgn = -1 if side == "l" else 1
    shapes = {
        "down":  (f"M{x0} 128 q{sgn * 6} 30 {sgn * 4} 56", (x0 + sgn * 4, 186)),
        "wave":  (f"M{x0} 128 q{sgn * 22} -10 {sgn * 26} -44", (x0 + sgn * 26, 82)),
        "phone": (f"M{x0} 128 q{sgn * 4} 26 {-sgn * 14} 36", (x0 - sgn * 14, 166)),
        "point": (f"M{x0} 128 q{sgn * 26} 4 {sgn * 44} -6", (x0 + sgn * 44, 120)),
        "hip":   (f"M{x0} 128 q{sgn * 18} 20 {sgn * 2} 44", (x0 + sgn * 2, 172)),
        "thumb": (f"M{x0} 128 q{sgn * 20} -2 {sgn * 26} -26", (x0 + sgn * 26, 100)),
        "hi5":   (f"M{x0} 128 q{sgn * 28} -16 {sgn * 34} -52", (x0 + sgn * 34, 74)),
        "fold":  (f"M{x0} 128 q{sgn * 6} 22 {-sgn * 20} 24", (x0 - sgn * 20, 152)),
    }
    d, (hx, hy) = shapes[pose]
    cls = {"wave": "ch-wave", "hi5": "ch-hi5", "thumb": "ch-thumb"}.get(pose, "")
    g = (f'<g class="{cls}" style="transform-origin:{x0}px 128px"><path d="{d}" fill="none" stroke="{INK}" stroke-width="{14 + SW * 2}" stroke-linecap="round"/>'
         f'<path d="{d}" fill="none" stroke="{sleeve}" stroke-width="14" stroke-linecap="round"/>'
         f'<circle cx="{hx}" cy="{hy}" r="8" fill="{skin}" stroke="{INK}" stroke-width="{SW}"/>')
    if pose == "thumb":
        g = g.rsplit("<circle", 1)[0]  # drop the round hand, draw a fist instead
        g += (f'<g transform="translate({hx} {hy}) rotate({-28 * sgn})">'
              f'<rect x="-11" y="-6" width="22" height="15" rx="6" fill="{skin}" stroke="{INK}" stroke-width="2.4"/>'
              f'<path d="M-9 -3 h18 M-9 2 h18" stroke="{INK}" stroke-width="1.6" opacity=".5"/>'
              f'<rect x="{-13 if sgn > 0 else 5}" y="-20" width="8" height="17" rx="4" fill="{skin}" stroke="{INK}" stroke-width="2.4" transform="rotate({-18 if sgn > 0 else 18} {-9 if sgn > 0 else 9} -4)"/></g>')
    if pose == "phone":
        g += (f'<g class="ch-phone"><rect x="{hx - 11}" y="{hy - 30}" width="22" height="38" rx="5" fill="{NAVY}" stroke="{INK}" stroke-width="2.4"/>'
              f'<rect x="{hx - 8}" y="{hy - 26}" width="16" height="28" rx="3" fill="{BLUE}"/>'
              f'<circle cx="{hx}" cy="{hy - 12}" r="5" fill="{LIME}"/><path d="M{hx - 2} {hy - 15} l5 3 l-5 3z" fill="{NAVY}"/></g>')
    if pose == "point":
        g += f'<rect x="{hx + (6 if sgn > 0 else -14)}" y="{hy - 2}" width="12" height="5" rx="2.5" fill="{skin}" stroke="{INK}" stroke-width="2"/>'
    g += hand_extra + "</g>"
    return g


def body(kind="asha", pose="stand", mood="neutral", arms=None, cls="", prop=""):
    """pose: stand | walk | sit | lean. arms: (left, right) from _arm shapes; defaults depend on pose.
    prop: extra SVG placed in front of the body (e.g. a clipboard)."""
    c = CHARS[kind]
    back, front = _hair(c["hair"], c["skin"])
    if arms is None:
        arms = {"stand": ("down", "down"), "walk": ("down", "down"), "sit": ("fold", "fold"), "lean": ("hip", "down")}[pose]
    LEG = "#2B4F86"  # trousers: a step lighter than navy so legs read on blue and navy backgrounds
    LS = f'fill="{LEG}" stroke="{SKY}" stroke-width="2.4"'
    shoe = f'<path d="M56 236 h24 v-7 h-24z M80 236 h24 v-7 h-24z" fill="{INK}" stroke="{SKY}" stroke-width="1.6"/>'
    legs = {
        "stand": f'<rect x="60" y="178" width="17" height="56" rx="5" {LS}/><rect x="83" y="178" width="17" height="56" rx="5" {LS}/>{shoe}',
        "walk":  f'<g class="ch-leg a"><rect x="58" y="178" width="17" height="56" rx="5" {LS} transform="rotate(-10 66 178)"/><path d="M54 236 h24 v-7 h-24z" fill="{INK}" stroke="{SKY}" stroke-width="1.6" transform="rotate(-10 66 178)"/></g>'
                 f'<g class="ch-leg b"><rect x="85" y="178" width="17" height="56" rx="5" {LS} transform="rotate(12 93 178)"/><path d="M82 236 h24 v-7 h-24z" fill="{INK}" stroke="{SKY}" stroke-width="1.6" transform="rotate(12 93 178)"/></g>',
        "sit":   f'<path d="M58 180 h44 v18 h-8 v34 h-16 v-34 h-12 v34 h-16 v-34 h8z" {LS} stroke-linejoin="round"/><path d="M50 236 h18 v-6 h-18z M76 236 h18 v-6 h-18z" fill="{INK}" stroke="{SKY}" stroke-width="1.6"/>',
        "lean":  f'<rect x="62" y="178" width="17" height="56" rx="5" {LS} transform="rotate(-6 70 178)"/><rect x="84" y="178" width="17" height="56" rx="5" {LS} transform="rotate(14 92 178)"/>'
                 f'<path d="M57 236 h24 v-7 h-24z" fill="{INK}" stroke="{SKY}" stroke-width="1.6" transform="rotate(-6 70 178)"/><path d="M82 236 h24 v-7 h-24z" fill="{INK}" stroke="{SKY}" stroke-width="1.6" transform="rotate(14 93 178)"/>',
    }[pose]
    if c["coat"]:
        torso = (f'<path d="M50 128 Q52 104 80 102 Q108 104 110 128 L112 186 H48Z" fill="{c["coat"]}" stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round"/>'
                 f'<path d="M68 104 L80 140 L92 104 Z" fill="{c["under"]}"/>'
                 f'<path d="M66 104 q-12 24 -2 40 M94 104 q12 24 2 40" fill="none" stroke="{INK}" stroke-width="2.6"/>'
                 f'<path d="M70 108 q-8 18 -2 34" fill="none" stroke="{LIME}" stroke-width="3.5" stroke-linecap="round"/><circle cx="68" cy="146" r="6" fill="{LIME}" stroke="{INK}" stroke-width="2.4"/>'  # stethoscope
                 f'<rect x="92" y="138" width="16" height="10" rx="2" fill="{c["badge"]}" stroke="{INK}" stroke-width="2"/>'
                 f'<path d="M80 150 v34" stroke="{INK}" stroke-width="1.5" opacity=".3"/>')
    else:  # patient: kurta
        torso = (f'<path d="M50 128 Q52 104 80 102 Q108 104 110 128 L114 190 H46Z" fill="{c["under"]}" stroke="{INK}" stroke-width="{SW}" stroke-linejoin="round"/>'
                 f'<path d="M74 104 q6 10 12 0" fill="none" stroke="{INK}" stroke-width="2.4"/>'
                 f'<path d="M46 190 h68" stroke="{LIME}" stroke-width="4"/>')
    neck = f'<rect x="72" y="82" width="16" height="24" fill="{c["skin"]}" stroke="{INK}" stroke-width="2.5"/>'
    head = (f'<g class="ch-head"><circle cx="80" cy="58" r="27" fill="{c["skin"]}" stroke="{INK}" stroke-width="{SW}"/>{front}{_face(c, mood)}</g>')
    l, r = arms
    return (f'<g class="ch ch-{kind} {cls}" data-mood="{mood}">{back}{legs}{torso}{neck}{_arm("l", l, c)}{_arm("r", r, c)}{head}{prop}</g>')


def c(kind="asha", pose="stand", mood="neutral", arms=None, cls="", size=200, prop="", label=None):
    """Complete inline SVG, height = size px."""
    w = int(size * 160 / 240)
    lab = f'<title>{label or CHARS[kind]["name"]}</title>'
    return (f'<svg class="chs chs-{kind} {cls}" viewBox="0 0 160 240" width="{w}" height="{size}" aria-hidden="true" focusable="false">{lab}'
            f'{body(kind, pose, mood, arms, prop=prop)}</svg>')


def k_mascot(size=120, cls="", mood="happy"):
    """The Karunya K mascot: a lime rounded square with a navy K, little legs and a waving arm."""
    return (f'<svg class="chs chs-k {cls}" viewBox="0 0 100 120" width="{int(size * 100 / 120)}" height="{size}" aria-hidden="true" focusable="false"><title>Karunya</title>'
            f'<g class="ch ch-k">'
            f'<rect x="30" y="92" width="12" height="22" rx="5" fill="{NAVY}"/><rect x="58" y="92" width="12" height="22" rx="5" fill="{NAVY}"/>'
            f'<g class="ch-wave" style="transform-origin:86px 60px"><path d="M86 60 q14 -10 12 -30" stroke="{NAVY}" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="98" cy="28" r="7" fill="{LIME}" stroke="{NAVY}" stroke-width="3"/></g>'
            f'<path d="M10 62 q-10 8 -6 26" stroke="{NAVY}" stroke-width="10" stroke-linecap="round" fill="none"/>'
            f'<rect x="8" y="8" width="84" height="88" rx="22" fill="{LIME}" stroke="{NAVY}" stroke-width="3.5"/>'
            f'<path d="M30 24 v56 M30 54 l24 -30 M34 52 l26 28" stroke="{NAVY}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
            f'<path d="M62 22 l8 -8" stroke="{BLUE}" stroke-width="7" stroke-linecap="round"/>'
            f'</g></svg>')


def bubble(text, w=170, tail="left", cls=""):
    """Speech bubble as HTML (not SVG) so text wraps and stays crisp."""
    return f'<span class="ch-bub ch-bub-{tail} {cls}" style="max-width:{w}px">{text}</span>'


CSS = r'''
/* ---------- characters ---------- */
.chs{display:block;overflow:visible}
.ch-wave{animation:chWave 2.4s ease-in-out infinite}
@keyframes chWave{0%,100%{rotate:0deg}30%{rotate:-18deg}60%{rotate:10deg}}
.ch-hi5{animation:chHi5 1.8s ease-in-out infinite}
@keyframes chHi5{0%,100%{rotate:0deg}50%{rotate:-12deg}}
.ch-thumb{animation:chThumb 2s ease-in-out infinite}
@keyframes chThumb{0%,100%{translate:0 0}50%{translate:0 -4px}}
.ch-eyes{animation:chBlink 5s steps(1) infinite}
@keyframes chBlink{0%,92%,100%{opacity:1}94%,96%{opacity:0}}
.ch-head{transform-origin:80px 82px;animation:chNod 5.5s ease-in-out infinite}
@keyframes chNod{0%,100%{rotate:0deg}45%{rotate:-3deg}70%{rotate:2deg}}
.ch-k .ch-head{animation:none}
.ch-leg.a{transform-origin:66px 178px;animation:chStepA .7s ease-in-out infinite alternate}
.ch-leg.b{transform-origin:93px 178px;animation:chStepB .7s ease-in-out infinite alternate}
@keyframes chStepA{from{rotate:-8deg}to{rotate:8deg}}
@keyframes chStepB{from{rotate:8deg}to{rotate:-8deg}}
.ch-phone{transform-origin:center;animation:chPhoneGlow 2.6s ease-in-out infinite}
@keyframes chPhoneGlow{50%{filter:drop-shadow(0 0 6px rgba(209,255,66,.7))}}
.ch-bob{animation:chBob 3.4s ease-in-out infinite}
@keyframes chBob{50%{translate:0 -6px}}
.ch-bub{position:absolute;background:#fff;color:var(--navy);font-weight:700;font-size:.9rem;line-height:1.3;padding:10px 14px;border-radius:16px;border:2.5px solid var(--navy);box-shadow:5px 5px 0 var(--lime);opacity:0;scale:.9;transition:opacity .4s,scale .4s var(--ease)}
.ch-bub::after{content:"";position:absolute;width:12px;height:12px;background:#fff;border:2.5px solid var(--navy);border-top:0;border-left:0;bottom:-8px;left:22px;rotate:45deg}
.ch-bub-right::after{left:auto;right:22px}
.ch-bub-left::after{left:22px}
.in .ch-bub,.ch-bub.on{opacity:1;scale:1}
@media (prefers-reduced-motion:reduce){.ch-wave,.ch-hi5,.ch-thumb,.ch-eyes,.ch-head,.ch-leg.a,.ch-leg.b,.ch-phone,.ch-bob{animation:none}}
'''
