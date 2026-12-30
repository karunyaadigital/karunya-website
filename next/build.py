#!/usr/bin/env python3
"""Builds next/index.html (the new website) and next/dist/ (a self-contained private preview).

  python3 next/build.py            writes next/index.html
  python3 next/build.py --live     puts the new design into site/ (build/build.py does this itself);
  python3 next/build.py --preview  also writes next/dist/ with real copies of every file;
                                   links to inner pages go to the live site there.
"""
import html, json, re, shutil, sys
from pathlib import Path
from urllib.parse import quote

HERE = Path(__file__).parent
LIVE = 'https://karunyadigital.online/'
WA = 'https://wa.me/916386492334?text=' + quote("Hello Karunya Digital, I'm a doctor and I'd like to talk about marketing for my clinic.")
e = html.escape

DOCTORS = [  # photo in media/dr, name, qualification, hospital, city, instagram. Current clients only.
    ('devyani', 'Dr. Devyani Mukherjee', 'IVF specialist', '', 'Delhi', ''),
    ('garima', 'Dr. Garima Singh', 'Gynaecologist', '', 'Varanasi', 'drgarimasinghgynaecologist'),
    ('rishabh', 'Dr. Rishabh Jaiswal', 'Orthopaedic surgeon', 'Max Hospital', 'Lucknow', 'ortho_dr.rishabh'),
    ('manisha', 'Dr. Manisha Chaudhary', 'Gynaecologist', 'Sangeeta Hospital', 'Meerut', 'drmanishachaudhary_meerut'),
    ('raman', 'Dr. Raman Jindal', 'Orthopaedic surgeon', 'Sangeeta Hospital', 'Meerut', 'drramanjindal_orthopedic'),
    ('neetu', 'Dr. Neetu Pal', 'Dentist', 'Nurture Smile Dental & Implant Clinic', 'Greater Noida', ''),
    ('verma', 'Dr. P. K. Verma', 'Neurosurgeon', 'Neuro India', 'Mau', ''),
    ('tanu', 'Dr. Tanu Sharma', 'IVF specialist', 'The Hope Clinic', 'Meerut', 'fertilitywithdrtanu'),
    ('nitish', 'Dr. Nitish Gupta', 'Pulmonologist', 'Niramaya Care Centre', 'Agra', ''),
    ('neha', 'Dr. Neha Jha', 'Gynaecologist', 'Maa Bhagwati Nursing Home', 'Darbhanga', ''),
    ('tanmay', 'Dr. Tanmay Datey', 'Spine surgeon', 'Datey Orthopaedic and Spine Hospital', 'Amravati', ''),
    ('tanima', 'Dr. Tanima Shukla', 'Gynaecologist', '', 'Lucknow', 'dr_tanimas_clinic'),
    ('vaibhav', 'Dr. Vaibhav Krishna', 'Pulmonologist', 'Vinayak Super Speciality Hospital', 'Prayagraj', ''),
    ('alka', 'Dr. Alka Sony Chaudhary', 'Gynaecologist', 'Star Hospital', 'Siwan', 'dr_alkasonychaudhary_siwan'),
    ('madhuresh', 'Dr. Madhuresh Kumar', 'Orthopaedic surgeon', 'New Star Ortho & Maternity Center', 'Siwan', 'dr.madhuresh_kumar_siwan'),
    ('lubna', 'Dr. Lubna Kamal', 'Homeopath, kidney care', '', 'Lucknow', ''),
    ('pal', 'Dr. Arvind Kumar Pal', 'Dental and maxillofacial surgeon', 'Swastik Health Care', 'Banda', ''),
    ('priyanka', 'Dr. Priyanka Pal', 'ENT specialist', 'Swastik Health Care', 'Banda', ''),
    ('harshit', 'Dr. Harshit Singh', 'Gynaecologist', '', 'Darbhanga', ''),
    ('shubhada', 'Dr. Shubhada Singh', 'Gynaecologist', 'Matulya Hospital', 'Padrauna', ''),
    ('umesh', 'Dr. Umesh P. Kanade', 'Orthopaedic and spine surgeon', '', 'Nanded', ''),
    ('smriti', 'Dr. Smriti Singh', 'Gynaecologist', 'Kashtaharni Multispeciality Hospital', 'Munger', ''),
    ('asad', 'Dr. Asad Akram', 'Orthopaedic surgeon', 'Unity Hospital', 'Purnia', ''),
]
MORE = [  # current clients without a photo: name, line, city
    ('Dr. A. K. Singh', 'Orthopaedic surgeon, K.C. Hospital', 'Lucknow'), ('Dr. Aashia Rumman', 'Gynaecologist, Unity Hospital', 'Purnia'),
    ('Dr. Saurabh Rai', 'Orthopaedic surgeon, NuLife Hospital', 'Ballia'), ('Dr. Anjali Suman', 'Gynaecologist, National Hospital', 'Nawada'),
    ('Dr. Jyoti Tyagi', 'Dentist, Chaitanya Dental Clinic', 'Ghaziabad'), ('Adri Devi Memorial Hospital', 'Multispeciality hospital', 'Dehri-on-Sone'),
    ('Prakash Multispeciality Hospital', 'Ramnagar, Varanasi', 'Varanasi'),
]
CITIES = ['Varanasi', 'Lucknow', 'Meerut', 'Delhi', 'Greater Noida', 'Ghaziabad', 'Agra', 'Prayagraj', 'Mau', 'Ballia', 'Banda', 'Padrauna', 'Siwan', 'Darbhanga', 'Purnia', 'Munger', 'Nawada', 'Dehri-on-Sone', 'Amravati', 'Nanded']
REELS = [  # video, thumbnail in media/thumb, title, line. Only films with the real doctor on screen.
    ('devyani-iui', 'devyani-iui', 'Dr. Devyani Mukherjee', 'IUI or IVF: what is the real difference?'),
    ('manisha-rating', 'manisha-rating', 'Dr. Manisha Chaudhary', 'A gynaecologist rates period products'),
    ('alka-chai', 'alka-chai', 'Dr. Alka Sony Chaudhary', 'Tea during pregnancy?'),
    ('tanu-asherman', 'tanu-asherman', 'Dr. Tanu Sharma', "Asherman's syndrome, in plain words"),
    ('garima', 'garima-date', 'Dr. Garima Singh', 'How is a delivery date worked out?'),
    ('neetu-camp', 'neetu-dental', 'Dr. Neetu Pal', 'A free dental check-up camp'),
    ('tanima', 'tanima-healing', 'Dr. Tanima Shukla', 'Healing after a caesarean'),
    ('alka2', 'alka-karwa', 'Dr. Alka Sony Chaudhary', 'Karwa Chauth on duty'),
]
VOICES = [  # doctors on working with us: video (its thumbnail has the same name in media/thumb), name, line, their words as captioned in the film
    ('review-alka', 'Dr. Alka Sony Chaudhary', 'Gynaecologist, Siwan', 'I thought I did not need digital marketing. Thankfully, I was proven wrong.'),
    ('review-harshit', 'Dr. Harshit Singh', 'Gynaecologist, Darbhanga', 'They understand what we need, and they deliver it on time.'),
    ('review-manisha', 'Dr. Manisha Chaudhary', 'Gynaecologist, Meerut', 'The team is really supportive, and has helped us to increase our reach.'),
]
CHART = [
    ('Only doctors', 'We do not market restaurants or showrooms. Every person here works on healthcare, every day.'),
    ('Inside NMC rules', "Every post is planned as patient education and checked against the NMC's October 2026 guidelines. No “best doctor” claims, no patient testimonials."),
    ('Nothing without your yes', 'You approve each script, reel and post before it goes live. Your name, your decision.'),
    ('In your patients’ language', 'Hindi, Hinglish or English, in words an ordinary family understands.'),
    ('One team in one office, start to finish', 'Research, scripts, editing, animation, design and Google, all from Varanasi.'),
    ('A monthly report with views, calls and direction requests', 'You see what we did and what changed, every month.'),
]
STEPS = [
    ('Say hello', 'Send one WhatsApp message with your speciality and your city.'),
    ('See where you stand', 'We review your Google profile and Instagram, and tell you clearly what is missing.'),
    ('Approve your month', 'Your content calendar arrives before the month begins. Change anything you like.'),
    ('Go back to your patients', 'We write, edit, post, reply and report. You record for a few minutes on your phone.'),
]
FAQ = [
    ('What does Karunya Digital do for a doctor?', "Three things: social media management (scripts, editing, posting and replies), SEO management (your Google Business Profile and pages for your clinic's name and services) and website management. You get one clear report every month."),
    ('Is my marketing safe under the NMC 2026 guidelines?', "Every post is planned as patient education and checked against the NMC's Guidelines on Ethical Advertising and Public Communication (October 2026). No patient testimonials, no before and after photos, no “best doctor” claims and no discount offers. Nothing goes live without your approval. <a href=\"blog-nmc-new-guidelines-doctors-social-media.html\">Read the NMC rules in plain words</a>."),
    ("I'm not comfortable on camera. Can you still help?", 'Yes. We write the script and guide you on what to say, where to stand and which light to use, so most doctors record on their own phone. If you prefer not to appear, voiceover and motion-graphic videos work too.'),
    ('How much of my time does it take every month?', 'One call to start. After that you approve the monthly calendar and give a little time for recording. Scripts, editing, captions, posting, Google updates and reports are handled by our team.'),
    ('Do I need to be in Varanasi to work with you?', 'No. Our office is on Taktakpur Road, Varanasi, and we work with doctors in Meerut, Lucknow, Prayagraj, Agra, Greater Noida, Delhi, Bihar, Maharashtra and other places over WhatsApp and calls. <a href="blog-remote-vs-local-digital-marketing-agency-for-doctors.html">Remote or local agency: how to choose</a>.'),
    ('Can you promise the first rank on Google?', 'No, and nobody honestly can. We keep your profile, posts and pages complete and up to date, and show you the views, calls and direction requests every month.'),
]
FOOT = {
    'Specialities': [('gynae', 'Gynaecology'), ('ivf', 'IVF and fertility'), ('ortho', 'Orthopaedics and spine'), ('dental', 'Dental')],
    'Services': [('instagram-reels-for-doctors', 'Instagram Reels for doctors'), ('google-business-profile-management-for-doctors', 'Google Business Profile'), ('seo-services-for-doctors', 'SEO for doctors'), ('services', 'All services'), ('work', 'Work'), ('about', 'About'), ('blog', 'Blog'), ('contact', 'Contact')],
    'Cities': [(f'healthcare-marketing-agency-{c.lower()}', c) for c in ('Varanasi', 'Lucknow', 'Prayagraj', 'Meerut', 'Patna', 'Gorakhpur')],
}

