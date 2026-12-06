"""Home (index.html), as the owner described it on 1 December 2026: a first screen that stands by itself, then three
blocks (four since 4 December), and the three facts about the source. One sky stays behind the words and changes as the
page is scrolled.

  - The first screen: what the site is in one sentence, the two tiers of evidence with their colours, and one button,
    the tour (on the pages themselves: the sky, one star kept in view through Place, Topic and Orbit, its story, its
    thread), with a plain link to the sky beside it.
  - Three blocks, the full width, in this order: the sky (every story at once), one story (the tour's own, the
    Declaration of Independence), a thread. No numbers on them and no preview pictures. The sky's block is three
    screens of scroll under words that stay: the stars behind take the Telescope's three arrangements in turn, and its
    control (the Telescope's own Place, Topic, Orbit) shows which and chooses one. For the story the sky moves close
    to its towns and lights its printings day by day; for the thread it sets the thread's stories in order.
  - A fourth block since 4 December 2026 (the owner, of the sketch: "按草图做"): a finding, the ladder's fourth rung
    after a printing, a story and a thread. The sky stands back to all forty-one years around the ring of the year and
    shows one finding's stories in gold; the words give its number and lead to it in the Telescope and to all of them.
    Its sentence and its stories come from findings_parts.home_finding(), never from here.
  - The source: what the archive is, how much of it survives and when, and the two kinds of evidence (with how often
    the machine's reading changes a fact).
The six questions, the finding cards, the thread card and the notebook card of before have left Home. Every number is
passed in by the build, never typed here; sky_data() is what the page's sky draws."""
import html
from urllib.parse import quote

import findings_parts

esc = html.escape
WORDS = 'zero one two three four five six seven eight nine ten eleven twelve'.split()

# The story the tour and the second block follow. The build checks that it is a reviewed story told by a thread.
TOUR_STORY = 'group:declaration-of-independence'
TOUR = f'telescope.html?story={quote(TOUR_STORY)}&tour=1'
EAR = 'telescope.html?ear=tour'   # the Audio guide (work/ear.js): its card under the sky of a first visit
# The sky's three arrangements: the Telescope's names for them and its own sentences (LAYOUT_NOTE in work/telescope.html),
# the address that opens the Telescope in each, and the words the block's heading ends with while it is in view
# ("Every story at once / on the map").
WAYS = [
    ('place', 'Place', 'each star sits on the map where its story was first printed in this archive, north up.', 'view=place&angle=front', 'on the map'),
    ('topic', 'Topic', 'each star sits under what its story is about, in a ring of topics.', 'view=topic&angle=front', 'by topic'),
    ('orbit', 'Orbit', 'each star sits at the time of year its story was first printed, the months around the ring.', 'view=orbit&angle=front&lookback=all', 'around the year'),
]
PALETTE = ['rgba(170,182,207,A)', 'rgba(255,233,194,A)']   # matched, reviewed: the Telescope's two colours


def hero(*, reviewed, stories):
    """The first screen's two lines under the sentence: the tiers, and the way in. reviewed: the reviewed stories;
    stories: the stars of the sky, so the two numbers add up to the sky. Each line says how its stories were made (the
    owner, 2 December 2026): AI agents compared every printing of the first with its page scan; the second were matched
    by a fixed rule, shared runs of words in the machine transcriptions, and nobody reviewed them."""
    return ('<p class="tiers"><span><i style="background:#ffe9c2"></i><span><b>' + f'{reviewed:,}' + ' AI-reviewed</b> against the source page scans</span></span>'
            '<span><i style="background:#aab6cf"></i><span><b>' + f'{stories - reviewed:,}' + ' matched by algorithm</b> in the machine transcriptions, not reviewed</span></span></p>'
            f'<p class="cta"><a class="tour" href="{esc(TOUR)}">Take the tour <small>one minute</small></a><a class="open" href="telescope.html">or open the sky</a></p>')
    # The link to the Audio guide stood here from 3 to 4 December 2026. The owner, on a phone: "it does not look clean
    # since many buttons in two styles are there". A visitor who does not see the page reaches the guide by the second
    # link every page begins with (work/site_parts.py); everyone, by the button in the Telescope and the foot of a page.
    # Since 6 December 2026 that link is a door in the header of every page, on the screen: the owner tried the hidden
    # link with VoiceOver on an iPhone, where it stayed hidden above the screen. The first screen keeps its two buttons.


