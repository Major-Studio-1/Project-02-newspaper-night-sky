"""The exhibition (exhibit.html): the scenes of its loop, as data for the page.

The exhibition is Home's sky moved by a clock instead of a thumb (5 December 2026): a wall shows a label and a picture
side by side, and a round goes down the same ladder as Home does: what this is, the sky in its three arrangements, one
story, its page, its thread, a finding, and one more finding in the Telescope. Nine scenes.

Nothing is written for the wall alone. Every sentence on the label is one the site already says, read here from where
the site says it, so the two cannot differ and a new data release changes both:

  - Home's first screen and its parts: from the Home page as the build has just filled it (home_parts.py, home.html);
  - the three arrangements: home_parts.WAYS;
  - a finding's kind, title and sentence: findings_parts.SKY, the findings as views of the sky;
  - the thread's sentence: its standfirst on the Threads page (stories.json, "one"); its stories by the names their
    stars have in the sky;
  - the project's name and its source: the footer every page has (site_parts.footer);
  - the music's sentence: Listen's own, over its Music tab (radio.html).

What is not on a wall, and why (the owner, 4 and 5 December 2026):
  - nothing about wrong or thin data: the findings on misreadings and on thin years stay on the site;
  - no finding that the sky itself does not show: the embargo and the election years are read from a chart of shares
    by year, and no arrangement of the stars shows them;
  - no sentence that asks for a hand (a finding's "Press Day by day ..." is left out: the days pass by themselves).

A scene is {id, pic, k, h, s, link, seconds} and what its picture needs:
  pic 'home'   at: the fragment that names the part of Home's sky ('' is the first screen)
  pic 'story'  story, year: a story opened by story.js, its days passing
  pic 'sky'    view: the Telescope's address for the view
  pic 'listen' view: Listen's address for a year's music (the one scene only a sounding exhibition has: 'music')
and, for the label, one of: tiers (the two tiers of evidence), ways (the three arrangements and which is on), steps (a
thread's stories in the order first printed).

scenes() stops the build when a sentence is missing, when one still asks for a hand, when a finding it needs cannot be
told from the others, or when a link names a part Home does not have."""
import html
import re
from urllib.parse import quote

SKY_FROM = 1803     # the four drifting scenes (66 seconds at the exhibition's pace of 40 days a second) play 1803 to 1810: the years in which Home's sky, the most widely printed stories, is full
SECONDS = {'title': 18, 'way': 16, 'story': 30, 'page': 30, 'thread': 30, 'finding': 26, 'year': 26, 'music': 60}
GROUPS = [4, 3, 2]  # what this is · one story, its page, its thread · what comes back
HAND = re.compile(r'\b(press|click|tap|scroll|hover)\b', re.I)


def _one(pattern, text, what):
    found = re.findall(pattern, text, re.S)
    assert len(found) == 1, f'the exhibition reads {what} from the site and found it {len(found)} times'
    return found[0]


def _plain(markup):
    return html.unescape(re.sub(r'<[^>]+>', '', markup)).strip()


def _say(text):
    """A finding's sentence for a wall: without the sentence that asks for a hand."""
    kept = [s for s in re.split(r'(?<=[.!?])\s+', text.strip()) if not HAND.search(s)]
    assert kept, 'nothing is left of a finding\'s sentence without the part that asks for a hand'
    return ' '.join(kept)