WA_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3-.4-4.300-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.2-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.200c0 1.300.9 2.500 1.100 2.700s1.900 2.900 4.600 4c1.700.7 2.400.8 3.200.7.5-.1 1.500-.6 1.700-1.200s.2-1.100.2-1.200-.300-.200-.500-.300z"/></svg>'
wa = lambda label, cls='btn wa': f'<a class="{cls}" href="{WA}">{WA_ICON}{label}</a>'

# file, client, city, state, address. 'live' is a running site, 'built' is finished but not public yet, 'concept' is a design only
SITES = [
    ('nurture-smile', 'Nurture Smile Dental & Implant Clinic', 'Greater Noida', 'live', 'https://nurturesmile.in'),
    ('sangeeta-hospital', 'Sangeeta Hospital', 'Meerut', 'live', 'https://sangeetahospitalmeerut.com'),
    ('devyani-mukherjee', 'Dr. Devyani Mukherjee', 'Delhi', 'built', ''),
    ('alka-chaudhary', 'Dr. Alka Sony Chaudhary', 'Siwan', 'concept', ''),
    ('shubhada-singh', 'Dr. Shubhada Singh', 'Padrauna', 'concept', ''),
    ('saurabh-rai', 'Dr. Saurabh Rai', 'Ballia', 'concept', ''),
    ('vaibhav-krishna', 'Dr. Vaibhav Krishna', 'Prayagraj', 'concept', ''),
    ('tanu-sharma', 'Dr. Tanu Sharma', 'Meerut', 'concept', ''),
    ('raman-jindal', 'Dr. Raman Jindal', 'Meerut', 'concept', ''),
    ('neha-jha', 'Dr. Neha Jha', 'Darbhanga', 'concept', ''),
    ('tanmay-datey', 'Dr. Tanmay Datey', 'Amravati', 'concept', ''),
    ('manisha-chaudhary', 'Dr. Manisha Chaudhary', 'Meerut', 'concept', ''),
    ('umesh-kanade', 'Dr. Umesh P. Kanade', 'Nanded', 'concept', ''),
    ('garima-singh', 'Dr. Garima Singh', 'Varanasi', 'concept', ''),
    ('swastik-health-care', 'Swastik Health Care', 'Banda', 'concept', ''),
    ('harshit-singh', 'Dr. Harshit Singh', 'Darbhanga', 'concept', ''),
    ('pk-verma', 'Dr. P. K. Verma', 'Mau', 'concept', ''),
    ('asad-akram', 'Dr. Asad Akram', 'Purnia', 'concept', ''),
    ('lubna-kamal', 'Dr. Lubna Kamal', 'Lucknow', 'concept', ''),
    ('nitish-gupta', 'Dr. Nitish Gupta', 'Agra', 'concept', ''),
    ('jyoti-tyagi', 'Dr. Jyoti Tyagi', 'Ghaziabad', 'concept', ''),
    ('prakash-hospital', 'Prakash Multispeciality Hospital', 'Ramnagar, Varanasi', 'concept', ''),
    ('rishabh-jaiswal', 'Dr. Rishabh Jaiswal', 'Lucknow', 'concept', ''),
    ('smriti-singh', 'Dr. Smriti Singh', 'Munger', 'concept', ''),
    ('madhuresh-kumar', 'Dr. Madhuresh Kumar', 'Siwan', 'concept', ''),
    ('tanima-shukla', 'Dr. Tanima Shukla', 'Lucknow', 'concept', ''),
    ('adri-devi', 'Adri Devi Memorial Hospital', 'Dehri-on-Sone', 'concept', ''),
    ('unity-hospital', 'Unity Hospital', 'Purnia', 'concept', ''),
    ('ak-singh', 'Dr. A. K. Singh', 'Lucknow', 'concept', ''),
    ('navdeep-hospital', 'Navdeep Hospital', '', 'concept', ''),
    ('national-hospital', 'National Hospital', 'Nawada', 'concept', ''),
    ('deepankar-mishra', 'Dr. Deepankar Mishra', 'Lucknow', 'concept', ''),
]