def blocks(*, stories, story, threads, finding, findings):
    """The four blocks. stories: how many stars the sky holds; story: the tour's story (its 'name', 'papers' and 'days');
    threads: how many threads the Threads page has; finding: the finding the last block shows (findings_parts.HOME: its
    number 'n' and Home's sentence 'say'); findings: how many findings there are."""
    n = WORDS[threads].capitalize() if threads < len(WORDS) else str(threads)
    nf = WORDS[findings] if findings < len(WORDS) else str(findings)
    first = WAYS[0]
    ways = ''.join(f'<button type="button" data-way="{k}" data-cap="{esc(note)}" data-open="telescope.html?{esc(q)}" data-by="{esc(by)}" aria-pressed="{"true" if k == first[0] else "false"}">'
                   f'__ICON_{k}__<span class="lbl">{name}</span></button>' for k, name, note, q, by in WAYS)
    stops = ''.join(f'<div class="stop" id="sky-{k}"></div>' for k, *_ in WAYS[1:])
    return (
        # data-scene: what the page's sky shows while this part is in view (work/home.html); the sky's block holds three.
        f'<section class="blk sky3" id="the-sky" data-scene="1" data-steps="{len(WAYS)}" aria-labelledby="blk-sky"><div class="pin"><p class="k">The sky</p>'
        f'<h2 id="blk-sky">Every story at once<span class="by" id="way-by"><span>{esc(first[4])}</span></span></h2>'
        f'<p class="s">{stories:,} stories, each a star. The same stars can be laid out three ways.</p>'
        f'<p class="ways"><span class="seg slide" data-roving id="ways" role="group" aria-label="Arrange the stars by">{ways}</span></p>'
        f'<p class="cap" id="way-cap" aria-live="polite"><b>{first[1]}:</b> {esc(first[2])}</p>'
        f'<p class="go"><a class="more" id="way-open" href="telescope.html?{esc(first[3])}">Open the sky →</a></p></div>{stops}</section>'
        '<section class="blk" id="one-story" data-scene="4" aria-labelledby="blk-story"><p class="k">One story</p><h2 id="blk-story">Watch it travel</h2>'
        f'<p class="s">{esc(story["name"])} reached {story["papers"]} newspapers in {story["days"]} days. Every printing has its page scan.</p>'
        f'<p class="go"><a class="more" href="telescope.html?story={quote(TOUR_STORY)}">Open this story →</a></p></section>'
        '<section class="blk" id="a-thread" data-scene="5" aria-labelledby="blk-thread"><p class="k">A thread</p><h2 id="blk-thread">Follow what came next</h2>'
        f'<p class="s">{n} threads each follow one affair from story to story, in the order the papers printed them.</p>'
        f'<p class="go"><a class="more" href="stories.html">Read a thread →</a><span class="or">or</span><a class="way" href="{esc(TOUR)}">take the tour</a></p></section>'
        # The fourth rung: what shows only when the stories stand together. One finding, in the sky's own picture.
        '<section class="blk" id="a-finding" data-scene="6" aria-labelledby="blk-finding"><p class="k">A finding</p><h2 id="blk-finding">See what comes back</h2>'
        f'<p class="s">Some things show only when thousands of stories stand together. {esc(finding["say"])}</p>'
        f'<p class="go"><a class="more" href="telescope.html?finding={finding["n"]}">See it in the sky →</a><span class="or">or</span>'
        f'<a class="way" href="findings.html">read all {nf} findings</a></p></section>')


def sky_data(stars, *, towns, topics, families, prints, thread, finding, size=4500):
    """What Home's sky draws (the page's home-data).

    stars: the Telescope's stars (id, kind, long, first, papers, prints, title, flat, flon, topic, topic2, tconf).
    towns, topics, families: as the Telescope has them. prints: the tour story's printings, [day, lat, lon, town].
    thread: the thread that tells the tour story: its 'name', its chart's 'from' and 'to' (days) and its reviewed
    stories in the 'order' they were first printed. finding: the finding the last block shows (findings_parts.HOME):
    the 'name' its stars go by and their ids, 'stars'.

    The sky is a sample: the stories printed in most newspapers (long-running texts left out, as on the Telescope), in
    the order first printed. Each carries what the Telescope's three arrangements need: the town where it was first
    printed, its topic (with its second topic and how purely it is the first) and its day."""
    sample = sorted((s for s in stars if not s['long']), key=lambda s: (-s['papers'], -s['prints'], s['first']))[:size]
    sample.sort(key=lambda s: s['first'])
    at = {s['id']: k for k, s in enumerate(sample)}
    by = {s['id']: s for s in stars}
    tour = by[TOUR_STORY]
    return {
        'towns': towns, 'palette': PALETTE,
        'sky': {'day': [s['first'] for s in sample], 'lat': [s['flat'] for s in sample], 'lon': [s['flon'] for s in sample], 'papers': [s['papers'] for s in sample],
                'color': [1 if s['kind'] else 0 for s in sample], 'topic': [s['topic'] for s in sample], 'topic2': [s['topic2'] for s in sample],
                'conf': [round(s['tconf'] * 100) for s in sample]},
        'wedges': [t['family'] for t in topics], 'families': [[f['short'], f['tiny']] for f in families],
        'story': {'title': tour['title'], 'prints': prints},
        # each story of the thread: the day first printed, its newspapers, its place in the sample (-1: not in it), and whether it is the tour's
        'thread': {'name': thread['name'], 'from': thread['from'], 'to': thread['to'],
                   'stories': [[by[t]['first'], by[t]['papers'], at.get(t, -1), int(t == TOUR_STORY)] for t in thread['order']]},
        # each story of the finding, in the order first printed: the day, its newspapers, its place in the sample (-1: not in it), and its tier (1: AI-reviewed)
        'finding': {'name': finding['name'],
                    'stories': sorted([by[t]['first'], by[t]['papers'], at.get(t, -1), 1 if by[t]['kind'] else 0] for t in finding['stars'])},
    }


