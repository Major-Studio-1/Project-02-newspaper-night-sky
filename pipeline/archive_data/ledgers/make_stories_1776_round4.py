"""Write ledgers/stories_1776_round4.json: round four of the reviewed stories of 1776, the paragraphs of the London and Halifax
column of June and July 1776.

In June and July 1776 the American papers reprinted, from two Halifax papers of 14 and 28 May, a long column of London news to
19 April and of Halifax news ("By Captain JOSEPH COOK ... we are favored with Two Halifax Papers", the American Gazette's
Extraordinary of 19 June). Round one set the column aside as a whole: "a digest of London and Halifax news, printed in pieces
... several unrelated paragraphs, not one printed item" (matched family R1776-0003). The later reviews and the thin years' sweep
count single paragraphs of runs of news on their own (C-09), and the year's rule admits every single item printed in 9 or more
newspapers, except digests (R-01). The widely printed check of 2 and 3 December 2026
(outputs/story_discovery_all/widely_printed_check/README.md) found the column's paragraphs in 9 to 11 papers each. At the
owner's word of 3 December 2026 ("核读后收录": read the rest of the column on the scans, then admit by the rule), every paragraph
printed by 9 or more papers, counted by its own words, is admitted as a story of its own; the paragraphs in 7 or 8 papers are
not chosen (June and July 1776 are covered by many stories) and are listed with their counts. This ledger adds new groups only;
it adds nothing to earlier rounds' groups (C-15).

Each paragraph was counted over the year's pages, June to September, in both transcriptions (scan_read/count_column.py and the
phrase searches in outputs/story_discovery_all/widely_printed_check/scan_read/), and every printing was compared with its page
scan by AI reviewers on the session's own model (scan_verdicts/ there; merged here from stories_1776_round4_review.json). Copies
of one setting of type filed twice (Dixon and Hunter's Virginia Gazette, No. 1302 and No. 1303; the second copies left the
analysis in v0.11.41, B28) are one printing; a paper that printed a paragraph in two issues has two printings.

Every story alike (the owner's rule of 11 November 2026): each group is described by what kind of text it is and whose account,
in the papers' own words, never as what happened. Excerpts end before the names of private people where they can.

The printings are numbered on from v0.11.46 (S76-353 onwards). Run from the project root with Python 3.12 (needs
outputs/story_discovery_1776/search_pages.json, made by work/year_search_pages.py 1776 outputs/story_discovery_1776/search_pages.json
--printed-dates):
    python work/archive_data/ledgers/make_stories_1776_round4.py [--table] [--dry] [--base 0.11.46 --target 0.11.47]
"""
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from make_stories_1799_round2 import item_start, cut_excerpt   # the latest rounds' excerpt functions, unchanged

PROJECT = HERE.parents[2]
YEAR = '1776'
D = PROJECT/'outputs/story_discovery_1776'
PAGES = D/'search_pages.json'
REVIEW = HERE/'stories_1776_round4_review.json'
OUT = HERE/'stories_1776_round4.json'
BASE, TARGET = '0.11.46', '0.11.47'
DATA_RELEASE = '0.11.46'
RELEASE = PROJECT/f'outputs/data_foundation/v{DATA_RELEASE}'
RECORDED = '2026-12-03'
PREFIX, FIRST = 'S76', 353
REVX, CA = 'RevX_OCR_text', 'ca_ocr_text'

PEP, VGB, VGA, PP, PG, PL, PJ = 'sn83025894', 'sn84024742', 'sn84024739', 'sn83021126', 'sn84026371', 'sn83025898', 'sn85047530'
FJ, NYP, NEC, NYG, AG = 'sn83025583', 'sn83030135', 'sn83020482', 'sn83030493', 'sn83020494'
PAPER = {PEP: 'The Pennsylvania Evening Post', VGB: "Purdie's Virginia Gazette", VGA: "Dixon and Hunter's Virginia Gazette",
         PP: "Dunlap's Pennsylvania Packet", PG: 'The Pennsylvania Gazette', PL: 'The Pennsylvania Ledger', PJ: 'The Pennsylvania Journal',
         FJ: "The Freeman's Journal", NYP: 'The New-York Packet', NEC: 'The New-England Chronicle', NYG: 'The New-York Gazette',
         AG: 'The American Gazette'}