def scenes(*, home, findings, ways, thread, story, listen, footer, pages):
    """home: the Home page as filled · findings: findings_parts.SKY · ways: home_parts.WAYS ·
    thread: {'one': its sentence, 'stories': [(name in the sky, day first printed as words)], in that order} ·
    story: {'id', 'year'} of Home's story (home_parts.TOUR_STORY) · listen: the Listen page (radio.html) ·
    footer: site_parts.footer(release) · pages: the site's address."""
    part = lambda ident: _one(r'<section class="blk[^"]*" id="%s".*?</section>' % ident, home, f'the part #{ident}')
    k = lambda sec: _plain(_one(r'<p class="k">(.*?)</p>', sec, 'a part\'s name'))
    s = lambda sec: _plain(_one(r'<p class="s">(.*?)</p>', sec, 'a part\'s sentence'))
    h = lambda sec, ident: _plain(_one(r'<h2 id="%s">(.*?)(?:<span class="by"|</h2>)' % ident, sec, f'the heading #{ident}'))
    sky, one, line, find = part('the-sky'), part('one-story'), part('a-thread'), part('a-finding')
    for ident in ('sky-topic', 'sky-orbit'):
        assert f'id="{ident}"' in home, f'Home has no part #{ident}'
    tiers = [[colour, words] for colour, words in re.findall(r'<span><i style="background:(#[0-9a-fA-F]{6})"></i><span>(.*?)</span></span>', _one(r'<p class="tiers">(.*?)</p>', home, 'the two tiers'))]
    assert len(tiers) == 2, 'Home\'s first screen names two tiers of evidence'

    # The two findings a wall shows, told from the others by what they are, not by their numbers: the one that is Home's
    # story, and the one whose view is the ring of the year with a single search over all the years.
    is_story = [f for f in findings if f'story={quote(story["id"])}' in f['view'] and 'printing=' not in f['view']]
    is_year = [f for f in findings if 'view=orbit' in f['view'] and 'q=' in f['view'] and '%20vs%20' not in f['view'] and 'years=all' in f['view']]
    assert len(is_story) == 1 and len(is_year) == 1, f'the exhibition needs one finding that is Home\'s story and one on the ring of the year: {len(is_story)}, {len(is_year)}'
    travels, year = is_story[0], is_year[0]

    names = [w[1] for w in ways]
    out = [{'id': 'title', 'pic': 'home', 'at': '', 'k': '', 'h': _plain(_one(r'<h1 id="hero-title">(.*?)</h1>', home, 'Home\'s title')),
            's': _plain(_one(r'<p class="lede">(.*?)</p>', home, 'Home\'s first sentence')), 'tiers': tiers, 'link': '', 'seconds': SECONDS['title']}]
    for j, (key, name, note, _query, by) in enumerate(ways):
        out.append({'id': 'sky-' + key, 'pic': 'home', 'at': '#' + ('the-sky' if not j else 'sky-' + key), 'k': k(sky), 'h': h(sky, 'blk-sky'), 'by': by, 's': s(sky),
                    'ways': {'names': names, 'on': j, 'cap': note}, 'link': 'index.html#' + ('the-sky' if not j else 'sky-' + key), 'seconds': SECONDS['way']})
    out.append({'id': 'one-story', 'pic': 'home', 'at': '#one-story', 'k': k(one), 'h': h(one, 'blk-story'), 's': s(one), 'link': 'index.html#one-story', 'seconds': SECONDS['story']})
    out.append({'id': 'its-page', 'pic': 'story', 'story': story['id'], 'year': story['year'], 'k': travels['kind'], 'h': travels['title'], 's': _say(travels['say']),
                'link': f'telescope.html?finding={travels["n"]}', 'seconds': SECONDS['page']})
    # The thread: its own sentence, and its stories by name. (Home's sentence there counts the site's threads; a list of
    # this thread's stories under it would be taken for them: a sentence and the picture beside it count the same things.)
    assert thread['one'] and len(thread['stories']) >= 2, 'the thread of Home\'s story needs its sentence and its stories'
    out.append({'id': 'a-thread', 'pic': 'home', 'at': '#a-thread', 'k': k(line), 'h': h(line, 'blk-thread'), 's': thread['one'],
                'steps': [[title, day] for title, day in thread['stories']], 'link': 'index.html#a-thread', 'seconds': SECONDS['thread']})
    out.append({'id': 'a-finding', 'pic': 'home', 'at': '#a-finding', 'k': k(find), 'h': h(find, 'blk-finding'), 's': s(find), 'link': 'index.html#a-finding', 'seconds': SECONDS['finding']})
    out.append({'id': 'the-year', 'pic': 'sky', 'view': f'telescope.html?exhibit=1&finding={year["n"]}', 'k': year['kind'], 'h': year['title'], 's': _say(year['say']),
                'link': f'telescope.html?finding={year["n"]}', 'seconds': SECONDS['year']})

    assert len(out) == sum(GROUPS), 'the scenes and their three groups'
    for sc in out:
        assert sc['h'] and sc['s'], f'the scene {sc["id"]} has no words'
        assert not HAND.search(sc['s'] + ' ' + sc['h']), f'the scene {sc["id"]} asks for a hand: {sc["s"]!r}'
        if sc['pic'] == 'home' and sc['at']:
            assert f'id="{sc["at"][1:]}"' in home, f'Home has no part {sc["at"]}'
    # The label's fixed lines, in the footer's own words: the project's name, what it is, and where the pages come from.
    name = _plain(_one(r'<div class="foot-brand"><b>(.*?)</b>', footer, 'the project\'s name'))
    about = _plain(_one(r'<div class="foot-brand"><b>.*?</b><span>(.*?)</span>', footer, 'what the project is')).split(', seen')[0]
    source = _one(r'<p class="foot-note">(Source: .*?newspapers) \(', footer, 'the source') + '.'
    # The music, for an exhibition whose sound the staff have turned on: the year of Home's story as Listen plays it, under
    # Listen's own sentence ("Music from the newspapers that survive: every note is an issue or a printing of a story.").
    lede = _plain(_one(r'<p class="lede" id="lede-music"[^>]*>(.*?)</p>', listen, "Listen's sentence on its music"))
    assert ': ' in lede, "Listen's sentence on its music is a heading and a sentence, with a colon between"
    head, rest = lede.split(': ', 1)
    music = {'id': 'music', 'pic': 'listen', 'view': f'radio.html?exhibit=1&tab=music&year={story["year"]}', 'k': _plain(_one(r'<h1>(.*?)</h1>', listen, "Listen's name")),
             'h': head, 's': rest[0].upper() + rest[1:], 'link': f'radio.html?tab=music&year={story["year"]}', 'seconds': SECONDS['music']}
    assert not HAND.search(music['s'] + music['h'])
    # the exhibition shows Listen's picture without its name and controls, and ends its music with the page's own key:
    # the parts it names there (exhibit.html, LOOK and pageGone) must still be Listen's
    for part in ('<div class="head">', 'class="station"', 'id="mcard"', 'id="m-play"', 'id="m-date"', 'id="m-what"', 'id="m-cv"', 'id="touch"', "body.exhibit"):
        assert part in listen, f'the exhibition frames Listen and names a part it no longer has: {part}'
    return {'pages': pages, 'name': name, 'about': about, 'source': source, 'sky': SKY_FROM, 'groups': GROUPS, 'scenes': out, 'music': music}