def beat(n, id_, tone, title, body):
    # Phones show the body in two turns under one heading; wider screens show both at once
    cut = next((body.index(x, 1) for x in ('<ul', '<p class="lead">So') if x in body[1:]), None)
    if cut: body = f'<div class="swap"><div>{body[:cut]}</div><div>{body[cut:]}</div></div>'
    return f'''<section class="beat {tone}" id="{id_}" data-scene="{n}" aria-labelledby="h-{id_}"><div class="pin"><div class="say">
<h2 id="h-{id_}">{title}</h2>
{body}
</div></div></section>'''

ul = lambda items: '<ul class="ticks">' + ''.join(f'<li>{i}</li>' for i in items) + '</ul>'

def tape(words, cls=''):
    # A moving band of words between sections; decoration only
    return f'<div class="tape{cls}" aria-hidden="true"><div>' + ''.join(f'<span>{w}</span><i></i>' for w in words) * 6 + '</div></div>'

TAPE1, TAPE2 = tape(['Reels', 'Google', 'Websites', 'Only for doctors']), tape(['You heal', 'We get you seen'], ' back')

def page():
    # The guide links under the footer come from the live site's own build, so new guides appear here too
    guides = re.search(r'<div class="wrap f-guides">.*?</div>', (HERE.parent / 'site/privacy.html').read_text(), re.S)[0]
    sites_made = ''.join(f'''<li><img src="img/sites/{f}.webp" srcset="img/sites/{f}-m.webp 880w, img/sites/{f}.webp 1920w" sizes="(max-width:859px) 92vw, 46vw" alt="Home page of the {e(n)} website" loading="lazy" width="1920" height="1333"><h3>{e(n)}</h3><p>{c}. {f'<a href="{u}">Visit the live site</a>' if u else 'Built by us'}</p></li>''' for f, n, c, k, u in SITES if k != 'concept')
    sites_ideas = ''.join(f'''<li class="idea"><img src="img/sites/{f}.webp" alt="Website design concept for {e(n)}" loading="lazy" width="880" height="611"><h3>{e(n)}</h3><p>{c + ', design concept' if c else 'Design concept'}</p></li>''' for f, n, c, k, u in SITES if k == 'concept')
    place = lambda q, h, c: f'{q}<br>{e(h) + ", " if h else ""}{c}'
    doctors = ''.join(f'''<li class="doc"><figure><img src="media/dr/{p}.jpg" alt="{n}, {q} in {c}" loading="lazy" width="600" height="750"></figure>
<h3>{n}</h3><p>{place(q, h, c)}</p>{f'<a href="https://www.instagram.com/{i}/">See on Instagram<span class="sr"> for {n}</span></a>' if i else ''}</li>''' for p, n, q, h, c, i in DOCTORS)
    voices = ''.join(f'''<li class="reel"><button type="button" data-video="media/{v}.mp4" aria-label="Play: {e(n)} on working with Karunya Digital"><img src="media/thumb/{v}.jpg" alt="" loading="lazy" width="540" height="960"><span class="play" aria-hidden="true"></span></button>
<blockquote>“{e(q)}”</blockquote><h3>{e(n)}</h3><p>{e(l)}</p></li>''' for v, n, l, q in VOICES)
    reels = ''.join(f'''<li class="reel"><button type="button" data-video="media/{v}.mp4" aria-label="Play: {e(n)}, {e(l)}"><img src="media/thumb/{p}.jpg" alt="" loading="lazy" width="540" height="960"><span class="play" aria-hidden="true"></span></button>
<h3>{n}</h3><p>{l}</p></li>''' for v, p, n, l in REELS)
    slug = lambda c: 'city-' + c.lower().replace(' ', '-')
    here = {c: [(p, n, f'{q}, {e(h)}' if h else q) for p, n, q, h, k, _ in DOCTORS if k == c] + [(None, n, l) for n, l, k in MORE if k == c] for c in CITIES}
    assert all(here.values()) and {d[4] for d in DOCTORS} | {m[2] for m in MORE} == set(CITIES)
    tabs = ''.join(f'<button type="button" role="tab" id="t-{slug(c)}" aria-controls="{slug(c)}" aria-selected="{str(i == 0).lower()}" tabindex="{0 if i == 0 else -1}">{c}<b>{len(here[c])}<span class="sr"> clients</span></b></button>' for i, c in enumerate(CITIES))
    panels = ''.join(f'<div class="cpanel" role="tabpanel" id="{slug(c)}" aria-labelledby="t-{slug(c)}"{"" if i == 0 else " hidden"}><h3>{c}</h3><ul>' + ''.join((f'<li><img src="media/dr/{p}.jpg" alt="" loading="lazy" width="96" height="120">' if p else '<li class="nopic">') + f'<div><b>{n}</b><span>{l}</span></div></li>' for p, n, l in here[c]) + '</ul>' + (f'<a class="more" href="healthcare-marketing-agency-{c.lower()}.html">Healthcare marketing in {c}</a>' if (HERE.parent / f'site/healthcare-marketing-agency-{c.lower()}.html').exists() else '') + '</div>' for i, c in enumerate(CITIES))
    chart = ''.join(f'<li style="--n:{i}"><h3>{a}</h3><p>{b}</p></li>' for i, (a, b) in enumerate(CHART))
    steps = ''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a, b in STEPS)
    faq = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in FAQ)
    foot = ''.join(f'<nav aria-label="{t}"' + (' id="specialties"' if t == 'Specialities' else '') + f'><h3>{t}</h3>' + ''.join(f'<a href="{h}.html">{l}</a>' for h, l in ls) + '</nav>' for t, ls in FOOT.items())
    # Phones get one still picture a scene (next/phone-stills.js renders them); only the first two load with the page
    rooms = json.loads((HERE / 'img/phone/rooms.json').read_text())
    shots = ''.join(f'<img {"src" if i < 2 else "data-src"}="img/phone/{n}.webp" data-b="{rooms[n]}" alt="" width="780" height="1180"' + (' fetchpriority="high"' if i == 1 else '') + '>' for i, n in enumerate(['s0', 's0v', 's1', 's2', 's3', 's4', 's5', 's6']))
    old = (HERE.parent / 'site/index.html').read_text()
    ld = [x for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', old, re.S) if 'FAQPage' not in x]
    ld.append(json.dumps({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': re.sub(r' <a .*', '', a)}} for q, a in FAQ]}, ensure_ascii=False))
    ld = '\n'.join(f'<script type="application/ld+json">{x}</script>' for x in ld)
    # Same title and description that Google already knows
    title, desc = re.search('<title>(.*?)</title>', old)[1], re.search('<meta name="description" content="(.*?)">', old)[1]
    return f'''<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<title>{title}</title>
<meta name="claude:search" content="Website for Karunya Digital, a social media and SEO agency for doctors. A full-screen 3D story follows an invisible doctor who becomes visible to a whole city as you scroll, then shows client doctors, reels, reasons to choose the agency and questions. Blue, sky and lime toy-like 3D look.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{desc}">
<meta name="theme-color" content="#0251B0">
<link rel="canonical" href="{LIVE}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:type" content="website"><meta property="og:url" content="{LIVE}">
<meta property="og:image" content="{LIVE}assets/og-karunya.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:site_name" content="Karunya Digital"><meta property="og:locale" content="en_IN"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="preload" href="fonts/Waylimo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/next.css">
{ld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div id="shots" aria-hidden="true">{shots}</div><canvas id="stage" aria-hidden="true"></canvas><div id="veil" aria-hidden="true"></div>
<header id="top" class="bar">
<a class="logo" href="#main" aria-label="Karunya Digital, back to top"><img class="lw" src="assets/logo-white.png" alt="" width="120" height="38"><img class="ln" src="assets/logo-navy.png" alt="" width="120" height="38"></a>
<nav id="menu" aria-label="Main"><a href="#social">Social media</a><a href="#seo">SEO</a><a href="#website">Website</a><a href="#doctors">Doctors</a><a href="#why">Why us</a></nav>
<span class="meter" aria-hidden="true"><svg viewBox="0 0 48 32" width="42" height="28"><path id="lid" d="M3 16Q24 16 45 16Q24 16 3 16Z"/><circle id="iris" cx="24" cy="16" r="0"/></svg><b id="pct">0%</b></span>
<a class="btn" href="audit.html">Free check</a>
<button id="menuBtn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
</header>
<main id="main">
<div id="story">
<section class="beat hero light" data-scene="0"><div class="pin"><div class="say">
<h1><span class="kick">Healthcare marketing agency in Varanasi</span> Your city can’t see you yet.</h1>
<p class="lead"><span>Social media, SEO and websites, only for doctors.</span> <span>We edit your reels, run your pages and look after your website, so people know your name.</span></p>
<div class="acts"><a class="btn" href="audit.html">Get a free check</a>{wa('WhatsApp us')}</div>
<div class="dial"><label for="vis">Drag to be seen</label><output id="visOut" for="vis">0% visible</output><input id="vis" type="range" min="0" max="100" value="0"></div>
</div></div></section>
{beat(1, 'search', 'light', '11:40 pm. Someone near you needs a doctor.', '<p class="lead">They pick up a phone and search. Three clinics come up. You have treated this city for years, but your profile has no photos, no videos and no replies.</p><p class="lead">So they never learn your name.</p>')}
{beat(2, 'social', 'light', 'First, they see you.', '<p class="lead">Social media management. We run your Instagram, Facebook and YouTube from the first idea to the last reply.</p>' + ul(['Topics from questions patients really ask', 'Scripts in Hindi, Hinglish or English', 'Posting, captions and replies', 'One calendar and one WhatsApp group for approvals']) + '<p class="note">The reels around the doctor are our real client work. <a href="instagram-reels-for-doctors.html">How we make reels for doctors</a></p>')}
{beat(3, 'editing', 'dark', 'Then they stop scrolling.', '<p class="lead">You record a few minutes on your phone. Our editors turn it into a reel people finish. On screen: Dr. Devyani Mukherjee’s raw clip, and the same seconds after our edit.</p>' + ul(['A hook in the first three seconds', 'Clean colour, captions and sound', 'Motion graphics made in-house', 'Your own colours, covers and thumbnails']))}
{beat(4, 'seo', 'dark', 'Then they search for you.', '<p class="lead">SEO management. When someone in your city looks for a doctor, your profile should answer every question they have.</p>' + ul(['Google Business Profile: services, timings, photos', 'Google posts every week', 'Review replies in your tone', 'Pages written for what patients search']) + '<p class="note">We never promise a rank. You see views, calls and direction requests every month. More on <a href="seo-services-for-doctors.html">SEO for doctors</a> and <a href="google-business-profile-management-for-doctors.html">Google Business Profile</a>.</p>')}
{beat(5, 'website', 'dark', 'Then they walk into your website.', '<p class="lead">Website management. A clinic that stays open all night: your doctors, timings, treatments and a clear way to call.</p>' + ul(['Fast on a phone', 'Kept up to date by us', 'Health guides your patients can trust']) + '<p class="note">On screen: <a href="https://nurturesmile.in">Nurture Smile</a> in Greater Noida and <a href="https://sangeetahospitalmeerut.com">Sangeeta Hospital</a> in Meerut. <a href="services.html">All our services</a></p>')}
{beat(6, 'famous', 'dark', 'And the whole city knows your name.', '<dl class="nums"><div><dt>views of our doctors on Instagram and Google</dt><dd>3.35 crore+</dd></div><div><dt>patients called or asked for directions on Google</dt><dd>52,000+</dd></div><div><dt>reels crossed 1 lakh views</dt><dd>44</dd></div><div><dt>doctors and hospitals work with us</dt><dd>50+</dd></div></dl>')}
</div>
{TAPE1}
<section class="doctors" id="doctors" aria-labelledby="h-doctors"><div class="wrap head"><h2 id="h-doctors">The doctors you can already see</h2><p>{len(DOCTORS)} of the doctors we work with. The row moves by itself; touch it to stop and look.</p><p class="tags">By speciality: <a href="gynae.html">Gynaecology</a><a href="ivf.html">IVF and fertility</a><a href="ortho.html">Orthopaedics</a><a href="dental.html">Dental</a></p></div>
<ul class="rail auto" tabindex="0" aria-label="Doctors we work with">{doctors}</ul>
<div class="wrap railnav"><button type="button" data-rail="-1" aria-label="Previous doctors">‹</button><button type="button" data-rail="1" aria-label="More doctors">›</button><button type="button" class="hold" data-hold aria-pressed="false">Pause</button></div>
<div class="wrap cities"><h3 id="h-cities">Tap a city to see who we work with there</h3><div class="ctabs" role="tablist" aria-labelledby="h-cities">{tabs}</div>{panels}</div></section>

<section class="work" id="work" aria-labelledby="h-work"><div class="wrap head"><h2 id="h-work">Press play. This is our editing.</h2><p>Real doctors, real reels. No two are edited the same way.</p></div>
<ul class="rail auto" tabindex="0" aria-label="Reels">{reels}</ul>
<div class="wrap railnav"><button type="button" data-rail="-1" aria-label="Previous reels">‹</button><button type="button" data-rail="1" aria-label="More reels">›</button><button type="button" class="hold" data-hold aria-pressed="false">Pause</button><a class="more" href="work.html">See all our work for doctors</a></div></section>

<section class="sites" id="sites" aria-labelledby="h-sites"><div class="wrap head"><h2 id="h-sites">No two clinics look alike. Their websites don’t either.</h2><p>Websites we have made, and design concepts we drew for our other clients.</p></div>
<ul class="wrap made">{sites_made}</ul>
<div class="wrap"><h3 id="h-concepts">Design concepts</h3><p>First ideas for a home page. These sites have not been built yet.</p></div>
<ul class="rail auto" tabindex="0" aria-labelledby="h-concepts">{sites_ideas}</ul>
<div class="wrap railnav"><button type="button" data-rail="-1" aria-label="Previous designs">‹</button><button type="button" data-rail="1" aria-label="More designs">›</button><button type="button" class="hold" data-hold aria-pressed="false">Pause</button></div></section>

{TAPE2}
<section class="why" id="why" aria-labelledby="h-why"><div class="wrap"><h2 id="h-why">Why doctors choose us. How far down can you read?</h2>
<ol class="chart">{chart}</ol></div></section>

<section class="voice" id="reviews" aria-labelledby="h-voice"><div class="wrap"><h2 id="h-voice">Doctors, on working with us</h2><p class="lead">Three doctors we work with, in their own words. Tap a film to hear them.</p></div>
<ul class="voices" tabindex="0" aria-labelledby="h-voice">{voices}</ul>
<div class="wrap"><div class="founder"><img src="media/founder.webp" alt="Bhanu Pratap Rai" loading="lazy" width="96" height="96"><p><b>Bhanu Pratap Rai</b> started Karunya Digital in Varanasi to help doctors reach the patients who need them, honestly. Karunya means compassion. He shares lessons for doctors on <a href="https://www.instagram.com/bhanuhelpsdoctors/">@bhanuhelpsdoctors</a>.</p></div></div></section>

<section class="start" id="start" aria-labelledby="h-start"><div class="wrap"><h2 id="h-start">Four steps to being seen</h2><ol class="steps">{steps}</ol></div></section>

<section class="faq" id="faq" aria-labelledby="h-faq"><div class="wrap two"><h2 id="h-faq">Questions doctors ask us first</h2><div>{faq}</div></div></section>

<section class="final light" id="final" data-final aria-labelledby="h-final"><img class="fin" src="img/phone/s7.webp" alt="" loading="lazy" width="780" height="1180"><div class="say"><h2 id="h-final">Ready to be seen, doctor?</h2><p class="lead">Send one message. We will show you what your city sees today, and what it could see next.</p>
<div class="acts">{wa('WhatsApp +91 63864 92334')}<a class="btn" href="audit.html">Get a free check</a></div><p class="note">Or call <a href="tel:+917317659337">+91 73176 59337</a>, Monday to Saturday, 10 am to 7 pm.</p></div></section>
</main>
<footer><div class="wrap cols"><div class="addr"><img src="assets/logo-white.png" alt="Karunya Digital" width="150" height="47" loading="lazy"><p>You heal. We get you seen.</p><address>Taktakpur Road, Near Mahavir Mandir,<br>Varanasi, Uttar Pradesh 221001</address><p><a href="https://www.instagram.com/karunyadigital/">Instagram</a> <a href="https://www.facebook.com/karunyadigital">Facebook</a></p></div>{foot}</div>
{guides}
<p class="wrap legal">© 2026 Karunya Digital <a href="privacy.html">Privacy</a> <a href="terms.html">Terms</a></p></footer>
<dialog id="player" aria-label="Video"><video controls playsinline></video><button type="button" id="close">Close</button></dialog>
<script type="module" src="js/page.js"></script>
</body>
</html>
'''

out = page()
(HERE / 'js/clients.js').write_text('// Written by build.py: photo, name and city for the hoardings in the 3D city.\nexport const CLIENTS = ' + json.dumps([[p, n, c] for p, n, q, h, c, i in DOCTORS], ensure_ascii=False) + ';\n')
(HERE / 'index.html').write_text(out)

def assemble(site, out_dir, home):
    """Writes the new site into out_dir from the pages in site. Both can be the same folder."""
    import inner
    pages = {f.name: inner.convert(f.stem, f.read_text()) for f in site.glob('*.html') if f.name not in inner.SKIP} | {'index.html': home}
    for name, html in pages.items(): (out_dir / name).write_text(html)
    text = '\n'.join(pages.values()) + (site / 'js/main.js').read_text()
    used = set(re.findall(r'(?:src|href|data-video|data-poster|poster|srcset)="((?:media|assets|fonts|css|js|img)/[^" ]+)', text)) | set(re.findall(r'(img/sites/[\w-]+\.webp)', text))
    used |= {'fonts/Waylimo.woff2'} | {f'fonts/figtree-latin-{w}-normal.woff2' for w in (400, 500, 700)}
    used |= {str(p.relative_to(HERE)) for d in ('js', 'img/hero', 'img/phone', 'media/loops', 'media/dr') for p in (HERE / d).rglob('*') if p.is_file()}
    used |= {'assets/k-lime.png', 'img/poster.jpg', 'img/poster-m.webp', 'img/site-nurture.jpg', 'img/site-sangeeta.jpg', 'media/before-after.mp4', 'media/before-after.jpg'}
    for f in sorted(used):
        src, to = next((b / f for b in (HERE, site) if (b / f).exists()), None), out_dir / f
        if not src: raise SystemExit(f'missing file: {f}')
        to.parent.mkdir(parents=True, exist_ok=True)
        if not (to.exists() and to.resolve() == src.resolve()): shutil.copyfile(src.resolve(), to)
    print(len(pages), 'pages and', len(used), 'files in', out_dir.name)


SITE = HERE.parent / 'site'
if '--preview' in sys.argv:
    shutil.rmtree(HERE / 'dist', ignore_errors=True); (HERE / 'dist').mkdir(); assemble(SITE, HERE / 'dist', out)
if '--live' in sys.argv: assemble(SITE, SITE, out)