k = lambda paper, date, page, ed=1: f'{paper}|1776-{date}|{ed}|{page}'
NOT_PRINTINGS = {}
FROM_HALIFAX = 'as the London papers gave it and the American papers reprinted it in June and July 1776 from Halifax papers of May'


def releases():
    base, target = BASE, TARGET
    if '--base' in sys.argv:
        base = sys.argv[sys.argv.index('--base')+1]
    if '--target' in sys.argv:
        target = sys.argv[sys.argv.index('--target')+1]
    return base, target


def misfiled():
    sys.path.insert(0, str(PROJECT/'work/python_packages'))
    import pyarrow.parquet as pq
    key = lambda page_id: page_id.split(':', 1)[1].replace(':', '|')
    return {key(r['page_id']): key(r['revx_text_of']) for r in pq.read_table(RELEASE/'derived/revx_page_map.parquet', columns=['page_id', 'revx_text_of']).to_pylist()
            if key(r['page_id']).split('|')[1].startswith(YEAR)}


def S(id, label, definition, core, first, what, printings, role='report', words=40, dateline=True, back=True, **kw):
    return dict(id=id, kind='message_group', label=label, definition=definition, role=role, words=words, dateline=dateline,
                back=back, core=core, first=first, what=what, printings=printings, **kw)