def render(*, years, thin, newspapers, pages, stories, reviewed, reviewed_years, audit):
    """The source: three facts, each with its picture. years: [(year, newspapers, pages)]; thin: the years with too
    little archive (finding 1's rule); stories: the stars of the sky; reviewed: the reviewed stories among them; audit:
    the matched audit's summary."""
    arch = {y: p for y, p, _ in years}
    lows = sorted(thin, key=lambda y: (arch[y], y)); low = arch[lows[0]]; low_years = [y for y in thin if arch[y] == low]
    after = [arch[y] for y in years_range(1800, 1810)]
    chart = findings_parts.bars([arch[y] for y in years_range(1770, 1810)], years_range(1770, 1810),
                                lambda y: findings_parts.GOLD if y in thin else findings_parts.SLATE,
                                lambda y, v: f'{y}: {v} newspapers survive', 20, W=420, H=124, tick_every=10,
                                title='Newspapers that survive, each year, 1770 to 1810')
    tr, raw = audit['transcription'], audit['raw_reviewer_counts']['transcription']
    located = tr['faithful']['count'] + tr['minor_errors']['count'] + tr['major_problem']['count']
    one_in = round(located / raw['major_problem'])
    # The reviewed years as runs (1770–1783 and 1787–1810), not one by one: thirty-eight years read as a list would fill the card.
    runs = []
    for y in sorted(reviewed_years):
        if runs and y == runs[-1][1] + 1:
            runs[-1][1] = y
        else:
            runs.append([y, y])
    parts = [f'{a}–{b}' if b > a else str(a) for a, b in runs]
    ry = parts[0] if len(parts) == 1 else ', '.join(parts[:-1]) + f' and {parts[-1]}'
    facts = [
        ('One surviving archive',
         f'<p class="big"><span><b>{newspapers}</b> newspapers</span><span><b>{pages:,}</b> pages</span><span><b>1770–1810</b></span></p>',
         'The Library of Congress’s scans of the newspapers that survive, gathered for the Smithsonian’s Revolution Crossroads, '
         'each page read by machine. It is what was kept, not everything that was printed.',
         [('Where the pages come from', 'method.html#archive')]),
        ('How much survives, and when', f'<div class="mini">{chart}</div>',
         f'Only {WORDS[low] if low < len(WORDS) else low} newspapers survive for each of {" and ".join(map(str, low_years))}, against {min(after)} to {max(after)} '
         'a year after 1800. A thin year is a gap in the archive, not silence in the towns.',
         [('The finding', 'findings.html#f1')]),
        ('The page, and two readings of it',
         '<p class="misread"><span><i>Printed</i><b>ſtaves</b></span><span><i>Read by the machine</i><b class="wrong">slaves</b></span><span><i>AI-reviewed</i><b class="right">staves</b></span></p>',
         f'{reviewed} stories were reviewed by AI, every printing compared with its page scan, in {ry}. The other {stories - reviewed:,} were matched by '
         f'algorithm, by the wording their printings share in the machine transcriptions, and are not reviewed. The machine’s reading changes a fact in '
         f'about one passage in {WORDS[one_in]}, so the scans have the last word.',
         [('How the matching was tested', 'method.html#checks'), ('What we found wrong in the archive', 'findings.html#archive')]),
    ]
    cells = ''.join(f'<div class="fact"><h3>{esc(h)}</h3>{pic}<p>{esc(text)}</p><p class="links">'
                    + ''.join(f'<a href="{esc(href)}">{esc(t)} →</a>' for t, href in links) + '</p></div>' for h, pic, text, links in facts)
    return ('<section class="source" aria-labelledby="source-title"><div class="head"><p class="k">The source</p>'
            f'<h2 id="source-title">What you are looking at</h2></div><div class="facts3">{cells}</div></section>')


def years_range(a, b):
    return list(range(a, b + 1))