STORIES = [
 S('madrid-letter-the-expedition-against-algiers-given-up-march-1776',
   "Madrid, March 1776: 'Our Court seems to have quite given up the proposed attempt of a second expedition against Algiers'",
   ("Printings of an extract of a letter from Madrid of 17 March 1776 (19 March in two printings): 'Our Court seems to have quite "
    "given up the proposed attempt of a second expedition against Algiers. All the preparations for that expedition have now another "
    "destination, and are said to be intended to watch over our settlements in America ...' A letter-writer's report, " + FROM_HALIFAX +
    "; a paragraph of its own under its heading. The Pennsylvania Journal printed it twice."),
   [r'Extract\W+of\W+a\W+letter\W+from\W+Madrid', r'Our\W+Court\W+[sfſ]eems\W+to\W+have\W+quite'],
   "Madrid, March 1776: a letter reports that Spain has given up a second expedition against Algiers and turned the preparations to guarding its settlements in America.",
   "the Madrid letter on the expedition against Algiers",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PEP, '07-02', 2), k(PG, '07-03', 2),
    k(PJ, '07-03', 2), k(VGB, '07-19', 1), k(PJ, '07-24', 2), k(VGA, '07-29', 1), k(NYG, '07-29', 2)], back=False),
 S('london-report-orders-to-stop-provisions-for-the-transports-march-1776',
   "London, 29 March 1776: 'Orders are said to be given from the War-office, and also from the Victualling office, to stop all provisions from being put on board the transport ships'",
   ("Printings of a paragraph of the London news of 29 March 1776: 'Orders are said to be given from the War-office, and also from "
    "the Victualling office, to stop all provisions from being put on board the transport ships, and for the soldiers laying at "
    "Portsmouth, Chatham, &c. from embarking, and to stop all other proceedings for 20 days.' A London report ('are said'), " + FROM_HALIFAX +
    "; a paragraph of its own. Several papers spell it 'Victualing'."),
   [r'Orders\W+are\W+[sfſ]aid\W+to\W+be\W+given'],
   "London, March 1776: a report that orders were given to stop loading provisions on the transports and to keep the soldiers from embarking for twenty days.",
   "the London paragraph on the orders to stop provisions",
   [k(AG, '06-19', 1), k(FJ, '06-22', 3), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PG, '07-03', 2), k(PJ, '07-03', 2),
    k(NYG, '07-08', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=50, stop=r'(?<=days[.;])\s'),
 S('london-evening-paper-the-hogs-sent-to-boston-march-1776',
   "London, 29 March 1776: 'An evening paper of last night says, out of the provision article of hogs lately sent to Boston ... only four hogs were landed'",
   ("Printings of a paragraph of the London news of 29 March 1776 that quotes an evening paper: out of the hogs lately sent to Boston "
    "as provisions, 'only four hogs were landed, which after paying every expence, stood government in the very moderate sum of eleven "
    "hundred pounds per hog'; it asks whether an army of fifty thousand men at three thousand miles, fed at this expense, is 'not paying "
    "too dear for such a conquest'. A London paper's account and comment, " + FROM_HALIFAX + "; a paragraph of its own. The American "
    "Gazette printed it twice."),
   [r'An\W+evening\W+paper\W+of\W+la[sfſ]t\W+night', r'provi[sfſ]ion\W+article\W+of\W+hogs'],
   "London, March 1776: an evening paper says that of the hogs shipped to feed the army at Boston only four were landed, at a cost of eleven hundred pounds each, and asks whether such a conquest is worth its cost.",
   "the London paragraph on the hogs sent to Boston",
   [k(AG, '06-19', 1), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PG, '07-03', 2),
    k(PJ, '07-03', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)]),
 S('london-report-the-spaniards-recruiting-four-camps-forming-1776',
   "London, March 1776: 'Notwithstanding the pacific notion of the Spaniards ... they have no less than four formidable camps at present forming'",
   ("Printings of a paragraph of the London news of March 1776: 'Notwithstanding the pacific notion of the Spaniards, as we have been "
    "hitherto amused with, we are credibly informed they have been a long time both recruiting their infantry and marine, that they have "
    "no less than four formidable camps at present forming, the principal of which is not far from the lines of Gibraltar, and that there "
    "is in every department, both civil and military, a great alacrity for war.' A London report ('we are credibly informed'), " + FROM_HALIFAX +
    "; a paragraph of its own. Three papers print 'the pacific notions'."),
   [r'Notwith[sfſ]tanding\W+the\W+pacific'],
   "London, March 1776: a report that Spain has long been recruiting its army and navy and is forming four camps, one near Gibraltar.",
   "the London paragraph on the Spaniards' camps",
   [k(AG, '06-19', 1), k(FJ, '06-22', 3), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PG, '07-03', 2), k(PJ, '07-03', 2),
    k(VGB, '07-19', 1), k(VGA, '07-29', 1)]),
 S('london-report-money-sent-from-the-bank-to-portsmouth-1776',
   "London, March 1776: 'Yesterday morning four waggons laden with money was sent off from the Bank, under a proper escort, to Portsmouth'",
   ("Printings of a paragraph of the London news of late March 1776: 'Yesterday morning four waggons laden with money was sent off from "
    "the Bank, under a proper escort, to Portsmouth, for payment of his Majesty's ships and the transports lying there bound to America.' "
    "A London report, " + FROM_HALIFAX + "; a paragraph of its own, under 29 March in most papers and under other dates in others. The "
    "American Gazette printed it twice."),
   [r'four\W+waggons\W+laden'],
   "London, March 1776: a report that four wagons of money left the Bank under escort for Portsmouth, to pay the ships and transports bound for America.",
   "the London paragraph on the money sent to Portsmouth",
   [k(AG, '06-19', 1), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PEP, '07-02', 2),
    k(PG, '07-03', 2), k(NYG, '07-08', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], stop=r'(?<=Ameri[ck]a[.;])\s'),
 S('halifax-report-the-glasgow-sails-for-england-with-boston-loyalists-may-1776',
   "Halifax, 14 May 1776: 'Sunday last the Glasgow man of war, Capt. Howe, with four vessels under her convoy ... sailed for England'",
   ("Printings of a paragraph of the Halifax news of 14 May 1776: 'Sunday last the Glasgow man of war, Capt. Howe, with four vessels "
    "under her convoy, sailed for England. In this fleet went passengers, many Gentlemen of distinction, viz. Francis Legge, Esq; "
    "Governor, and James Monk, Esq; Solicitor-General of this province, Governor Wright of Georgia, Thomas Oliver, Esq; "
    "Lieutenant-Governor of Massachusetts Bay ...', with a list of the other passengers, 'all of them of Boston, and most of them with "
    "families'. A Halifax paper's report, as the American papers reprinted it in June and July 1776; the two New York papers add "
    "'(laden chiefly with Boston Tories)'. The American Gazette printed it twice."),
   [r'Sunday\W+la[sfſ]t\W+the\W+Gla[sfſ]gow'],
   "Halifax, May 1776: a report that the Glasgow sailed for England with a convoy carrying the Governor of Nova Scotia, the Governor of Georgia, the Lieutenant-Governor of Massachusetts and Loyalists from Boston.",
   "the Halifax paragraph on the Glasgow's convoy",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 3), k(NEC, '06-27', 2), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PEP, '07-02', 2),
    k(PJ, '07-03', 2), k(NYG, '07-08', 2), k(VGA, '07-13', 6)], words=42, stop=r'Tho(?:mas|\.)?\W+Oliver'),
 S('london-report-the-foreign-mercenaries-to-be-paid-before-they-embark-march-1776',
   "London, 30 March 1776: 'Previous to the departure of the foreign mercenaries to America, the sums stipulated for their hire and pay is to be advanced by Great-Britain'",
   ("Printings of a paragraph of the London news of 30 March 1776: 'Previous to the departure of the foreign mercenaries to America, the "
    "sums stipulated for their hire and pay is to be advanced by Great-Britain. The Prince of Waldeck, and several of the German Princes, "
    "who have engaged to furnish troops, are expected in England. These Princes have a juster notion of the finances of England than to "
    "permit their subjects to embark before they are paid for their hire.' A London report and comment, " + FROM_HALIFAX + "; one "
    "paragraph under 'March 30.'"),
   [r'Previous\W+to\W+the\W+departure'],
   "London, March 1776: a report that Britain must pay the German princes for their troops before the troops embark for America.",
   "the London paragraph on paying the foreign troops",
   [k(AG, '06-19', 1), k(FJ, '06-22', 3), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PEP, '07-02', 2), k(PG, '07-03', 2),
    k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=60),
 S('london-paragraph-sending-cavalry-to-america-1776',
   "London, March 1776: 'It is astonishing how any man could ever dream of sending cavalry to America'",
   ("Printings of a paragraph of the London news of March 1776: 'It is astonishing how any man could ever dream of sending cavalry to "
    "America. Only let us for a moment conceive, a dragoon with his bags, his bucket, his boots, his belt, his havre-sack, cloak, his "
    "canteen, his broad-sword and his carbine, galloping round a tree to catch a rifleman or an Indian! It is a cow catching a hare. The "
    "idea is laughable if the consequences were not serious.' A London writer's comment, " + FROM_HALIFAX + "; a paragraph of its own. "
    "The American Gazette printed it twice."),
   [r'It\W+is\W+a[sfſ]toni[sfſ]hing\W+how\W+any\W+man'],
   "London, March 1776: a writer mocks the plan of sending cavalry to fight riflemen and Indians in America.",
   "the London paragraph on sending cavalry to America",
   [k(AG, '06-19', 1), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PEP, '07-02', 2),
    k(PG, '07-03', 2), k(PJ, '07-03', 2), k(NYG, '07-08', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=40),
 S('london-report-general-burgoyne-carried-1200-flat-bottomed-boats-april-1776',
   "London, 13 April 1776: 'General Burgoyne carried with him 1200 flat bottomed boats (all ready framed) to carry his army across the Lakes'",
   ("Printings of a paragraph of the London news of 13 April 1776: 'General Burgoyne carried with him 1200 flat bottomed boats (all ready "
    "framed) to carry his army across the Lakes, to penetrate into the back settlements of New-England.' A London report, " + FROM_HALIFAX +
    "; a paragraph of its own. The Pennsylvania Gazette prints '1300'; the New-York Gazette quotes it from the Boston Gazette of 24 June, "
    "'under the London Head of April 13'. The American Gazette printed it twice."),
   [r'Gen(?:eral|\.)?\W+Burgoyne\W+carried'],
   "London, April 1776: a report that General Burgoyne took 1,200 ready-framed flat-bottomed boats to carry his army across the Lakes into New England.",
   "the London paragraph on General Burgoyne's boats",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(NYG, '07-01', 3),
    k(PEP, '07-02', 2), k(PG, '07-03', 2), k(PJ, '07-03', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=30, stop=r'(?<=England\.)\s|(?<=England\.[\"”])\s'),
 S('bristol-letter-the-fleet-sailed-from-cork-april-1776',
   "Bristol, 13 April 1776: 'This morning arrived here the Hibernia ... the men of war, with upwards of forty sail of transports under their convoy, sailed the 8th from the Cove'",
   ("Printings of an extract of a letter from Bristol of 13 April 1776: 'This morning arrived here the Hibernia, Capt. Knethell from Cork, "
    "who sailed from thence the 9th instant, and informs, the men of war, with upwards of forty sail of transports under their convoy, "
    "sailed the 8th from the Cove, and as the wind blew fresh at N. E., and continued so for some days, it is imagined they must be got "
    "quite clear.' The letter adds that two vessels with volunteers had sailed from Bristol for Cork and America. A letter-writer's "
    "report, " + FROM_HALIFAX + "; a paragraph of its own under its heading. Five papers print 'for many days'. The American Gazette "
    "printed it twice."),
   [r'letter\W+from\W+Bri[sfſ]tol', r'arrived\W+here\W+the\W+Hibernia'],
   "Bristol, April 1776: a letter reports that the warships and more than forty transports had sailed from Cork.",
   "the Bristol letter of 13 April",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PG, '07-03', 2),
    k(PJ, '07-03', 2), k(VGB, '07-19', 1), k(VGA, '07-29', 1)], words=60, stop=r'(?<=clear\.)\s|(?<=clear\.[\"”])\s'),
 S('london-report-letters-from-stockholm-on-swedens-preparations-april-1776',
   "London, 16 April 1776: 'Letters from Stockholm advise, that the great activity shewn in putting the army, fleet and fortresses in the best state of defence, causes much talk'",
   ("Printings of a paragraph of the London news of 16 April 1776: 'Letters from Stockholm advise, that the great activity shewn in "
    "putting the army, fleet and fortresses in the best state of defence, causes much talk; which, added to the like activity in the "
    "Prussian ports, make some think all things are not right between the two powers: Time, however, will clear up this matter.' A "
    "London report of letters, " + FROM_HALIFAX + "; a paragraph of its own under 'April 16.' The American Gazette printed it twice."),
   [r'Letters\W+from\W+[sfſ]tockholm'],
   "London, April 1776: letters from Stockholm report that Sweden is readying its army, fleet and fortresses, and that some think relations with Prussia are strained.",
   "the London paragraph on the letters from Stockholm",
   [k(AG, '06-19', 2), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(FJ, '06-29', 4), k(PP, '07-01', 7), k(PG, '07-03', 2),
    k(PJ, '07-03', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=50),
 S('london-report-the-spaniards-augmenting-their-garrisons-april-1776',
   "London, April 1776: 'The Spaniards are augmenting every garrison of the least consequence in the Straights. At Barcelona, an entire new battery is raised'",
   ("Printings of a paragraph of the London news of April 1776: 'The Spaniards are augmenting every garrison of the least consequence in "
    "the Straights. At Barcelona, an entire new battery is raised of 18 pounders, all brass.' A London report, " + FROM_HALIFAX + "; one "
    "paragraph in every printing. The New England papers print 'eighteen pounders'. The American Gazette printed it twice."),
   [r'The\W+[sfſ]paniards\W+are\W+augmenting'],
   "London, April 1776: a report that Spain is strengthening its garrisons in the Straits and has raised a new battery at Barcelona.",
   "the London paragraph on the Spanish garrisons",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PG, '07-03', 2),
    k(NYG, '07-08', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=30, stop=r'(?<=all \w{5}\.)\s'),
 S('london-report-new-regulations-in-the-naval-departments-april-1776',
   "London, April 1776: 'Some new regulations are to be made in the naval departments'",
   ("Printings of a paragraph of the London news of April 1776: 'Some new regulations are to be made in the naval departments; for which "
    "orders are sent to the Commissioners of the several dock yards to attend the Admiralty board the second of next month.' A London "
    "report, " + FROM_HALIFAX + "; a paragraph of its own. The two New York papers print 'navy departments'. The American Gazette printed "
    "it three times, the third (2 July) in another run of London news, under 'April 16.'"),
   [r'[sfſ]ome\W+new\W+regulations\W+are\W+to\W+be\W+made'],
   "London, April 1776: a report that new regulations are coming in the navy, with the dockyard commissioners called before the Admiralty.",
   "the London paragraph on new regulations in the navy",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(AG, '07-02', 2),
    k(PG, '07-03', 2), k(NYG, '07-08', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=40, stop=r'(?<=month\.)\s'),
 S('london-report-a-french-fleet-equipped-at-toulon-april-1776',
   "London, April 1776: 'The last French mail brought certain accounts that there was a fleet equipped at Toulon'",
   ("Printings of a paragraph of the London news of April 1776: 'The last French mail brought certain accounts that there was a fleet "
    "equipped at Toulon, and ready to put to sea upon three days notice, consisting of twelve ships of the line of battle, three frigates "
    "and a bomb.' A London report, " + FROM_HALIFAX + "; a paragraph of its own. Purdie's Virginia Gazette prints '12 ships' and '3 "
    "frigates'. The American Gazette printed it twice."),
   [r'The\W+la[sfſ]t\W+French\W+mail'],
   "London, April 1776: a report that a French fleet of twelve ships of the line was ready to sail from Toulon.",
   "the London paragraph on the fleet at Toulon",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PG, '07-03', 2),
    k(PJ, '07-03', 2), k(NYG, '07-08', 2), k(VGB, '07-19', 1)], words=40, stop=r'(?<=bomb\.)\s'),
 S('london-report-an-express-from-governor-tryon-april-1776',
   "London, 19 April 1776: 'Yesterday an express arrived at Lord Germaine's office from Governor Tryon at New-York, which was immediately sent to the King'",
   ("Printings of a paragraph of the London news of 19 April 1776: 'Yesterday an express arrived at Lord Germaine's office from Governor "
    "Tryon at New-York, which was immediately sent to the King at Buckingham house.' A London report, " + FROM_HALIFAX + "; a paragraph "
    "of its own under 'April 19.' The American Gazette printed it twice, the second time with 'Lord George Germaine's'."),
   [r'expre[sfſ][sfſ]\W+arrived\W+at\W+Lord'],
   "London, April 1776: a report that an express from Governor Tryon of New York reached Lord Germain's office and was sent on to the King.",
   "the London paragraph on the express from Governor Tryon",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NEC, '06-27', 1), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PG, '07-03', 2),
    k(PJ, '07-03', 2), k(NYG, '07-08', 2), k(VGB, '07-19', 1), k(VGA, '07-20', 1)], words=30, stop=r'(?<=[Hh]ou[sfſ]e\.)\s'),
 S('gosport-letter-ten-transports-at-spithead-april-1776',
   "Gosport, 15 April 1776: 'Since my last arrived at Spithead ten transports, to take on board the guards, &c. going to America'",
   ("Printings of the first paragraph of an extract of a letter from Gosport of 15 April 1776: 'Since my last arrived at Spithead ten "
    "transports, to take on board the guards, &c. going to America.' A letter-writer's report, " + FROM_HALIFAX + "; in most papers it "
    "opens the letter under its heading, and the letter's next paragraph is on the frigate Garland; the American Gazette and the Freeman's "
    "Journal print it before the heading, and the New-York Packet prints it alone. The American Gazette printed it twice."),
   [r'[sfſ]ince\W+my\W+la[sfſ]t\W+arrived\W+at\W+[sfſ]pithead'],
   "Gosport, April 1776: a letter reports that ten transports had arrived at Spithead to take the Guards to America.",
   "the Gosport letter on the transports at Spithead",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(AG, '06-25', 2), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PEP, '07-02', 2), k(PG, '07-03', 2),
    k(PJ, '07-03', 2), k(NYG, '07-08', 2), k(VGB, '07-19', 1)], words=25, stop=r'(?<=Ameri[ck]a\.)\s|(?<=Ameri[ck]a\.[\"”])\s'),
 S('halifax-report-transports-with-german-troops-to-join-admiral-howe-may-1776',
   "Halifax, 28 May 1776: 'By the above vessels, we hear, that a number of transports with German troops ... were seen going up the English Channel'",
   ("Printings of two short paragraphs of the Halifax news of 28 May 1776: 'Since our last several transports and victuallers arrived "
    "here.' and 'By the above vessels, we hear, that a number of transports with German troops, in his Majesty's service, on board, were "
    "seen going up the English Channel', late in April, 'to join Admiral Howe, who was expected to sail for America, about the middle of "
    "this month.' A Halifax paper's report of what the arriving vessels told, as the American papers reprinted it in June and July 1776; "
    "the second paragraph refers to the first. The Pennsylvania Evening Post sets it under the news of 14 May."),
   [r'[sfſ]ince\W+our\W+la[sfſ]t\W+[sfſ]everal\W+tran[sfſ]ports'],
   "Halifax, May 1776: arriving vessels bring word that transports with German troops were seen going up the Channel to join Admiral Howe, expected to sail for America.",
   "the Halifax paragraphs on the transports with German troops",
   [k(AG, '06-19', 2), k(FJ, '06-22', 3), k(NEC, '06-27', 2), k(NYP, '06-27', 4), k(PP, '07-01', 7), k(PEP, '07-02', 2), k(PG, '07-03', 2),
    k(NYG, '07-08', 2), k(VGA, '07-13', 6)], words=70, stop=r'(?<=month\.)\s|(?<=month\.[\"”])\s'),
]


def printings():
    for s in STORIES:
        for p in s.get('printings', []):
            key, over = (p, {}) if isinstance(p, str) else p
            yield s, key, over


def page_families():
    sys.path.insert(0, str(PROJECT/'work/python_packages'))
    import pyarrow.parquet as pq
    out = {}
    for a in pq.read_table(RELEASE/'derived/reuse_family_appearances.parquet', columns=['family_id', 'page_id', 'publication_date']).to_pylist():
        if a['publication_date'].startswith(YEAR):
            key = a['page_id'].split(':', 1)[1].replace(':', '|')
            out.setdefault(key, []).append(a['family_id'])
    return {key: sorted(set(v)) for key, v in out.items()}


def build_rows(pages):
    rows, problems = [], []
    families = page_families()
    misfiled_pages = misfiled()
    seen = {}
    for s, key, over in printings():
        if key not in pages:
            problems.append((s['id'], key, f'page not in the {YEAR} pages'))
            continue
        text_fields = pages[key]['texts']
        cores = over.get('core', s['core'])
        fields = [CA] if key in misfiled_pages else ([over['field']] if 'field' in over else [REVX, CA])
        for field in fields:
            text = text_fields.get(field) or ''
            start = item_start(text, cores, over.get('dateline', s.get('dateline', True)), over.get('back', s.get('back', False)))
            if start is not None:
                break
        if start is None:
            problems.append((s['id'], key, 'item start not found'))
            continue
        excerpt, first, last = cut_excerpt(text, start, over.get('words', s['words']), over.get('stop', s.get('stop')))
        if not first or text.find(last, start) < 0:
            problems.append((s['id'], key, 'anchors not unique'))
            continue
        lccn = key.split('|')[0]
        story = s['id']
        groups = [story] if 'parent' not in s else [s['parent'], story]
        earlier = seen.get(story, 0)
        seen[story] = earlier + 1
        summary = s['first'] if earlier == 0 else f"{PAPER[lccn]} prints {s['what']}."
        note = over.get('note', '')
        if key in misfiled_pages:
            note = (note+' ' if note else '') + ('The RevX transcription of this page is filed under another page, so the excerpt '
                                                 'comes from the older CA transcription of this scan page.')
        elif field == CA and 'field' not in over:
            note = (note+' ' if note else '') + 'RevX lacks the opening of this item, so the excerpt comes from the older CA transcription.'
        rows.append({'story': story, 'page_key': key, 'printed': pages[key]['date'], 'field': field, 'excerpt_start': first, 'excerpt_end': last,
                     'excerpt': excerpt, 'roles': [over.get('role', s['role'])], 'groups': groups, 'summary': summary, 'note': note,
                     'family': families.get(key, []), 'earliest': earlier == 0})
    rows.sort(key=lambda r: (r['printed'], r['page_key'], r['story']))
    for n, r in enumerate(rows, FIRST):   # numbered in order of printed date, on from v0.11.46
        r['id'] = f'{PREFIX}-{n:03}'
    rows = [r for r in rows if (r['page_key'], r['story']) not in NOT_PRINTINGS]
    return rows, problems


def build(rows, review):
    base, target = releases()
    findings, crops, boxes, notes = review.get('findings', {}), review.get('crops', {}), review.get('boxes', {}), review.get('notes', {})
    obs = []
    for r in rows:
        note = notes.get(r['id'], r['note']) or ('' if r['earliest'] else 'Same item as the other printings.')
        if r['earliest'] and not note.startswith('Earliest'):
            note = ('Earliest printing found. ' + note).strip()
        o = {'id': r['id'], 'page_key': r['page_key'], 'excerpt_start': r['excerpt_start'], 'excerpt_end': r['excerpt_end'],
             'roles': r['roles'], 'groups': r['groups'], 'summary': r['summary'], 'note': note,
             'scan_findings': findings.get(r['id'], ['pending']), 'crops': crops.get(r['id'], [])}
        if r['field'] != REVX:
            o['transcription_field'] = r['field']
        if r['family']:
            o['family'] = r['family']
        if r['id'] in boxes:
            o['scan_boxes'] = boxes[r['id']]
        obs.append(o)
    groups = [{'id': s['id'], 'kind': s['kind'], 'label': s['label'], 'definition': s['definition'],
               'admission_rule': (f'Reviewed {YEAR} printings, checked against the scan (round four: a paragraph of the London and Halifax '
                                  'column of June and July 1776, printed by 9 or more newspapers counted by its own words, C-09; found by the '
                                  'widely printed check of 2-3 December 2026 and admitted at the owner\'s word).')}
              for s in STORIES]
    d = f'outputs/story_discovery_{YEAR}/'
    w = 'outputs/story_discovery_all/widely_printed_check/'
    return {
        'ledger_id': f'ledger:stories-{YEAR}-round4', 'ledger_version': 1, 'base_release': base, 'target_release': target,
        'recorded_date': RECORDED, 'namespace': f'expansion-{YEAR}', 'evidence_dir': d+'evidence',
        'reviewer': 'Claude Code (AI assistant). Not an independent human review.',
        'method': ('The widely printed check of 2-3 December 2026 matched the matched stories printed by 9 or more papers that have no '
                   'AI-reviewed twin to the reviews\' item lists, and found round one\'s digest of London and Halifax news (R1776-0003) to '
                   'hold single paragraphs printed by 9 or more papers. Every sentence of the column was counted by its own words over the '
                   'year\'s pages from June to September in both transcriptions; each paragraph in 9 or more papers was admitted by the '
                   'year\'s rule (R-01, C-09) at the owner\'s word of 3 December 2026, and every printing compared with its page scan.'),
        'supporting_files': {'work/year_search_pages.py': 'retrieval_code', 'work/story_phrase_search.py': 'retrieval_code',
                             w+'README.md': 'retrieval_candidates', w+'scan_read/count_column.py': 'retrieval_code',
                             w+'scan_read/column_counts.json': 'retrieval_candidates',
                             f'work/archive_data/ledgers/make_stories_{YEAR}_round4.py': 'ledger_code',
                             f'work/archive_data/ledgers/stories_{YEAR}_round4_review.json': 'scan_review',
                             d+'SCAN_PROTOCOL.md': 'review_protocol'},
        'scan_scope': 'Each crop covers the paragraph, or for the long list of passengers its opening.',
        'observations': obs, 'new_groups': groups, 'new_hierarchy': [], 'added_memberships': [], 'new_relations': [],
        'dispositions_summary': review.get('dispositions', {}),
    }


if __name__ == '__main__':
    if not PAGES.exists():
        if OUT.exists() and ('--base' in sys.argv or '--target' in sys.argv):
            ledger = json.loads(OUT.read_text(encoding='utf8'))
            ledger['base_release'], ledger['target_release'] = releases()
            OUT.write_text(json.dumps(ledger, ensure_ascii=False, indent=2), encoding='utf8')
            print('updated', OUT.name, 'to base', ledger['base_release'], 'target', ledger['target_release'], '(pages not on disk; excerpts kept)')
            raise SystemExit(0)
        raise SystemExit(f'{PAGES} is missing: make it with work/year_search_pages.py {YEAR} {PAGES} --printed-dates')
    pages = {p['key']: p for p in json.loads(PAGES.read_text(encoding='utf8'))}
    rows, problems = build_rows(pages)
    for p in problems:
        print('PROBLEM', *p)
    if '--table' in sys.argv:
        for r in rows:
            print(f"{r['id']} {r['story'][:26]:26} {r['page_key']:30} {r['field'][:4]} | {' '.join(r['excerpt'].split())[:120]} … {' '.join(r['excerpt'].split())[-50:]}")
    review = json.loads(REVIEW.read_text(encoding='utf8')) if REVIEW.exists() else {}
    if problems and '--force' not in sys.argv:
        raise SystemExit(f'{len(problems)} printings without anchors')
    if '--dry' in sys.argv:
        print('dry run:', len(rows), 'observations,', len(STORIES), 'groups; nothing written')
        raise SystemExit(0)
    OUT.write_text(json.dumps(build(rows, review), ensure_ascii=False, indent=2), encoding='utf8')
    print('wrote', OUT, len(rows), 'observations,', len(STORIES), 'groups')
