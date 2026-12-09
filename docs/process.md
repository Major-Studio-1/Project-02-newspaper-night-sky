# How the newspaper data becomes topics, groups and pulses

*Process introduction · Project 02 · 7 November 2026*

This project works with 77,793 newspaper pages printed between 1770 and 1810: 110 newspaper series from the Library of Congress's Chronicling America collection, published on Hugging Face as part of the Smithsonian's Revolution Crossroads project. The pages arrive as scans with two machine transcriptions. One is the original Chronicling America OCR ("CA"). The other is a newer AI transcription ("RevX").

Two separate processes turn those pages into the things you see in the project:

- **Topics** are broad themes, such as *shipping and naval encounters* or *land sales*. A computer finds them automatically by grouping words that tend to appear together. They are good for long trends, but a topic is not an event.
- **Groups** are specific stories, such as *Captain Dunbar's report of being plundered by a French privateer*. They are found by searching for the story, reading every candidate, and checking each one against the original scan. The newspaper pulses are built only from these reviewed groups.

The two processes share the same page records, but neither feeds automatically into the other.

```mermaid
flowchart TB
    A["77,793 pages<br/>scans + two transcriptions"] --> B["Usability check<br/>77,749 pages kept"]

    subgraph T["Track 1 · Topics (automatic)"]
        direction TB
        T1["Sample 4,100 pages<br/>≤100 per year, spread across papers"] --> T2["Cut into 220-word passages"]
        T2 --> T3["Word statistics + NMF<br/>24 topics"]
        T3 --> T4["Stability check + human-readable labels"]
        T4 --> T5["Score every usable page"]
        T5 --> T6["Trends, shown three ways"]
    end

    subgraph G["Track 2 · Story groups (reviewed)"]
        direction TB
        G1["A specific story or lead"] --> G2["Targeted search<br/>both transcriptions, fixed dates"]
        G2 --> G3["Read every candidate"]
        G3 --> G4["Check against the scan"]
        G4 --> G5{"Decision"}
        G5 -->|admit| G6["Group + role"]
        G5 -->|exclude / lead| G7["Kept in the ledger with a reason"]
    end

    B --> T1
    B --> G2
    G6 --> R["Versioned data release<br/>(ledger → migration → validation)"]
    G7 --> R
    T5 --> R
    R --> P["Newspaper pulses<br/>one pulse = one printed appearance"]
```

---

## Step 0 · Decide which pages are usable

- **Download:** we take a fixed version of the dataset (revision `0b97906…`), so results can be repeated exactly. All six data files are checked against their published checksums.
- **Usability rule:** a page is usable if one of its transcriptions has at least 200 words. RevX is preferred, and CA is the fallback. Exact duplicate pages are removed.
- **Result:** 77,749 of 77,793 pages are usable.

The audit also exposed a basic limit of the archive: coverage is very uneven. 1786 has 356 pages and 1808 has 4,466 as filed (4,060 by the dates the papers printed; see the Kentucky Gazette correction below). In 1785 and 1786 only two newspaper series survive. No series covers all 41 years.

**Why it matters:** if a theme looks bigger in one year, that can simply be because different newspapers survive from that year. Every trend in this project is therefore shown alongside the coverage behind it.

## Track 1 · Topics: finding broad themes automatically

**1. Sample.** Up to 100 usable pages per year are picked, spread evenly across the newspapers available that year. Within each newspaper the pages are chosen by a fixed random rule. The result is 4,100 pages covering all 41 years and all 110 series. Each page carries a weight, so the sample can later be scaled back to the real collection.

**2. Cut into passages.** A newspaper page mixes many unrelated items, so each page is cut into consecutive spans of 220 words. That gives 49,585 passages. These are fixed-length spans, not real article boundaries. About one page in five is held out so we can check later how the topics behave on text the model never saw.

**3. Find the topics.** Each passage becomes a list of word scores (TF-IDF): words that are frequent in that passage but rare overall score highest. A method called non-negative matrix factorization (NMF) then finds 24 recurring word patterns. Each passage gets a weight on each pattern. The settings were:
- Single words and two-word phrases.
- Words appearing in fewer than 12 passages, or in more than 65%, are ignored.
- Common filler words are ignored, including old printing forms such as *fuch* and *faid* (long-s misreadings of "such" and "said").

Nobody told the model what topics to look for.

**4. Check stability and add labels.** The model was fitted a second time from a different random start, and the two runs were compared.
- **Stable topics:** most reappear almost identically (median similarity 0.99).
- **Unstable topics:**
  - T16 *escape and capture-reward notices*: 0.04
  - T20 *Crown, Parliament and royal authority*: 0.20
  - T19 *letter extracts*: 0.50

  These are flagged and not presented as reliable.

Each topic was then labelled by reading its top words and example passages. This was AI-assisted, in Codex. The labels sorted the 24 topics into seven provisional categories, for example *politics and public institutions* and *war, diplomacy and shipping*. Some topics turned out to be formats rather than subjects, such as name lists or letter extracts, and they are marked as such. The names the site shows were revised later, against the matched stories (Track 3, "Topics").

**5. Score every page.** The frozen model was applied, without refitting, to all 77,749 usable pages: 1,063,079 passages in total. Re-scoring the whole collection instead of the sample changed the peak year for 12 of the 24 topics. That is a good reminder that the sample-based curves were only a first look.

**6. Show trends three ways.** A topic's share of the text in a year can be calculated against three baselines:

| Baseline | Question it answers |
|---|---|
| Whole collection | How much of the surviving text in this year is about the topic? |
| Each newspaper counted equally | Is the picture driven by one big paper? |
| Only papers present in both years | Does the change survive when the set of newspapers stays the same? |

These baselines can disagree. Between 1774 and 1775, political argument *falls* by 1.5 points in the whole collection but *rises* by 1.4 points among the three papers present in both years. The project shows such disagreements instead of picking one curve.

**What a topic share is not:** it is not how much society cared about something. It is not a count of articles, and it does not say whether a problem was solved. It is a share of the model's word signal in the newspapers that happen to survive.

## Track 2 · Story groups: following specific messages

Topics are too broad to follow one story through the papers. For that, the project uses a slower, reviewed process.

**1. Start from a specific story or lead.** Leads come from two places:
- **Close reading.** Examples: Captain Boyd's report that the French fleet at Bantry Bay "must inevitably be captured", and the seizure of the brig *Peace* at Cayenne.
- **Automatic text-reuse matching.** Code looks across all 1797 pages for passages in different newspapers that share long runs of wording, printed within 120 days of each other. Overlapping matches are grouped into candidate *families*: 629 in 1797, of which 23 reach 4 or 5 papers. The largest families are read first. That is how the report of the British defeat at Tenerife, Duncan's Camperdown dispatches and the Blount letter were found.

**2. Search for it in a fixed window.** Patterns for names and phrases are run over **both** transcriptions of every page in a set date range. For example, the 1797 search looks for "Bantry", "Boyd" near "fleet", and "brig" near "Peace", across all 1,587 usable pages from 1797. Both transcriptions are searched because each one misreads different words. The output is a candidate list, not a result.

**3. Read every candidate.** Most candidates are false hits. In 1797, 28 of 54 were another person named Boyd, or OCR noise such as "a bove" for "above". A candidate counts as the same message only if the actual wording corresponds. Sharing a place name or a date is not enough. When a real match turns up, a second search with its distinctive phrases looks for further printings.

**4. Check against the scan.** Each passage to be admitted is cropped from the original page scan and read. This step regularly changes the picture:
- RevX printed *distressed* where the paper says *dismasted*.
- RevX gave "65, 55" for a longitude printed as "65, 35".
- In one case RevX dropped a printed statement of about 350 words entirely.

Differences between transcription and scan are recorded as transcription errors, not as changes the newspapers made.

**5. Decide and record.** Every candidate gets one recorded decision with a reason:
- **admitted** to a group;
- **excluded**, for example as a false match;
- **lead**, for example a ship with the same name whose identity is unresolved.

Nothing is silently dropped. The decisions live in a ledger file, such as `pipeline/archive_data/ledgers/expansion_1797.json`.

**6. Choose the kind of group.**

| Group kind | Contains | Example |
|---|---|---|
| Message group | Printings of the *same* text | Boyd's fleet report in three papers |
| Context group | Different texts about the same matter | Hand-bill and summary of the Two Sisters wreck |
| Document group | Printings of a document | The 1794 clearance resolution |

A passage can belong to more than one group, and groups can sit inside each other. In the totals, each passage counts once.

**7. Label each appearance's role.** Examples are *report*, *appended challenge*, *later related account*, *condensed report* and *translated document*. A role describes what the printed text does. It is not a verdict on whether the text is true.

### A second reviewed year: 1776 (data releases v0.7.0 to v0.7.2)

The same steps were run for 1776, chosen over 1800 because more of its stories reached many papers and its coverage is steadier.
- **Splitting chains.** Most large automatic families of 1776 joined neighbouring items printed side by side. `pipeline/story_items.py` split them into single printed items and counted where each was printed, on all 2,319 pages of 1776 in both transcriptions. Phrase searches (`pipeline/story_phrase_search.py`) confirmed the printings.
- **Selection.** Every single item printed in 9 or more papers was admitted, except news digests. Items in 7 or 8 papers were chosen to cover January to November and the kinds of news. The result is 22 stories, 31 groups and 246 printings in 16 papers, from the King's speech of October 1775 to the Declaration of Independence and Congress's 88 battalions. Candidates not admitted are recorded, with reasons, in the ledger's `dispositions_summary` (`pipeline/archive_data/ledgers/stories_1776.json`).
- **Scan check.** Every printing was checked against its scan; 23 crops were placed one by one (`scan_boxes`) where the page's text layer failed. All 246 printings are on their pages. Of the excerpts, 171 transcriptions are faithful, 44 have minor errors and 31 have errors that change a fact. Every paper printed Congress's resolutions opening the ports with "ſtaves" (staves), and RevX reads "slaves" in eight of the nine.
- **Printed differences** are kept apart from transcription errors. Two papers head those resolutions "March 6" where the others have April 6, and Montgomery's letter to Carleton is dated 6 December in three papers and 16 December in four.
- **Topics.** v0.7.1 adds topic rows for the 31 new groups, from the same frozen model as the matched stories, so the telescope's Topic view can place them.
- **Round two (v0.7.2, 9 November 2026).** The ten candidates in 7 or 8 papers that round one read but did not admit were read again, item by item.
  - **Admitted:** 9 stories (15 groups, 87 printings in 10 papers). Among them are Wilkes's speech in the Commons, Governor Penn before the Lords, the Prohibitory bill, Barry's capture of the *Edward*, the Howe brothers' declarations and Gates on Carleton's retreat.
  - **Not admitted:** the Cork deserters' paragraph is in only 5 papers. Philadelphia committee notices that name people who refused Continental bills are left out. The Cherokee and Creek reports wait for careful framing.
  - **Small sub-stories kept:** three sub-stories in 5 or 6 papers stay, because their stories reach 7.
  - **Scan check:** all 87 printings are on their pages. 54 excerpts are faithful, 15 have minor errors and 18 have errors that change a fact. For example, Wilkes's "ill becomes" is read as "will become" in 3 of 8 printings. The Commons committee report prints the dates of the clause on captures as blanks, and the dates it expects turned out wrong.
  - **1776 now:** 31 stories, 46 groups and 333 printings. The round's findings and each printing's notes are in the data release.

### A third reviewed year: 1807 (data releases v0.8.0 and v0.8.1)

1807 was chosen because, after 1776, it has the most widely printed matched stories, and because it opens the embargo years. It was reviewed by the 1776 method, with one change: `pipeline/story_items.py --long-running` also takes candidates from long-running families, where several of 1807's most printed documents sit (the President's message of 27 October, the proclamation of 2 July, the Burr documents).
- **Release v0.8.0:** 14 stories, 32 groups (9 single stories; 5 parents with 18 sub-stories) and 250 printings in 11 papers, all checked against their scans.
- **Release v0.8.1, a correction** (`pipeline/archive_data/refile_revx_pages.py`): a check of the whole corpus found 133 issues whose RevX transcriptions are filed under the wrong page. v0.8.1 re-files the 532 matched printings that this put on the wrong page and merges 85 duplicate reads (163,841 printings now). No reviewed printing was affected.
- **On the site since 10 November 2026,** in three categories in the usual colour slots: *War in Europe* (6 stories), *Britain, France and American ships* (6, with the Chesapeake affair) and *American public life and government* (2: Burr's conspiracy and trial, and Congress called early).

### A fourth reviewed year: 1808 (data release v0.9.0)

1808 is the embargo year. It was reviewed by the same method, with the change made for 1807. Two AI reviewers chose the stories, each for half of the year, and AI reviewers checked every printing against its scan. `pipeline/story_items.py --long-running` was also run with the year 1807 over the 1808 pages, because the embargo acts and the papers laid before Congress in March sit in families that begin in 1807.
- **Release v0.9.0:** 20 stories, 50 groups (11 single stories; 9 parents with 30 sub-stories) and 298 printings in 10 papers. Counted item by item, only one item reaches 9 papers: the President's message of February on more troops. Seven sub-stories have 5 or 6 papers, under parents that reach 7.
- **Scan check:** all 298 printings are on their pages (2 only partly shown). 201 excerpts are faithful, 71 have minor errors and 26 change a fact, for example "exceptional" for "exceptionable", "Juan" for Junot and "towels" for "fowls". Printings on pages whose RevX text is stored under another page use the scan page and the Chronicling America text.
- **A dating error found:** the *Kentucky Gazette* issues filed under 1808 print 1806 in their mastheads. The correction is below.
- **On the site since 10 November 2026,** in three categories: *War in Spain and Portugal* (7 stories), *Britain, France and American ships* (4) and *The embargo and American government* (9, from the embargo laws to the charges against General Wilkinson).

### A fifth reviewed year: 1793 (data releases v0.10.0 and v0.10.1)

1793 fills the gap between 1776 and 1797. Fewer of its papers survive: 6 to 8 at a time, 4 to 6 from October, and no Philadelphia paper after 26 October. Only ten items reach 7 papers, and none reaches 8. So the bar for 1793 is 6 papers, agreed with the project's owner after round one. Candidates came from families in 3 or more papers.
- **Round one (v0.10.0, 7 papers):** Dumouriez's letter on entering Brussels; his defection (four sub-stories, among them Clairfayt's letter and Saxe-Cobourg's proclamation); Genêt and the President (Genêt's letter of 13 August, Jefferson's answer, and Jay and King's statement); a Brussels paragraph on the emigrant princes' armies; the brig *Molly*'s report from Madeira of a battle near Lisle; and Captain Crabtree's sea serpent.
- **Round two (v0.10.1, 6 papers):** the list of the powers at war with France, the London Gazette's bulletin from Tournai of 3 May, the commissioners' letter on General Dampierre's death, the Convention president's declaration of a plot, a letter from Cadiz of 24 June, and Hamilton's circular with the President's rules on neutrality.
- **In all:** 12 stories, 19 groups and 111 printings in 9 newspapers, every one on its page. 64 excerpts are faithful, 40 have minor errors and 7 change a fact: RevX leaves out text in four printings and reads "June 23" for 24, "General Dumourier" for Dampierre and "parts" for "ports". It also corrects printers' misprints without a sign: all seven papers printed "Andersecht" for Anderlecht.
- **Filing errors, recorded and not corrected:** two *Gazette of the United States* issues are filed under the wrong dates (4 April for 4 May, 23 July for 13 July), and the pages filed as 3 and 4 of the *American Herald of Liberty* of 2 July are a second scan of 9 July. No reviewed printing uses them.
- **On the site since 10 November 2026,** in three categories: *The war in Europe* (9 stories), *Ships and the sea* (2: the sea serpent and the rules on neutrality) and *American public life* (1: Genêt and the President).
- **Left out for framing:** the treaty commissioners' report, a letter on the German Creek raid, the Saint-Domingue reports, the Fugitive Slave Act and the Henfield prosecutions.

### Corrected dates: the Kentucky Gazette (data release v0.10.2)

A check of every issue of the *Kentucky Gazette and General Advertiser* found 106 filed two years late: 98 of 1806 filed under 1808, 7 of late 1804 under 1806 and 1 of 1805 under 1807. Release v0.10.2 (`pipeline/archive_data/redate_issues.py`) dates them as printed: 91 by their mastheads, 13 by the two-year rule where the masthead cannot be read or reads wrong, and 2 read on the scans.
- **Ids keep the filed date,** because they are the keys of the source rows and of the scan files. Each change is recorded with its old value and its evidence.
- **Years:** 1806 now has 4,381 surviving pages, the most of any year, and 1808 has 4,060.
- **Matched stories:** the pages were matched again in the windows of their printed dates, by the same rules. Their 95 old matches gave way to 4,506 new ones; 27 printings left and 884 joined, 390 of them in 151 new stories. In all there are 48,270 matched stories and 164,698 printings. No reviewed story changed.
- **On the site,** a printing's date is the date it printed; its scan link still uses the filed one.

### A correction release: v0.11.7 (23 November 2026)

Four faults of the archive, found by the reviews of 1793 and 1806 and by release v0.8.1, were left for a correction release after the talk of 17 November and corrected on 23 November (`pipeline/archive_data/correct_filing.py`; release v0.11.7, 2,692 checks):

- **Two *Gazette of the United-States* issues of 1793** filed under the wrong dates (4 April is Saturday 4 May; 23 July is Saturday 13 July) are dated as printed. Their pages were matched again in the windows of their printed dates, and every printing on them was found again, in the same story on the same page.
- **Pages 3 and 4 of the *National Intelligencer* of 9 July and 8 September 1806**, filed in each other's issues, are filed under the issues they belong to.
- **The second scan** filed under the *American Herald of Liberty* of 2 July 1793 (pages 3 and 4 of 9 July) is left out of the analysis, so the project used 77,747 pages rather than 77,749 (77,743 since v0.11.13 left out a second scan of 1802). The scans stay in the archive's list of pages.
- **The topic census rows** of the 260 pages whose RevX text is filed under another page now score each page from the text that transcribes it: 117 take the scores of their misfiled text, and 143 that no RevX text transcribes are scored from their own CA text with the frozen model. The yearly topic shares move by at most 0.11 percentage points.
- **What changes:** the 48,270 matched stories stay, none dropped, split or new; their printings go from 164,698 to 164,686. No reviewed row changes; one reviewed printing, Captain Fanning's account of 1793, takes its issue's printed date, 13 July, the date its note records. On the site some matched stars of 1793 and 1806 start on other days, a few titles change, and the archive errata and Findings say what was corrected.

### A sixth reviewed year: 1806, and the stories once held back (data releases v0.11.0 to v0.11.4)

1806 was reviewed by the method of 1807 and 1808 (every single item in 9 or more papers, items in 7–8 papers chosen to cover the months and the kinds of news): 33 stories, 66 groups and 464 printings in 12 papers, all found on their scans, from the news of Austerlitz and the Treaty of Pressburg to Miranda's expedition, the *Leander* affair, the return of Lewis and Clark and Burr's enterprise (release v0.11.0, 1,793 checks). Stories that turn on private persons were left out for the owner to decide, as before.

Four rounds then read the stories earlier rounds had held back for framing, by each year's own rule and described like every other story (what kind of text it is, whose account, in the papers' words): 12 stories and 96 printings in 1776, 1793, 1807 and 1808 (releases v0.11.1 to v0.11.4, 1,894 checks). Among them are letters about the Creek and Cherokee towns, the War Office report on the treaty talks north of the Ohio, the German Creek letter, news from Cap Français and from Haiti, and Robert MacDonald's funeral at Norfolk. What did not reach a year's rule stayed out by the rule, not for its subject. Their categories say what kind of affair a story is, not whose affairs: 1793's first category became "War and diplomacy", 1807's "War in Europe and Haiti" and 1808's "War and conflict".

### Two more reviewed years: 1805 and 1809 (data releases v0.11.5 and v0.11.6)

1805 and 1809 were reviewed by the same rule as 1806, 1807 and 1808 (every single item in 9 or more papers, items in 7–8 papers chosen to cover the months and the kinds of news), and every printing was checked against its scan. A paper printed under several titles or catalogue numbers counts once: the *Portland Gazette*'s three titles of 1805, and the *Kentucky Gazette*'s two catalogue numbers of 1809.

- **1805:** 20 stories, 38 groups and 242 printings in 11 papers, from the impeachment trial of Judge Chase and Napoleon's letter to the King of England to the news of the peace with Tripoli, the news from Lewis and Clark's party at Fort Mandan and Collingwood's dispatch on the action off Cape Trafalgar (release v0.11.5, 2,150 checks).
- **1809:** 36 stories, 73 groups and 495 printings in 12 papers, from the embargo and non-intercourse laws and Madison's inaugural address to the arrangement with the British minister and its disavowal, Austria's war with France, the treaty of Vienna and the documents sent with the President's message of 29 November (release v0.11.6, 2,688 checks).
- **Decisions:** on 13 November 2026 the owner kept every point the two reviews left open as built.
- **Not admitted:** each year's ledger lists what was read and not admitted, with its reason (`not_admitted`: 16 entries for 1805 and 28 for 1809), and the stories that turn on private persons (`for_the_owner`: 2 entries for 1805, 1 for 1809).

### 1797 read again by the one rule (data release v0.11.8, 23 November 2026)

1797 was the first year read, on 6 November, before the admission rule existed: its 21 stories reach 2 to 5 papers, and items in 7 or more papers were never sought. Read again by the rule, no single item of 1797 reaches 7 papers, or even 6: the collection holds 8 series that year, and only 3 of them cover the whole year. The owner adopted a threshold of 4 papers for 1797 (as 1793 uses 6), and kept the 21 stories of the first reading, the 13 below the threshold as a recorded exception.

- **8 new stories, 33 printings,** every one checked against its scan (10 faithful, 20 with minor misreadings, 3 with fact-changing ones), from Truguet's letter to the Directory passing on news from Brest about Ireland and Berthier's letter from Milan to a Vienna report on the peace talks and a Wilmington report on orders to deliver up the Spanish posts (release v0.11.8, 2,726 checks). 1797 now has 29 stories and 140 printings.
- **One printing the earlier reading missed** (Adams's reply to the House in the *New Hampshire Gazette* of 13 December, on a page whose RevX text is filed elsewhere) is checked but waits for a correction release, because it joins an existing story whose topic row must change with it.
- **Every rule and exception of every year** is now kept in one register, `docs/rules-and-exceptions.md`, with its situation and reasons.

### Two more reviewed years: 1800 and 1804 (data releases v0.11.9 and v0.11.10, 23 November 2026)

1800 and 1804 were reviewed by the same rule as 1805–1809 (every single item in 9 or more papers, items in 7–8 papers chosen to cover the months and the kinds of news); neither year needed a lower threshold. Every printing was checked against its scan. In both years a single paragraph of the House's daily proceedings, which most papers reprinted word for word, counts as an item by its own words; the day's proceedings as a whole stay a digest.

- **1800:** 16 stories, 27 groups and 182 printings in 11 papers, from the honours Congress paid to Washington and Bonaparte's letter to the King of Great Britain to the siege of Genoa, the first session of Congress in the city of Washington and the convention between France and the United States (release v0.11.9, 2,917 checks). Transcriptions: 118 faithful, 39 with minor misreadings, 25 with fact-changing ones.
- **1804:** 20 stories, 44 groups and 296 printings in 11 papers, from the proclamation of the chiefs of St. Domingo and the taking of Louisiana to the frigate *Philadelphia*, the impeachment of Judge Chase, the papers on General Hamilton's death after his duel with Colonel Burr and the President's message of November (release v0.11.10, 3,248 checks). Transcriptions: 156 faithful, 91 with minor misreadings, 49 with fact-changing ones. The talk of 17 November showed Hamilton's death through matched stories; they are now checked item by item.
- **Decisions:** on 23 November 2026 the owner kept every point the two reviews left open as built: in 1800 the seaman claimed under the 27th article of the treaty with Great Britain is not named, and in 1804 the reports of the armed march on Baton Rouge name its leader as the papers do.
- **Not admitted:** 57 items for 1800 and 27 for 1804 joined the list (388 in all). In neither year does an item in 7 or more papers turn on private persons.

### Two more reviewed years: 1802 and 1803 (data releases v0.11.11 and v0.11.12, 23 November 2026)

1802 and 1803 were reviewed by the same rule (every single item in 9 or more papers, items in 7–8 papers chosen to cover the months and the kinds of news); neither year needed a lower threshold. Every printing was checked against its scan.

- **1802:** 14 stories, 19 groups and 132 printings in 11 papers, from Mr. Breckenridge's speech on repealing the judiciary act and the Havana circular closing the ports of Cuba to the definitive treaty of Amiens, General Leclerc's proclamation on the arrest of Toussaint, Thomas Paine's letters on his return to America and the New York fire of November (release v0.11.11, 3,385 checks). Transcriptions: 70 faithful, 39 with minor misreadings, 23 with fact-changing ones.
- **1803:** 23 stories, 32 groups and 238 printings in 12 papers, from the President's message on the right of deposit at New Orleans and Colonel Despard's speech on the scaffold to the treaty and conventions for the cession of Louisiana, a letter from Dublin on the rising and a Raleigh report of gold ore in Cabarrus County (release v0.11.12, 3,657 checks). Transcriptions: 124 faithful, 84 with minor misreadings, 30 with fact-changing ones. The review also swept every page of the year for short items that 7 or more papers share word for word, and found four of its stories that way; the earlier years were not swept.
- **Decisions:** on 23 November 2026 the owner kept every point the two reviews left open as built: in 1803 two items that turn on private persons stay out, listed without names, and the bearer of the dispatches with the treaty keeps the name the *National Intelligencer* gives him, as shipmasters named as sources of news are kept.
- **Not admitted:** 34 items for 1802 and 55 for 1803 joined the list (477 in all).
- **A correction release, v0.11.13** (`pipeline/archive_data/correct_filing_1802.py`, 3,657 checks): the 1802 review found eight issues of the *National Intelligencer* filed under dates their first pages do not print. Seven are dated as printed (filed 21 August is Monday 2 August, 10 October is Friday 1 October, 6 November is Monday 6 December, and so on), and their pages were matched again in the windows of their printed dates: 50 of the 51 printings on them were found again, in the same story on the same page. The four pages filed under 24 November are a second scan of the issue of 24 December and leave the analysis, so the project uses 77,743 pages. The 48,270 matched stories stay; their printings go from 164,686 to 164,677. One reviewed printing, the French Senate's address to the First Consul, takes its issue's printed date, 1 October.

### Two more reviewed years: 1801 and 1810 (data releases v0.11.14 and v0.11.15, 23 November 2026)

1801 and 1810 were reviewed by the same rule (every single item in 9 or more papers, items in 7–8 papers chosen to cover the months and the kinds of news); neither year needed a lower threshold. Every printing was checked against its scan, and both reviews swept every page of their year for short items that 7 or more papers share word for word, as for 1803.

- **1810,** the collection's last year: 20 stories, 30 groups and 222 printings in 11 papers, from the act of 1 May on commercial intercourse with Great Britain and France and the despatches brought by the frigate John Adams to the Duke of Cadore's letter that the decrees of Berlin and Milan are revoked, the President's proclamation of 2 November, the Natchez report of the taking of the fort of Baton Rouge in West Florida and the President's message of 5 December (release v0.11.14, 3,891 checks). Transcriptions: 144 faithful, 54 with minor misreadings, 24 with fact-changing ones.
- **1801:** 15 stories, 26 groups and 160 printings in 11 papers, from Mr. Jefferson's election by the House and his inaugural address to the Bashaw of Tripoli's war on the United States, the remonstrance of the merchants of New Haven and the President's reply, the talks with the Cherokees at South West Point, the census of 1800 and the preliminary articles of peace between Great Britain and France (release v0.11.15, 4,064 checks). Transcriptions: 108 faithful, 27 with minor misreadings, 25 with fact-changing ones.
- **Decisions:** on 23 November 2026 the owner kept every point of the 1810 review as built, and asked that 1801 show the other side of two admitted documents: the remonstrance of the merchants of New Haven, and a Knoxville paper's report that the Cherokees refused to sell land or permit roads, each in 6 papers, now stand as sub-stories beside the President's reply and the Nashville paragraph on the commissioners' aims. Every other point of 1801 stays as built: two items that turn on private persons stay out, listed without names.
- **Not admitted:** 46 items for 1801 and 57 for 1810 joined the list (580 in all).

### The thin years, first batch: 1770 to 1790 (data releases v0.11.16 to v0.11.30, 24 November 2026)

In most years before 1800 few papers survive, and almost no single item reaches seven papers, so the standard rule would admit almost nothing. The owner chose a rule for these thin years on 23 November 2026 (register, Y-THIN): an item is eligible when it was printed by more than half of the papers that survive for its weeks, and by at least four; items printed by every one of them are admitted, and the others are chosen to cover the months and the kinds of news, about as many stories as in a standard year. Four review sessions read the years overnight, one year at a time, and every printing was checked against its scan as in the other years. On 24 November the owner had each finished review published as built: 273 stories with 1,625 printings in fifteen years. 1784 has no item in four papers (Y-1784), and 1785 and 1786 have too few papers to be read (Y-1785-86). The other thin years follow as their reviews finish.

| Year | Release | Stories | Printings | Categories |
|---|---|---|---|---|
| 1770 | v0.11.16 | 3 | 12 | Trade and the colonies · Colonial government |
| 1772 | v0.11.17 | 11 | 52 | London and the colonies · The frontier · The islands and Europe |
| 1774 | v0.11.18 | 25 | 159 | The Crown, Parliament and the governor · The colonies: meetings, assemblies and the Congress · Europe and the world |
| 1775 | v0.11.19 | 24 | 206 | The Crown, Parliament and London · The colonies and the Congress · The war in America |
| 1777 | v0.11.20 | 26 | 186 | War and the armies · Britain, France and Europe · Congress and American government |
| 1778 | v0.11.21 | 26 | 161 | The war in America · Britain's peace offers, Parliament and Congress · France, the alliance and Europe |
| 1779 | v0.11.22 | 27 | 161 | The war in America · Britain, Spain and the war at sea · Congress, the currency and public life |
| 1780 | v0.11.23 | 23 | 142 | War and the armies · Britain, Europe and the West Indies · Congress and American government |
| 1781 | v0.11.24 | 25 | 144 | The war in America · Britain, the Dutch Republic and Europe · Congress and the public finances |
| 1782 | v0.11.25 | 30 | 165 | The war in America · Britain, France, Spain and Holland; the war at sea · Congress, the peace and public life |
| 1783 | v0.11.26 | 22 | 109 | The peace · The end of the war: the army, the prisoners and the debt · Ships, ports and news by sea |
| 1787 | v0.11.27 | 13 | 54 | The Convention and the Constitution · Foreign powers, trade and the sea · Congress and American government |
| 1788 | v0.11.28 | 7 | 30 | The Constitution and Congress · News from abroad |
| 1789 | v0.11.29 | 6 | 24 | The new federal government · War and unrest in Europe · American public life |
| 1790 | v0.11.30 | 5 | 20 | The federal government · American public life · The western posts and Britain |

- **Not admitted:** 1,596 items of these years joined the list (2,176 in all); the eligible items not chosen are listed with their counts, made by machine on their openings and not checked on the scans.
- **The radio:** their passages were recorded on a school lab PC from the ledgers before the release, with the same voices and keys as on this laptop.

### The thin years, second batch: 1771, 1773, 1791, 1792 and 1794 (data releases v0.11.31 to v0.11.35, 24 November 2026)

Read by the same rule as the first batch and published as built at the owner's standing word, the same day: 131 stories with 650 printings in five years, counting the first pilot's document group on the clearance resolution of May 1794, which the data has held since v0.1.0, every printing checked against its scan. In 1773 four papers survive in most weeks and 48 items are printed by all four, far more than a standard year admits; asked whether to cap them, the owner kept them all, as the rule reads (X-1773-01).

| Year | Release | Stories | Printings | Categories |
|---|---|---|---|---|
| 1771 | v0.11.31 | 1 | 4 | London and Parliament |
| 1773 | v0.11.32 | 49 | 208 | The colonies and the tea · King, Parliament and London · Europe, the war and the islands |
| 1791 | v0.11.33 | 18 | 98 | The new government: Congress, the President and the Federal District · The frontier: expeditions and treaties · News from abroad: France, Britain, the West Indies and the East |
| 1792 | v0.11.34 | 29 | 146 | War, revolution and foreign news · The frontiers and the Indian nations · American public life and government |
| 1794 | v0.11.35 | 34 | 194 | The war in Europe · Neutral ships, Britain and France · Congress, the frontier and the insurrection |

- **Not admitted:** 678 items of these years joined the list (2,854 in all).
- **The radio:** their passages were recorded on the school PC from the ledgers before the release.

### The thin years, third batch: 1795, 1796 and 1798 (data releases v0.11.36 to v0.11.38, 24 November 2026)

Read by the same rule and published as built at the owner's standing word, the same day: 68 stories with 336 printings in three years, every printing checked against its scan.

| Year | Release | Stories | Printings | Categories |
|---|---|---|---|---|
| 1795 | v0.11.36 | 21 | 102 | The government and its treaties: the President, Congress and the Secretary of State · At home and on the frontier: the insurrection, the peace talks, ships and ports · News from Europe and the colonies |
| 1796 | v0.11.37 | 28 | 116 | War and foreign news · Ships and the sea · American public life and government |
| 1798 | v0.11.38 | 19 | 118 | The envoys and France · The President, Congress and the navy · The war in Europe and Egypt |

- **Not admitted:** 301 items of these years joined the list (3,155 in all).
- **The radio:** their passages were recorded on the school PC from the ledgers before the release.

### The last thin year: 1799 (data release v0.11.39, 24 November 2026)

1799 was read by the same rule and published as built at the owner's standing word: 44 stories with 189 printings, every printing checked against its scan. As in 1773, four papers survive in July and August and 36 items are printed by all four; they are kept as the rule reads (X-1799-01). With 1799 every thin year is read: 24 years by the thin-year rule, 14 by the standard one, and 1784–1786 not reviewable.

| Year | Release | Stories | Printings | Categories |
|---|---|---|---|---|
| 1799 | v0.11.39 | 44 | 189 | The United States and France · The war on the Continent · Fleets, France and the East |

- **Not admitted:** 124 items of 1799 joined the list (3,279 in all).

### Filing corrections and the errata of 1784–1786 (data release v0.11.40, 24 November 2026)

No review reads 1784, 1785 or 1786 (Y-1784, Y-1785-86), so the archive errata had nothing for them. A side session checked them for the errata only: every masthead of their 346 issues was read on its scan (one issue is filed under the day its masthead misprints: the *New-Jersey Gazette* of Monday 13 March 1786, filed under Sunday the 12th), and a sample of 75 printings, chosen by a rule stated before checking, was read against the scans (2 misreadings change what was printed, one error in two papers: 'ſailed' read as 'failed'). The sample is a sample, labelled so in the errata; its rate is not the archive's.

The same session gathered the filing problems the thin-year reviews had found, and release v0.11.40 corrects them, at the owner's word (`pipeline/archive_data/correct_filing_thin.py`; every case is listed in the archive errata):
- **Issue dates (169 issues):** issues take the dates they print, or for a misprinted masthead the day of issue; two range-dated runs, the *Connecticut Courant* of 1773–74 and the *Royal Gazette* of Charleston of 1781–82, are dated by the last day of each range, the day they appeared, as the collection dates its other range-dated papers (C-16).
- **Pages in the wrong issue:** four pages of Vermont papers join the *New-Hampshire Gazette* of 12 January 1782; four supplements and sheets the collection lacked become issues of their own (12 pages; C-18).
- **Second scans and copies (347 pages):** twelve second scans and the 110 whole second copies filed as "edition 2" (the *Kentucky Gazette* of 1787–1793 most of all) leave the analysis, as second scans did before (C-17). Usable pages: 77,743 → 77,396.
- **The matched layer:** the moved pages were matched again at their new dates (the stored matches reproduced exactly first): 48,270 matched stories → 48,251, 164,677 printings → 164,217; 21 radio titles were recorded again. No reviewed story gains or loses a paper; 36 reviewed printings take their issues' new dates.

### The sweep check of the thin years (data releases v0.11.42 to v0.11.46, 25 November 2026)

The item finder can join the later paragraphs of a run of news to the item before them, so a single paragraph that the rule counts by its own words could stay unread. A check of 1779 and 1782 found such items, and at the owner's word ("do it") every thin year was swept again: every page for word sequences shared by four or more papers, each find read, looked up in the year's lists and counted by its own words.
- **134 eligible items** the lists did not name, in 17 years (none in 1770–1772, 1777, 1787, 1789 and 1790).
- **9 were printed by every paper that survives for their weeks**, which the rule's first part admits. Asked, the owner chose to admit them as the rule reads ("按规则收录"): 1773 the Lord Camden letter, 1775 the fire near Charlestown Neck, 1783 the brig Lucy and the frigate Mercury, 1798 two reports on the Spanish posts at the Natchez, 1799 Milan and Verona in June, the plundered treasures, and Mr. Adams leaving Berlin. Each was reviewed in a second round of its year, every one of its 38 printings checked against its page scan; one release per year (v0.11.42 to v0.11.46). 1798's category "The President, Congress and the navy" is now "The President, Congress, the navy and the frontier".
- **The other 125** join the not-admitted list (3,279 → 3,404 items): 116 eligible and not chosen, 6 lists or proceedings, and 3 that turn on private persons, listed without names.

### The data's loose ends (data release v0.11.41, 25 November 2026)

At the owner's word ("do it"), one more correction release closed what v0.11.40 left open (`pipeline/archive_data/correct_loose_ends.py`):
- **Printings missed on misfiled pages (Q-08, closed):** every page whose filing or transcription a release had corrected, 1,719 in all, was compared with every reviewed story printed in the weeks around it. Three printings join their stories, each read on its scan: Adams's reply to the House in the *New Hampshire Gazette* of 13 December 1797 (S97-034, the case that raised the question), the Havre letter in the same paper of 17 January 1798, and the King's speech of May 1776 in Purdie's *Virginia Gazette* of 23 August 1776. Their stories' topic rows were scored again; every other row was reproduced exactly first (C-15). Two more were found printed in the year after their story's and are listed, not added (Q-09).
- **Partial second copies (C-19):** the 21 left from v0.11.40 were read on the scans; 17 are whole copies after all, four hold pages the other copy lacks. 65 pages leave the analysis: 77,396 usable pages → 77,331.
- **The *Patowmac Guardian* of 12 May 1796:** its transcriptions, filed one page off, join the page map, read on the scans.
- No matched story drops, splits or changes its title; three new reviewed passages were recorded for the radio.

### What the reviews read and did not admit (22 November 2026)

By the rule "one standard, nothing erased", whatever a review read and did not admit stays visible. `pipeline/not_admitted.py` gathers it for every reviewed year from `pipeline/not_admitted.json` into one readable list and a table (in the public repository, `docs/not-admitted/`), linked and counted on How it works: 283 items at first, 304 since 1797 was read again (release v0.11.8) 388 since 1800 and 1804 were reviewed (v0.11.10), 477 since 1802 and 1803 (v0.11.12), 580 since 1801 and 1810 (v0.11.15), 2,176 since the first thin years (v0.11.30), 2,854 since the second (v0.11.35), 3,155 since the third (v0.11.38) and 3,279 since 1799 (v0.11.39), each with the number of papers, its kind and its reason.

- **Kinds:** below the rule (118), not chosen because its months and kind of news were already covered (80), digests, lists and proceedings (14), private persons (17) and other (54, most of them 1797's).
- **Complete by check:** the script stops unless every key of `not_admitted`, `for_the_owner` and `for_user_decision` in every ledger (128 keys in 15 ledgers) is listed or accounted for: 32 items a later round admitted, 11 repeats, 4 counting decisions and 2 notes on admitted stories. It also checks that each of the 122 families of 1797 that were read is admitted or listed.
- **More than the ledgers:** 44 items come from the "Not admitted" and "For you to decide" sections of the years' review notes, and 1797's list adds the families read on 6 November and not chosen.
- **Private persons** are described without names.

### Connections between stories

Connections were found the same way: search, read, then record. Passages in which two topic groups are both strong, for example shipping and European politics, were read. Fifteen connections that the newspapers state themselves were recorded, such as a decree that cites American newspapers. Each connection is recorded with its type (citation, challenge, claimed cause and so on) and the passage that supports it. Four counterexamples were kept as well, where items merely sat next to each other on a page. A connection a newspaper *asserts* is recorded as an assertion. It does not prove that one thing caused the other. Plainer links are recorded too. For example, a Greenock letter and Boyd's Bantry report were printed side by side in the same three issues, after arriving on the same ship. That is recorded as `printed_alongside` and nothing more.

## Track 3 · Matched stories for every year (automatic, not checked)

Reviewing every story, printing by printing, cannot cover 41 years, so coverage comes in two tiers:

| Tier | What it is | Checked against scans? | Where |
|---|---|---|---|
| **Reviewed stories** | Read and grouped story by story, every printing checked on its scan | Yes | Data release tables (observations, groups) |
| **Matched stories** | Found automatically: passages in different newspapers that share long runs of wording | No | Data release derived tables (`reuse_*.parquet`) |

**Who did the work (24 November 2026).** The author set the questions, the rules and the scan protocol, decided every exception, and directed and corrected the work; AI agents (Claude, and earlier Codex) did the reading and checking under them, and wrote the scripts. The site said "checked by hand" until 24 November 2026; at the owner's word it now says "reviewed", and How it works says who did what.

**How matched stories are made:**
1. The text of every usable page is turned into overlapping 5-word fingerprints, the same method used first for 1797.
2. Pages from different newspapers that share many fingerprints, and were printed within 120 days of each other, are compared word by word. A match needs at least 80 corresponding words with 70% similarity.
3. Matches that overlap on the same page are joined into one *matched story*, a family.
4. Each year is processed with a 120-day look-back, so stories that cross a new year are not lost.

**The matcher takes the transcriptions as they are.** It finds what the database's text supports. A matched story can still join two neighbouring items on a page, and printings with badly damaged transcriptions are missed.

**What the first run found (run `run:reuse-all-v1`, data release v0.5.0):**
- 310,155 matches across all 41 years, from 77,749 pages;
- 48,127 matched stories with 179,966 printed appearances;
- 32,870 of these stories are in two newspapers, 8,549 in three and 6,708 in four or more (the largest reaches 15).

Later releases change these counts: from v0.6.0 each printing counts once per page (163,926), v0.8.1 re-files printings whose transcription was stored under another page (163,841), and v0.10.2 dates the misfiled Kentucky Gazette issues as printed (48,270 stories and 164,698 printings).

**Titles (data release v0.5.1).** The shared wording often starts a few words into a sentence, so each matched story's title is read from the text printed just before it:
- It starts where the item starts, if that is within 30 words. This works for 98% of a 300-story sample and 94% of all 48,127 stories.
- A dateline place is added in front when 2 or more printings agree on it, as in "France · You would be astonished…". That happened for 20% of the sample and 8% of all stories.
- Headings above the item are not used, because they were often section names or the signature of the item before.

**Topics (data release v0.5.2).** The frozen 24-topic model from Track 1 scores the excerpt of every printing, and each story takes its strongest topic. Printings of the same story share their story's topic 89% of the time across all stories with two or more printings, and 76% in a sample of stories with three or more; chance would be about 7%. The telescope's Topic view uses these topics.

The site names each topic for what the stories in it mostly are. A check of 810 matched stories, read without knowing their topics (12 November 2026, `docs/notes/2026-11-12-topic-labels-review.md`), found that the first names fitted about half of the stories in their wedges. Those names had been given from whole pages, where advertisements are common, while reprinted stories are mostly news, so names of kinds of notice fitted few of them. The names were changed to those that fitted best in the same kind of test, for example *Courts and lawsuits* for *Court orders* and *Notices seeking people* for *Escape and capture notices*. Two wedges whose stories share only place names or personal names are called *Mixed*. Two topics that hold the same estate and debt notices share one wedge, so the ring has 23 wedges. The data release keeps the model's 24 topics and its first labels.

**Long-running matches.** Overlapping matches can chain a serial document or a long debate into one family that runs for months, for example Erskine's instructions in 1809–10 (330 pages in 12 newspapers). A family that spans more than 120 days or more than 40 pages is flagged `long_running`. The pulse page lists these separately and leaves them out of the year overview.

**On the pulse page, matched stories appear under "Matched automatically · not checked",** in one neutral colour, with a link to the original page instead of a scan crop. A **Year** menu switches between 1770 and 1810. Each year shows the matched stories that *start* in that year, so a story begun in December can run into January.

**Checks of the matched stories (data release v0.6.0, 8 November 2026).** Matched stories are not read one by one, so they were checked in two ways, and the results are stored in the release.
- **One printing per page** (run `run:printings-merge-v1`). The matcher had listed some pages more than once for a story: overlapping matches with different partner pages, or separate blocks of one page, such as neighbouring items of a news digest. 3,945 stories listed 11,400 pages more than once. Each page now counts once, so the 179,966 appearances became **163,926 printings**. Newspaper counts did not change.
- **Every printing, by machine** (`pipeline/transcription_check.py`, run `run:transcription-check-v1`, `derived/transcription_checks.parquet`).
  - Each page has two machine transcriptions, RevX (AI) and CA (Library of Congress OCR). The check asks whether a printing's passage also appears in the page's other transcription. It counts shared 4-word sequences, compared with how well the two transcriptions agree on the rest of the page.
  - 81.0% of printings are confirmed, 5.4% partly, 2.3% missing from the other transcription although it reads the rest of the page, 10.5% unreadable in the other transcription, and 0.8% have no second transcription.
  - 97.7% of stories have at least one confirmed printing. The pulse page states each printing's result in words.
- **200 stories, against the scans** (`pipeline/audit_matched.py`, run `run:matched-audit-v1`, `derived/matched_audit.parquet`; the protocol, verdicts and crop list are kept in the release's sources). The stories were drawn at random (seed 20261108). Eight AI reviewers read every printing side by side and compared one printing per story with its scan crop. Their verdicts were harmonised under one written rule (`PROTOCOL.md` version 2), and a blind second reader re-judged 30.
  - **One item:** 86% (two-paper stories 91%, three or more papers 75%).
  - **On the page:** every one of the 187 located passages.
  - **Misreadings:** about 1 passage in 5, up to 1 in 3, has a misread word that changes a fact or the sense, such as "persecution" for *perfection*, "2,500" for *3,500*, or "failed" for *ſailed*. The machine check does not catch these: confirmed printings were misread about as often as the rest.
  - So the pulse page carries a standing caution: check the scan before quoting a matched passage.
  - The reviewers were AI assistants, not an independent human reading.

**English notes (data release v0.6.1).** The 6 relation reviews and 16 date roles still in Chinese from the first pilots are now in English. The annotations are superseded; the date roles change in place, with the old values kept in the metadata (`apply_corrections.py`, `ledgers/corrections_2026-11-08.json`).

## From reviewed data to a data release

New decisions never overwrite old ones. Each round of review becomes one release:

**ledger** (the decisions) → **migration script** (applies them to the previous release) → **validation** (automated checks of counts, links, scan files and double counting: 66 for the first reviewed release, 190 for v0.6.1, 449 for v0.7.1, 1,263 for v0.10.2) → **frozen release** ([`data/`](../data)).

Earlier releases stay unchanged, so any chart can say which version of the evidence it uses. Corrections follow the same path. For example, v0.2.1 fixes one note that undercounted the length of the dropped statement. It adds a corrected annotation that points back to the old one, and the old one stays in the history.

## From groups to pulses

The pulse view is a direct translation of the admitted group records:

- **Each newspaper is a fixed point, placed by its town of publication.** 1797 has 8 newspapers in the collection, and 1776 has 16.
  - The town comes from the catalogue record (`places_json`), and its coordinates from a short table in `pipeline/build_pulse_explorer.py` (32 towns).
  - North is at the top and east to the right. Crowded coastal towns are spread out, and papers are nudged apart so names stay readable, so the layout keeps the order of places but not distances.
  - Papers from the same town sit side by side.
- **Each admitted passage is one pulse,** placed at its newspaper on its publication date. The same story in three papers makes three pulses. If one paper prints it twice, both printings pulse.
- **Colour shows the passage's role** (report, challenge, later account, document). It does not show truth or a historical phase.
- **There are no copying lines between newspapers.** We show where and when a story appeared, not who copied whom. Most printings name no source, so copying routes are unknown.
- **Seeing which pulses belong together:**
  - *Resonance:* when a paper prints a story, the papers that printed the same story in the previous 40 days glow again at the same moment. Nothing travels between them.
  - *Constellations:* hovering over or tapping a star pauses on its story. The story's papers light up with their printing dates and are joined by faint lines; everything else dims. The lines join nearest neighbours on the map, not printings in date order, and appear all at once, so they group the printings without suggesting a route. The caption says so.
  - *Filter:* "Printed in at least N newspapers" ("Show stories printed in at least N newspapers" until 23 November 2026, when it moved into the stories part of the receipt line). The matched overview defaults to 3, which removes the two-paper matches (68% of all matched stories).
- **Choosing what to follow (9 November 2026).** Nothing is hidden in menus; the page offers what there is.
  - *Years:* a strip of 41 slots, 1770–1810, drawn like the telescope's timeline. Each slot has a bar for how many newspapers survive that year, and a gold dot marks each reviewed year, 1776, 1793, 1797, 1805, 1806, 1807, 1808 and 1809. The chosen years sit in the same pale blue bracket as the telescope's look-back. Tap a year, drag across several, or choose All. A view of many years opens on all its matched stories (a reviewed year on its own opens on its reviewed stories) and puts every newspaper of those years on the map, with smaller markers.
  - *Story shelf:* the stories of the chosen years as cards (above the map until 23 November 2026; now they open from the stories part of the receipt line, and on a first visit the shelf opens by itself for a few seconds, then folds back into its part, which glows): the overviews (one for each reviewed year in view, and one for the matched stories), the reviewed stories under their year, then the matched stories (most widely printed first, or earliest first), and the long-running ones. Each card gives the reach, the dates and a row of dots for when it was printed.
  - *Topics and words:* topic chips hold the seven families of the project's topic model. A family chip chooses the whole family and opens its topics, 23 in all, as a second row to choose one by one; a family with only some topics chosen shows a half light. A find box narrows the stories by the words of their titles. Topics and words narrow the shelf and the map's overview together, so choosing "War" plays every war story of the chosen years.
  - *Speed:* Slow, Normal or Fast, as a sliding glass control (six steps until 12 November 2026). Their meaning follows the chosen years, so Normal plays them in about half a minute: for one year, a week, two weeks or a month of printing per second; for all forty-one years, four months, a year or two years. The button's title gives the exact value, and a link can still ask for an exact speed (`speed=7`, used by the exhibition).
  - *Tour:* the page plays on its own, the current view and then the next card on the shelf. Any click, tap or key holds it for 20 seconds; an open passage or scan holds it while it is read.
  - *A story opened by a link (24 November 2026):* from the Telescope's list or a star's card, Pulses plays that story as soon as it has loaded and stays on it; the tour waits until the visitor turns it on. Before, the page waited 20 seconds, played the story in a second or two and moved on to the next. One story now plays for at least 8 seconds at Normal (16 at Slow, 4 at Fast).
  - *Data:* one slim index of all years (`years/index.json`, 8.8 MB, 2.3 MB compressed) holds the newspapers, stories, printings and surviving pages; a passage loads from its year file when it is opened. The reviewed stories of 1776, 1793, 1797, 1805, 1806, 1807, 1808 and 1809 show at once, before the index arrives.
- **The archive coverage display shows which dates have pages at all.** A dark newspaper can mean the paper printed nothing on the story, or that its issues for those dates did not survive.
  - Under each newspaper: whether the archive has a page from it on the current date.
  - A coverage strip above the date slider: for each week (each day in short views), how many of the newspapers on the map have surviving pages. A low or missing bar is a gap in the archive, not silence.
  - Weeks are used because most papers were weekly. Counted by single days, most days would look empty.
- **Each reviewed year has its own overview, "All reviewed stories of 1776", "… of 1793", "… of 1797", "… of 1807" or "… of 1808", which plays all its top-level stories together.**
  - **Categories and colours:** each year names its own three categories, one colour each. Three colours is the most that stay distinguishable, including for colour-blind viewers, when any two are on screen together. So the colour shows the category, and the story's name appears under the newspaper.
    - 1776 (31 stories): *war and the armies* (11), *Britain and Europe* (9) and *independence and American government* (11).
    - 1793 (12 stories): *the war in Europe* (9), *ships and the sea* (2) and *American public life* (1).
    - 1797 (21 stories): *war, revolution and foreign news* (8), *ships, privateers and wrecks* (5) and *American public life* (8).
    - 1807 (14 stories): *war in Europe* (6), *Britain, France and American ships* (6) and *American public life and government* (2).
    - 1808 (20 stories): *war in Spain and Portugal* (7), *Britain, France and American ships* (4) and *the embargo and American government* (9).
    - The years share the three colours: blue is always war, green American public life and government, and orange Britain and Europe in 1776 and ships and the sea in the later years. An overview plays one year, so two years' categories never share the map.
  - **Fading:** a newspaper keeps the colour for 40 days after a printing, then fades.
  - **No double pulses:** each passage belongs to exactly one top-level story.
  - **A sample, not a census:** the overview shows only reviewed stories, a small part of what the papers printed, not every story of the year.

## The story telescope

**Version 2 (7 November 2026)** treats time like looking into the night sky: **the further away, the earlier.**
- **Time and depth:** the front frame is "now"; earlier stories sit further back. "Look back" sets how many years deep you see. The timeline bar, the Earlier/Later buttons and the arrow keys travel through time.
- **Drift:** lets time pass slowly. New stories arrive at the front and older ones recede into the distance.
- **Three views of the same tunnel of time**, with the stars gliding between them:
  - **Place:** the town where each story was first printed in this archive, on a face-on map.
  - **Topic:** a ring of the project's topics (23 wedges; two of the model's 24 topics share one), each named for what its stories mostly are and grouped into seven families, with a gap between families. A star sits on its topic's middle line when the story is about that topic alone, and leans toward its next topic when it mixes topics. Stories in more papers sit toward the rim. Printings of the same story agree on the topic 89% of the time. The hover card gives the topic's name with its three most typical words. For a topic whose name fits mainly the 1770s (notices seeking people, horse notices, estate and debt notices), it adds one line saying so.
    - The families are not used for colour. A spot check of matched stories in three or more papers found that only 2 or 3 of 14 "notices" were notices and 4 of 14 "other" were poems or essays; the rest were news. Advertisements were rarely reprinted across papers, and the model goes by vocabulary, so fire and bridge reports land among the property notices.
  - **Orbit:** a ring of the calendar. Because time also runs into the distance, each year becomes one turn of a spiral, so stories that return at the same season line up as streaks. A check found strong yearly rhythms for Independence Day, Thanksgiving, the President's annual speech, ice, fever and Congress, and none for fires; see [the seasons check](seasons-check.md).
- **Angle:** Front looks straight back through time; Side shows the time axis from an angle.
- **Moving around:** drag to turn the view, right-drag (or two fingers) to move it, and Ctrl + scroll (⌘ on a Mac) or pinch to zoom; since 24 November 2026 a plain scroll moves the page, so the page below the sky can be reached. "Reset view" brings back the whole picture.
- **Timeline bar:** under the view, a full 1770–1810 bar shows how many stories each month has, and which stretch of time you are looking through.
- **Search:** typing a word lights up every story that mentions it in its title or opening words, in gold. The other stories turn fainter but keep their size, because a star's size always means how many newspapers printed it. The caption says how many match, in which years, and whether they keep to a season.
- **Compare (8 November 2026):** "vs" between up to three searches gives each its own colour (amber, blue, magenta; a white star mentions more than one). The timeline shows each year's share side by side, Orbit draws each search's months as a line, and ready-made comparisons sit among the suggestions. A colour means only that the words occur, so no classifier can be wrong about it.
  - We chose this after two other ideas failed their checks. Colouring by kind of item (from the topic model) mislabelled most notices. Colouring by where the news came from, read from datelines, works for only about 1 story in 10. Where it does work, European news was a median 65 days old when first printed here, Caribbean news 32 days and American news 6.
  - France · Britain · Congress shows the clearest history: Britain leads the 1770s, France reaches 45–46% of stories in three or more papers in 1793, 1796 and 1798, Congress peaks in 1789 (29%), and Britain returns in 1807–09.
- **Controls:** each single-choice setting is a sliding glass control: tap an option, drag the thumb, or use the arrow keys. On/off buttons (Drift, the kinds of story and the Try suggestions) are separate glass capsules with a small light, lit when on. The suggestion of the current search is lit, and tapping it again clears the search. Every setting can also come from the address, for example `telescope.html?view=topic&lookback=5&angle=side&colour=off&min=4&year=1797&drift=off`, so a view can be linked or scripted.
- **The receipt line (23 November 2026):** on the telescope and on Pulses alike, one line of words above the view replaces the panel of controls and says what is shown: which evidence (with counts, such as "33 reviewed + 2,346 found by shared wording"; while a search is on, only the matches are counted), which years, which stories, how they are arranged and how they are coloured. Each underlined part opens its own controls in place, Esc closes them, and Copy link copies the view's address, which follows every change. Both instruments read `evidence` (`all`, `checked` or `found`), `years` (`1797`, `1805-1809` or `all`), `min` and `q`; the telescope adds `long=on`, and `now` with `lookback` for a stretch that is not whole years; Pulses adds `topics` and `story`. Older links (`year`, `lookback`, `focus`) still work. The site's search box in the header searches the sky in place. In Watch the line becomes the caption; the exhibition's scenes keep their own captions and show no line.
- **Music (23 November 2026):** on Pulses, a Music switch beside the radio's plays what the map shows as music while it plays, in one of three sounds chosen under Sound: Wood (wooden bars for the surviving issues, plucked strings for the printings), Piano (a recorded grand piano over soft strings, its line rising in the busier weeks) or Concerto (the piano with a flute and a clarinet); a first visit starts on Wood, and the piano and the winds load in the background while the music is on. With the music on, one year, or a story in it, plays at the music's slower paces (Slow 1.75, Normal 3.5 and Fast 7 days a second); several years keep Pulses' own paces, and turning the music off restores them. Every note is a surviving issue or a printing, nothing is random, and a thin year sounds thin. Nothing sounds and nothing is loaded until the switch is turned on; the recordings (8.9 MB: the Salamander Grand Piano by Alexander Holm, CC BY 3.0, and the flute and clarinet of the VSCO 2 Community Edition, CC0) are read beside the page first and otherwise from the audio repository, as the radio's are. The address carries `music` (`on` or `off`) and `sound` (`wood`, `piano` or `concerto`). The Radio page, called Listen in the menu since 23 November, has two tabs, Radio and Music (the owner's wish). The Music tab plays a year on its own Year control, or one of its stories from a shelf, with the first sketch's picture: the newspapers in rows by latitude, each surviving issue a dot that glows as it sounds, a story's printings as gold (reviewed) or blue rings, and a gold line for now. Its Speed is Slow, Normal or Fast (1.75, 3.5 or 7 days a second), its Sound Wood, Piano or Concerto, and it has its own Volume; it plays alone, about as loud as the voices, and nothing loads until Play. The address keeps `tab=music`, `year`, `story`, `sound` and `speed` (`station=music` still opens it).
- **Stars, arrangements and the wheel (24 November 2026, at the owner's word):** the stars looked dark, a busy town turned into a dark smear, the stars hardly grew when zoomed in, and the reviewed stars wore each year's subject colours, which meant nothing on the sky.
  - Each star is now a bright core a few pixels wide in a faint halo, whiter at its centre. Where stars overlap, the brightest shows: their light is no longer added up (a busy town burned white) or thinned (it turned into a smear), so a busy town reads as many stars.
  - Zoomed in, nearer stars grow up to four times their size on the "now" frame; their core stays small, so they read as points of light, not balls.
  - Reviewed stars are one warm white (`#ffe9c2`) and matched stars a cool grey: the two tiers of evidence, nothing more. The subjects stay on Pulses and Stories.
  - Place, Topic and Orbit, the sky's highlights, also sit on the sky itself, top right (icons only on a phone).
  - The mouse wheel scrolls the page; Ctrl (or ⌘) with the wheel, or a pinch, zooms the sky, and a plain turn over the sky says so for a moment. In the exhibition the wheel still zooms.
- **Star size (17 November 2026):** screens, rooms and projectors show the same stars very differently, so a slider (under Show until 23 November 2026, now in the colour part of the receipt line) makes every star larger or smaller for the screen in use, from 50% to 300% in steps that look about equal. The stars keep their proportions, so a bigger star still means more newspapers. The setting is kept in the browser with the others, and `size=150` gives it in the address.
- **Colour: one control, Region · Search · Off,** so a colour on screen only ever means one thing. Off is the default since 9 November 2026: in the Place view a star's position already says where its story was first printed, so region colours only repeated it. Region is there for readers who choose it. A search switches it to Search (gold, or a colour per compared search). Choosing Region or Off keeps those colours, and the matches then show as the bright stars, all searches together; the caption says so.
  - Stars keep the same size in every colour mode. Coloured stars are drawn with a steeper glow than plain ones, measured on screen within about 6% of a plain star's width. Before this, region stars were drawn up to 1.3 times as wide, single-search matches 1.5 times and compared matches 1.8 times.
- **Region colours:** each star takes the region of the town where its story was first printed in this archive.
  - Violet is New England, aqua the Middle States, and orange the South and West (Washington, Virginia, Kentucky and South Carolina).
  - Three hues is the most a scatter can carry and stay distinguishable for colour-blind readers; the three were checked on the telescope's background.
  - The colours show the shape of the archive: in the 1780s and 1790s most stories were first printed in the Middle States, and after 1800 most in the South and West.
  - Region colours are drawn one over another, not added, so overlapping regions never mix into a false colour.

Version 1 (below) is kept as `telescope-v1.html`.


`telescope.html` shows every story at once as a field of stars: 48,127 matched stories plus the 21 reviewed ones (48,270 and 98 since data release v0.10.2; 143 reviewed since v0.11.4, 199 since v0.11.6, 207 since v0.11.8, 243 since v0.11.10, 280 since v0.11.12, 315 since v0.11.15, 588 since v0.11.30, 719 since v0.11.35, 787 since v0.11.38 and 831 since v0.11.39).

- **Left to right:** the date of first printing.
- **Up and down:** the average latitude of the towns whose papers printed the story, north at the top. A small fixed scatter, up to 0.12°, keeps stories printed by the same papers from stacking into a line.
- **Size and brightness:** the number of newspapers.
- **Colours:** reviewed stories keep their category colours, and matched stories are grey-blue and labelled "not checked".
- **Moving around:** zoom and pan through time. The latitude axis fits the stars in view.
- **Opening a story:** click a star (or tap it twice on a phone) to open it in the pulse view with its printings and passages.
- **Accessible list:** a "Brightest stories in view" list gives the same stories as plain links.
- **Reading it with care:** the field follows the surviving archive. Where few papers survive (for example the South, or 1785–86), there are few stars. That is a gap in the collection, not proof that nothing was printed.

### One population of stories (11 November 2026)

Reviewed stories and matched stories used to be shown as two separate worlds, so a story found both ways appeared twice: once as a checked star and once as an automatic one. The build now pairs each reviewed story with its *twin*, the matched story that holds at least half of its printings on the same pages. 85 of the 98 reviewed stories have one, and six matched stories are the twin of two reviewed ones (the computer joined items the reviewers kept apart).

- The sky draws each pair once, as the checked star: 48,289 stars instead of 48,368.
- A link to a twin opens the reviewed story, on the telescope and on Pulses, and the Pulses shelf lists the story once.
- The telescope's "Reviewed / Matched" switches became one, **Reviewed only** ("Checked by hand only" until 24 November 2026), because the reviewed stories are a small marked part of the stories found, not a second set. Long-running texts, all found automatically, step aside with the rest.

### Watch mode (11 November 2026)

A **Watch** button on the telescope and on Pulses turns the current view into the exhibition's look in place, full screen and without controls: the sky drifts, or the stories play one after another. Esc, or Exit in the corner, brings the controls back as they were; `?watch=1` opens a link in it.

### Select, then act (11 November 2026)

A click on a star used to mean two things: with the radio off it left for Pulses, with the radio on it added a voice. Now a click always *chooses* the star. Pointing previews it; the chosen star's card stays beside it, so its facts no longer depend on hovering. The card offers three actions:

- **Hear:** the announcer's town and date, then the recording. With the radio off it plays on its own; with the radio on, choosing a story already plays it in full.
- **Follow it in Pulses:** the story paper by paper (a double click does the same).
- **Trace a word:** up to three words of the title, each with its number of stories. A tap runs the telescope's search on that word: its stories light up, with their yearly shares and season.

The words offered are not simply the rarest. The build (`trace.json`) keeps a title word only when the stories that mention it are spread over the years, or over the months, unlike the archive's stories as a whole (a G-test against all stars, p < .001). A word spread like the archive would only retrace how much of the archive survives, the coverage problem this project keeps apart from attention. A check of 30 stories showed why the test matters:

- Ranking by rarity alone offered words such as *favored*, *recently* and *perusal*.
- With the test, the first word offered was a fitting theme in most cases: *privateer*, *Havana*, *Lisbon*, *Nelson*, *Claiborne*, *Ratisbon*, *Hawkesbury*.

Of all stars, 95% offer at least one word. A word can still have two senses (Captain *Snow* and snow), which the matches show.

Pulses has the same actions under its map. Hear reads the printing chosen now, and the trace words open the sky with that word traced and the story chosen.

### One time window (11 November 2026)

The telescope's timeline showed the stories in the sky, but not the archive behind them. A thin stretch of sky could therefore be read as a quiet time when it was a gap in what survives, the coverage problem this project keeps apart from attention.

- **A second row.** The timeline now shows, under the stories by month, the newspapers that survive each year in this archive, with a gold dot for each reviewed year. Each row has its own scale.
- **The same bars as Pulses.** These are the bars of the Pulses year strip. Both pages draw the stretch in view as a bright bracket and the moment ("now", or the date the pulses have reached) as a bright line.
- **Naming the year.** Pointing at the telescope's timeline names the year under it: its surviving newspapers and pages, and the stories in the sky first printed that year.

Each page keeps its own way of moving through time: the telescope moves "now" (Drift moves it on its own), and Pulses chooses years and plays them.

### Waves (11 November 2026)

The project began with the question of whether problems keep coming back. A scan of cycle lengths (`pipeline/check_cycle_lengths.py`) found that the year is the only fixed cycle in this archive. A week shows only the printing days, and the other peaks are echoes of the year. Many things come back irregularly instead, in waves.

The telescope's search now says how a word comes back, for example "comes back in waves: 1794; 1796; 1798; 1801; 1808–1810" for *embargo*. A gold line over the timeline marks the wave years.

- **Thin years:** a year is judged when it holds at least a fifth of a typical year's stories in view. Thinner years are named "too little archive to judge", never quiet.
- **Wave years:** a wave year has at least 3 matches, twice the word's usual share, and more than chance would give (P < .05).
- **Checked against known history** (`pipeline/check_waves.py`, [the waves check](waves-check.md)). The rule found the Tripoli war (1801–1805) exactly, both US embargoes, the Algiers crisis of 1793–1797 and the great fever years.
  - **The extra embargo waves are European crises** (1796, 1798, 1801). The rule traces the word, not the policy.
  - **Fire, the control,** shows at most one borderline year.

### Findings (11 November 2026)

The site offers more than its instruments. In the owner's words, it is also rigorous research with results, storylines assembled from what the papers printed, and the story of how it was made. The first of these now has a page of its own: **Findings** (`findings.html`, in the menu after Listen).

**What each finding gives:** its claim in plain words, one chart, how sure it is, what it does not say, and doors into the instruments. The source comes first, because every other finding stands on it:

1. **A thin sky is a gap in the archive, not silence.** 1784–1786 have 5, 2 and 2 surviving newspapers.
2. **About one passage in five has a misreading that changes a fact.** This comes from the 200-story audit, with a range from the reviewers' own calls to the strict rule.
3. **The Declaration reached 14 newspapers in 21 days.** Every printing is shown as a dot.
4. **The embargo came back with every crisis.** These are the waves.
5. **Fever came back each late summer; fire kept no season.**
6. **The year is the only cycle this archive keeps.** This is the scan of every cycle from 6 to 400 days.
7. **Every four years, from 1800.** These are election stories by year: a pattern to read, not a tested cycle.

**The rest of the page:** open questions (false news has no denominator; who copied whom; a printed share is not attention; why things come back), and links to the checks and the earlier reports.

**Where the numbers come from:** the build computes them each time (`pipeline/findings_parts.py`). It uses the sky's stars, the year index, the Declaration's printings, the audit's summary and the cycle-length check's output (`check_cycle_lengths.py` writes `cycle_lengths.json`). None is typed in.

**Charts:** inline SVG with a tooltip on every mark and the numbers in a table under each chart. Gold marks what a finding is about and slate the rest, as on the telescope's timeline.

### Notebook (11 November 2026)

The last of them, the story of how the site was made, has a page of its own too: **Notebook** (`notebook.html`, in the menu after Findings) tells it as it happened.

- **Phases:** beginnings; building the instruments; generosity and care; voices, reviews and the archive's own errors; rethinking.
- **Entries:** each is dated, with its kinds (decision, wrong turn, difficulty overcome, care, discovery, encouraging moment, purpose, frustration), what it changed (links into the site) and its source.
- **The maker's words:** quotes appear in gold, as written. A filter shows one kind at a time, such as only the maker's words or only the wrong turns.

**The ledger:** the entries live in `pipeline/notebook.json`, written as the work goes on rather than from memory later. The build (`pipeline/notebook_parts.py`) renders the page and checks every entry: a known phase and kinds, date order, a quote only under the kind "words", and links that open pages of the site.

### Threads (11 November 2026; called Stories until 24 November)

The second of them, storylines assembled from what the papers printed, has a page too: **Threads** (`stories.html`, first in the menu). It was called Stories until 24 November 2026, when the owner renamed it: elsewhere on the site a story is one printed text, a star, and a thread runs through several of them. A thread puts the printed pieces of one affair in the order the papers printed them; the ledger and the build still call each one a storyline. The first is the Chesapeake affair of 1807: eleven pieces in six acts, 101 printings in 10 newspapers, from the account of the attack (26 June) to the verdicts of November. Each piece is a reviewed story of 1807; together they are the sub-stories of three parents (the Chesapeake affair, Commodore Douglas and the Mayor of Norfolk, and Congress called early). The second (12 November 2026) is the King and Congress in 1776, in their own words: eleven pieces in six acts, 94 printings in 16 newspapers, from the King's speech of October 1775 (printed in January) through the Commons on the bill to stop American trade, Congress's resolutions and the Declaration, the King's closing speech and his commissioners' offers of pardon, to the meeting on Staten Island and the commissioners' declaration of 19 September. Its chart shows how long news took to reach these papers: two to three months from London for the King's speeches and the Commons (56 to 81 days), one or two days for Congress's resolutions. The third and fourth (24 November 2026) are the embargo in 1808 (twelve pieces in six acts, 81 printings in 10 newspapers, from the Embargo Act's printings of January to the House committee's report of November) and the Erskine arrangement of 1809 (ten pieces in six acts, 97 printings in 10 newspapers, from the notes of April to the President's proclamation of 9 August, which put trade with Britain back under the acts that had suspended it). They were chosen from a survey of every reviewed year for affairs in which every piece has a printing found faithful against its scan; Louisiana in 1803 waits on one letter, the Spanish minister's of 10 March, none of whose printings is faithful. Four more (24 November 2026) come from the years reviewed by the thin-year rule: Boston and the Congress in 1774 (thirteen pieces in six acts, 74 printings in 7 newspapers, from the Boston Port Act in May to the Provincial Congress's thanks in December), the King's commissioners and Congress in 1778 (fourteen pieces, 79 printings in 8 newspapers, from Lord North's draught bills in April to the two manifestos of the autumn; two of its acts set the commissioners and Congress side by side), from the Cowpens to York in 1781 (eleven pieces, 62 printings in 7 newspapers, the generals' letters and proclamations from both sides) and the envoys at Paris in 1798 (fifteen pieces, 73 printings in 7 newspapers, from a Paris report printed in January to the President's speech of December). They were chosen from a survey of the 24 newly reviewed years; the Constitution (1787–88) and the British treaty (1795–96) would each cross two years, and since 24 November 2026 a thread may cross years (each piece is read in its own year's data), so they could be told once their pieces can be quoted. The page lists all eight by year, each with the number of reviewed stories it holds, and each card names the reviewed story it belongs to; Home still offers the Chesapeake thread. The same evening, at the owner's word, the embargo thread became the first to cross a year: the embargo, 1808–1809 (seventeen pieces in eight acts, 118 printings in 14 newspapers, from the Embargo Act's printings of January 1808 to the act of June 1809 that continued non-intercourse). Each thread now opens with a chart of its reviewed stories on the same time line as the chart of its pieces: across, the day each was first printed; up, how many newspapers printed it; numbered as the rows below, joined in order, among the other stories of those months in the telescope's colours.

- **Each piece:** what it says; its opening as one paper printed it, beside the scan; how the papers set it (headings, lead-ins, changed words), from the scan check's notes; and every paper that printed it, with a door into Pulses.
- **Each act:** a short paragraph that uses only what the papers printed; at most one note on the machine's reading (in Act III, the Norfolk heading "WAR INEVITABLE!!!", which the machine transcription reads as "NECESSARY INFORMATION!!"); and doors into Pulses, the telescope and the radio.
- **Perspective without guessing:** the commodore's letters and the town's answers are set side by side, because they answered each other in print. The other perspectives are the papers' own settings. Nothing says who copied whom.

**The ledger:** the storylines live in `pipeline/stories.json`, written for each affair, not generated. The build (`pipeline/stories_parts.py`) checks each one against the data release and the scan verdicts before rendering it. The pieces must be the sub-stories of the named parents and the named single stories, told whole. Each opening shown must come from a printing located on its scan with a faithful transcription. Every phrase in quotation marks must appear in a printing, in the group's reviewed description or in the scan check's notes on that printing. Dates and counts in the paragraphs are filled from the data, and each door must open a reviewed story. Pulses and the telescope link every story a thread tells ("Read the thread").

### Home: one question (12 November 2026)

Home follows the order in which a visitor comes to understand the site, without becoming a form. Below the stars it asks one thing, "What do you want to see?", and each of its six answers opens the instrument and the arrangement that show it: where a story started (the telescope's Place view), what it was about (Topic), when in the year (Orbit), how it spread (Pulses), how many over time (the telescope from the side) and what a day sounded like (Radio). Everything else is chosen later, on the instrument, when it changes what is seen.

Before any pattern come three facts about the source, shown as facts: what the archive is (110 newspapers, 77,396 usable pages since release v0.11.40; 77,743 from v0.11.13), how much of it survives each year (a small bar chart; two papers for 1785 and 1786), and the two kinds of evidence (found by machine, or reviewed against the scans), with how often the machine's reading changes a fact. Then the findings about what came back and how a story travelled, each with a door into the view that shows it; the Chesapeake thread; and the notebook. The page is written by `pipeline/home_parts.py` from the build's own numbers and the Findings page's titles and doors.

### What we found wrong in the archive (12 November 2026)

Reading the papers against their scans turned up errors in the archive itself, which the people who built the dataset may want to correct at the source. `pipeline/archive_errata.py` gathers them from the checks' evidence and the reviewed years' scan verdicts into two tables, [`filing.csv`](archive-errata/filing.csv) (242 issues: 133 with transcriptions filed under the wrong page, 108 filed under the wrong date, 1 second scan filed under another day) and `transcription.csv` (111 reviewed printings whose transcription changes what was printed, 28 of them by leaving printed text out), with a README. The Findings page sets them out in plain words (`findings.html#archive`), and the public repository carries the tables in `docs/archive-errata/`.

### An appendix of what was handled differently (13 November 2026)

At the owner's word, everything handled differently from the reviewed stories is shown, not only recorded: How it works ends with an appendix (`method.html#appendix`), written from `pipeline/appendix.json` by `pipeline/appendix_parts.py`. It has three parts: stories printed in several papers but not shown as reviewed stories because they turn on private persons (the 1776 committee notices, two 1793 reports, three 1806 stories); two 1797 candidates once held back for framing and not read yet; and the four reviewed stories whose excerpts stop short of a private person's name. Each item says what kind of text it is and why it was handled differently, in plain words that do not repeat private persons' names, and lists its printings with links to their page scans. The build checks every printing against the release (its page exists and is printed in the item's year) and every excerpt note against its reviewed group.

**Three diagrams on How it works (23 November 2026).** At the owner's word, the page also shows three diagrams: from a scanned page to a star in the sky, how a year is read (the admission rule), and what a story is made of, the last following one example, Congress's resolutions opening the ports in 1776. They are drawn when the site is built, from the build's own numbers (`pipeline/method_diagrams.py`), so they stay current as years are added; the build stops if the example changes.

### The simplification: one ladder, three views (1 December 2026)

By the end of November a first visit met a menu of seven words, three instruments that overlapped (the Telescope, Pulses and the radio) and two long reading pages; Threads alone ran to about 158 laptop screens. The owner asked for a site a newcomer understands at once, and decided what goes. The site now follows one ladder, **a printing → a story → a thread**, with one view for each step: the sky (every story), the story, and a thread.

- **One story view** (`pipeline/story.js`), the same wherever a story is named. In order: its tier (AI-reviewed or Matched by algorithm, in the words of 2 December, below), its title, one sentence of counted facts, where and when it was printed, its words beside the scan, and every printing as a table.
  - *Where and when it was printed:* a row per newspaper, north at the top, time across. A small dot is a surviving issue, a large dot a printing, an open ring a printing of part of the text or of a summary, a diamond the day the text is dated. Play lets the days pass. It draws no lines between newspapers.
  - *Its words beside the scan:* one printing at a time, with what the scan check found (the transcription matches the scan, has small misreadings, or changes the text) and the misreadings themselves. Under the table come the newspapers that have issues from those days and no printing of the story.
  - *Its data:* the build writes one file per reviewed year, `reviewed/YEAR.json` (`pipeline/story_data.py`), with each printing's scan-check grade and misreadings from the reviews' verdict files, and the day a thread's piece is dated. 6,387 of the 6,500 reviewed printings carry a grade; the first two readings of 1797 left none. Matched stories are read from `years/YEAR.json` as before and are shown as the passages the machine matched, not checked.
- **The Telescope:** a click on a star opens its story beside the sky. The small card it replaces showed neither words nor scan, so most reviewed stories could be read only on Pulses. The sky and its timeline stay in use beside the story; on a phone the story covers the sky until it is closed. The list under the sky opens a story the same way, and the address keeps it (`story=`). A link may also name one text of a story (one of the 354 sub-stories of the reviewed years, which are not stars): its story opens with that text lit.
- **Pulses is retired.** What it showed, each newspaper lighting up on the days it printed a story, is the middle of the story view. `pulses.html` still exists and sends every old link on: one that names a story opens that story, one that names years opens the sky on those years.
- **Threads in three layers:** the list of threads (one sentence and a small line of stars each); one thread (its sentence, its chart, a numbered list of its pieces under short headings); and a row, which opens the story view with that piece's text lit. On the laptop the list is about one and a half screens and a thread about two and a half. The acts' paragraphs are still checked by the build and no longer drawn. Each thread has one new sentence in the ledger (`one`: at most 30 words, its quoted phrases checked against the printings).
- **Listen** is the music only. The radio is no longer a page, a tab or a switch in the header; a story is read aloud from its own Hear button, with the same recordings. The Telescope's tool for hearing an area went with the switch, because nothing else could turn the radio off again. A way of hearing the site made for visitors who do not see the page is planned as a round of its own.
- **The menu** has four words, the tool first: Telescope, Threads, Listen, How it works. Findings and the research notes are in the footer. The Notebook is still built, but no page links to it.
- **Home** is a first screen (one sentence, the two tiers of evidence with their colours, one button) and four blocks (three until 4 December 2026), one per scroll and unnumbered: the sky, one story, a thread, a finding. The six questions and the cards left it.
  - *One sky behind the words, which changes with the scroll:* the same stars by Place, by Topic and by Orbit (the Telescope's three arrangements, with its own control, which shows which and chooses one); then the tour story's printings lighting up town by town, day by day; then that story's thread, its reviewed stories set out in the order first printed. The owner asked for it after the first build, whose sky drifted through the years in one arrangement: the picture should change as the page is scrolled, and Topic and Orbit, highlights of the site, should be seen on Home too.
  - The sky on Home is a sample: the 4,500 stories printed in most newspapers. With reduced motion each state stands still; on a phone the sky is a band that stays at the top while the words pass under it. On a large screen the picture, its labels and the words beside it are all drawn larger.
  - Each state has an address: `index.html#the-sky`, `#sky-topic`, `#sky-orbit`, `#one-story`, `#a-thread` and `#a-finding`.
  - *A finding, the ladder's fourth rung (plan step 27, 4 December 2026; the owner, of a sketch: "按草图做").* After the thread, one more block: "See what comes back". The sky stands back to all forty-one years around the ring of the year, and the fever stories of finding 5 stand in it in gold, the colour of what a search found; the words give the finding's own number and lead to it in the Telescope (`telescope.html?finding=5`) and to all the findings. The sketch drew nine years, 1797 to 1805. Counted before building, 73% of the fever stories of those nine years (43 of 59) were first printed from July to September, while the sentence gives 63%, of all 87: the picture would have shown a stronger season than the words state. So the picture holds every story the finding counts (the owner, shown the built pictures and asked: "可以"). All 87 are matched stories, and the line under the picture says so, as the thread's line says "AI-reviewed". Each is a solid gold point in its halo, because a dimmed warm-white star (an AI-reviewed story) could be taken for a faint gold one. The sentence and the stories come from `pipeline/findings_parts.py` (`home_finding()`), by finding 5's own search; the build stops if Home's finding is not one of the sky's or does not hold all its stories. Once the sky of this block has arrived it is not drawn again until something changes.
- **A tour on the pages themselves** (Home's button; `telescope.html?story=…&tour=1`), in six steps: the whole sky; one star named and kept in view; the same stars by Topic, then by Orbit; its story opened and played; then its thread, on the Threads page.
  - Every step waits for the visitor: Next and Back in a card low on the screen, or the → and ← keys; End tour or Esc gives the page back. Each step is an address (`tour=1` to `tour=5`), and the tour starts from Place whatever the browser remembered.
  - A ring with the story's name stays on the star, and a dotted trail follows it while the stars change places. On Threads the story's row is framed and its mark on the chart pings.
  - The first design, of the same day, let the steps pass by themselves under a thin bar. The owner's notes from a 27-inch screen (the bar small and its Next hard to find, no way back, the first steps skipped after a visit to Orbit, the star's mark late and faint) led to this one.
- **The exhibition** keeps seven scenes. In the two story scenes the story stands beside the sky and its days play again and again; the last scene is music from the newspapers of 1776.
- **What stayed:** the two tiers of evidence are kept apart in every view; every view is still an address, and old addresses still arrive; nothing runs on a server; no colour was added.
- **Size:** the site does not grow. The per-year files (11.3 MB) take the place of the Pulses page (11.5 MB), and `data.json` (15 MB), which no page reads any more, stays out of the public copy: the build still writes it for `archive_errata.py` and `audio_render.py`, and the export leaves it out.
- **Checked:** every link between the site's pages (387), every kind of old link, and every page at three screen sizes (1333×633, 1920×1080 and a phone), with no page error and no page wider than its screen. Threads went from 158 laptop screens to 1.7 for the list and 2.6 to 3.5 for a thread.
- **Left for later rounds:** the batch of marks and names, How it works in three depths, the place of Findings, and Listen for visitors who do not see the page.

The plan, the sketches and the measurements are in `docs/notes/2026-12-01-simplification/`.

### After the owner's first look: the tiers' words, Home's heading, one scale for every screen (2 December 2026)

The owner looked at the build of 1 December on a 27-inch monitor and on the laptop, and asked for three things.

- **The words for the two tiers.** Home's first screen said "840 reviewed against their page scans · the rest matched by machine, not checked". The owner found it confusing, "even for me". The act had two words (reviewed, checked), and "by machine" on the second line suggested that people had done the first, when AI agents did both.
  - The owner proposed "840 AI reviewed against source page scans, N ML matched using traditional OCR outputs" and asked whether that was correct to say. It was checked against the pipeline before it was used.
  - The first half is right: AI agents compared every printing with its page scan.
  - The second half needed two corrections. The matching is a fixed rule that finds runs of the same words, not a trained model. And it read the dataset's newer AI transcription for 98% of the pages (76,250 of the 77,749 usable pages of the first census), and the Library of Congress's OCR for the other 1,499.
  - So every legend and definition now says **AI-reviewed against the page scans** and **matched by algorithm, not reviewed**. Home gives both with their numbers, 840 and 47,550, which add up to the stars of the sky.
  - The act has one verb, review; "compared with its page scan" says what it consists of. "Check" is kept for what is a check: the scan check of one printing, and the two tests of the matching.
  - *The short name followed the same day.* The first version kept "Reviewed" on buttons, counts and headings, and "a reviewed story" in sentences. Asked whether those should change too, the owner said to change them. So the tier is named AI-reviewed wherever a visitor reads its name: "AI-reviewed only" on the Telescope's switch, "9 AI-reviewed stories" in a thread's row, "AI-reviewed stories" as a heading of How it works and in its diagrams. "Reviewed" alone no longer names the tier. What stays: "not reviewed" for matched stories, since nobody reviewed them, and the verb ("reviewed by AI"). The second tier's short name stays Matched. Addresses keep their spelling (`evidence=checked`), so every old link still works.
  - Reading every sentence for the name found six that were no longer true, and they were corrected with it.
    - How it works still said that every printing "on the pulse page" links to its page; it is the story that does, since Pulses came down.
    - It still described the Radio switch over the sky, which no page has carried since 1 December; that paragraph is gone, and hearing a story is told under Hear.
    - The Telescope's notes said that a reviewed story "usually also appears as a matched star"; since the twin rule the sky draws it once, as the AI-reviewed star, and the note now says so.
    - Listen's description for search engines and link previews still offered the newspapers "read aloud by your browser"; it now describes the music.
    - The appendix said a reviewed story gets "a voice on the radio"; it gets a recorded voice.
    - One thread's closing note still called a thread a "storyline".
  - *How the name was checked.* After the build, a script read the built pages for "reviewed" standing alone as a name: their text, their attributes, the strings of their scripts, and the text each page shows in the 176 states of the whole check at five window sizes. Only the Notebook, which no page links to, still has it; it keeps the words of its time.
  - This sets aside a decision of 24 November, when the owner turned down "AI-checked" as a label because it read as distrust. With both tiers named by how they were made, the owner now writes "AI-reviewed".
  - How it works says the two facts where it explains matched stories. That section is now headed "by algorithm · not reviewed", and "How matched stories were checked" became "How the matching was tested". The sentence that sent readers to the pulse page for each printing's result now points to the data release.
- **Home's heading follows its sky.** The sky's block kept one heading, "Every story at once", while the picture behind it changed. The owner: "we cannot just change the views but the main texts looking like not adjusting at all".
  - The heading now ends with the arrangement in view: "on the map", "by topic", "around the year". The new words come up from below when the page goes down, and from above when it goes back up.
  - The Place · Topic · Orbit control still runs sideways while the page scrolls down. The owner noticed it and left it open. It stays, because it is the Telescope's own control and is met again there; the heading's moving line gives the vertical cue.
  - On a phone the first screen's two tier lines pushed the page wider than the screen once they grew longer. Each line now wraps, with its dot beside its first line.
- **One scale for every screen.** The owner: "we need to fit multiple screens. not just focusing only on one." Step 10 had enlarged the tour and Home for a large monitor and left every other page at laptop size.
  - *The rule.* The page's root font size grows with the window: 16 px up to a window 1,700 px wide, 20 px at 2,560, 24 px at most, and never more than the window's height carries, so a wide, short window stays smaller. Every length of the site is written in rem, so a whole page grows with its root. On a large screen the site looks as it does on a smaller one, larger, as it would under the browser's own zoom.
  - *The conversion.* `docs/notes/2026-12-01-simplification/dev/scale_convert.py` rewrote 1,442 px lengths in `pipeline/site.css` and the page templates. New styles are written in rem.
  - *Left in px on purpose:* hairlines; the breakpoints of the `@media` rules; and text inside drawings that have their own units, because an SVG with a viewBox already grows with its box.
  - *What the scripts draw* follows the same scale. The Telescope's stars, labels and timeline, the story view's strip and the music's picture are drawn in design pixels and shown at the page's scale. The pointer, the tip beside a star, and the tour's ring, name and trail convert between the two.
  - *Home* had a type scale of its own since step 10. It became this rule; Home's headings and the tour's card keep their own growth on top of it.
  - *Below 1,700 px nothing changes.* This was checked element by element (below), so the laptop and the phone show exactly what they showed.
- **How the scale was checked.** Two comparisons, both by script, of a copy of the pages kept from before the conversion against the converted pages:
  - *The same at scale 1.* At 1333×633 and at 390×844, every element of 16 page states has the same box and the same font size before and after: 9,153 elements at the laptop size and 8,859 at the phone's. Only running animations differ.
  - *As a zoom above it.* At a larger window, each converted page is compared with the kept page in the window a browser zoom would make of it, enlarged by the scale: 2560×1440 against 2048×1152 × 1.25, 3840×2160 against 2560×1440 × 1.5, 1920×1080 against 1804×1015 × 1.064, and six more sizes between and beyond them (1760×990, 2048×1152, 2304×1296, 3072×1728, 3440×1440 and 2560×1080).
  - *What the check found, now fixed:* the text of a thread's chart was enlarged twice; and at scales that are not whole numbers, "1 year" and "Look back" in the Telescope's bottom bar broke into two lines, because the bar was short of room by a fraction of a pixel.
  - *What it cannot see* is what a canvas draws. Those were compared by eye, each converted page beside the kept page enlarged: the sky in its three arrangements, a story open, the tour, the music's picture. The pointer was tested by script: at three sizes, every tip that came up belonged to a star within the hover's reach of the pointer.
  - *The exhibition and Watch* follow the same rule and passed the same two comparisons.
  - *Not checked:* a real large monitor (the windows were emulated); touch; the frame rate on a real graphics card at the larger sizes.

### One meaning for each colour (2 December 2026)

The owner's rule of 24 November: a mark, a colour or a word means one thing on a page and the same across the site. An audit that week listed where the site broke it, and its fixes were put off. The simplification then removed most of the list with Pulses and the radio. Six places were left. The owner saw each drawn as it was and as proposed, and said to adopt them.

- **The rule.** Warm white is AI-reviewed. Cool grey is matched by algorithm. Gold is what a search found, or what a chart's caption picks out. Pale blue is "now". Blue is a link or a control. No colour was added: each is one the site already drew.
- **The six places.**
  - *Listen's picture.* A printing's ring was gold if its story was AI-reviewed and blue if it was matched. The rings take the sky's two colours, and so do the dot in the list of stories and the words of the key.
  - *The dot over a year that has AI-reviewed stories,* on the Telescope's timeline and on Listen's year strip, was gold, the colour of a search's bars just above it. It is warm white; the bars stay gold.
  - *The line of "now"* was gold in Listen's picture and blue in a story's strip. Both take the timeline's pale blue.
  - *The star being read aloud* wore a gold ring, and the box of its words a gold edge and heading. The ring is now dashed, in the white of the chosen star's rings, and the box is white.
  - *How it works* drew the AI-reviewed tier in green: its pill, the boxes of its three diagrams, their captions in mint, and three dots in the colours that the years' categories once had on the sky. All are warm white, with one dot, and "840 in colour" became "840 warm white".
  - *Findings.* The printings of the Declaration, an AI-reviewed story, were gold dots. They are warm white. Gold stays in the other charts, where the caption says what it picks out.
- **What the real pages asked for beyond the drawing.**
  - *Stronger rings.* A ring was drawn at 30% of its colour until its day is played, and at 55% after. Gold and blue could be told apart that faint, by their hue. Warm white and cool grey are both near grey and looked the same. The rings are now drawn at 55% and 80%.
  - *Where the dashed ring stands.* The star being read is usually the chosen star, which already wears a solid ring and a faint one outside it. The gold ring sat between them; in white, three rings crowded. While the star is read, the dashed ring takes the faint ring's place.
  - *The example in the second diagram.* Its star, its nine printings and the nine newspapers' chips were green, the colour its category had in 1776. They are warm white, as the sky draws them. The dot beside "CATEGORY · 1776" is gone: a category has no colour on the site any more (the sky dropped those colours on 24 November, and Pulses, which kept them, came down on 1 December). It is named in words.
- **How it was checked.**
  - *The validator* was run again on the four sets of colours that sit together. The two tiers are 19.2 apart (17.4 in the colour-blind simulations); a search's gold and the white ring, 15.6 (15.3). Two pairs are close: the warm white dot and the gold bar, 8.4 (8.2), and the warm white ring and the pale blue line, 9.8 (8.6). They are told apart by shape and place: the dot and the bar are in different rows; one is a ring, the other a line. These colours are near-whites and greys on purpose, so they fail the validator's lightness band and chroma floor, which are made for coloured series.
  - *The pages.* Before the build each place was looked at beside its old picture. After it, 18 states were photographed at 1333×633, 390×844 and 1920×1080, and a script read each mark's colour from the page. What a canvas draws was compared by eye.
  - *The whole check,* as after the tiers' names: 176 states at five window sizes, no page error, no page wider than its window; all 390 links between the site's pages arrive.
  - *Not checked:* a real large monitor, touch, a screen reader, and how the two tier colours read on a projector.
- **Left as it was:** gold small headings, the current page's underline, the years in the list of threads and Listen's Play button, which are text and controls; gold in Findings' other charts; the colours of regions and of compared searches.

### Home on a phone: a fade in place of the line (2 December 2026)

After the publish the owner looked at Home on a phone. The edge between the sky and the words was too sharp; a fade would be better, "and more artistic".

- On a phone the sky is a band that stays at the top of the screen, and the words pass under it. The band ended in a line, each block of words began with another, and moving words were cut off at the band's edge.
- Both lines are gone. Under the band a strip stays with it: the band's own dark ground, thinning to nothing. Words dim as they come up to the band and are gone when they reach it.
- The words rest just below the strip, so nothing is dimmed while the page stands still.
- The strip's height follows the screen's: 45 px on a screen 844 px high, 22 px at 640, 48 px at most. A taller strip on a small phone pushed the first screen's button further off the screen.
- Nothing changes in a window wider than 720 px, where the sky lies behind the words.
- *Checked* at three phone sizes, standing and moving, at the breakpoint (720 and 721 px), and Home at five window sizes; all links arrive. *Not checked:* touch on a real phone, and Safari on an iPhone.

### Four more notes on the published site: the tour and one card of Home (2 December 2026)

- **The tour names what the ring writes.** Its Topic step said the story was "now under Federal government", the topic's name; at a phone's size the ring writes only the seven families. It now says "under Politics".
- **The Orbit step is seen a little from the side.** The owner wanted the view turned "after a second or longer", to suggest that the sky has depth, without inviting the visitor to stop the tour and play. The stars go to their places first; then the view turns, by a little over half the angle of the Side view, with no word about it. It stays while the story is open, and returns to the front on Back and at the tour's end. A visitor who has turned the sky is left alone; with reduced motion the view is turned at once.
- **Home's card of the two kinds of evidence.** The machine's misreading, "slaves", was gold, which by the rule of the same day is a search's colour, not an error's. The owner also proposed a third word. The card now shows one word three times: as printed ("ſtaves"), as the machine read it (in the grey of what is not reviewed, with the wavy line of a misspelling) and as the review read it on the scan ("staves", warm white).
- **The tour ends with something to do.** Its last card, on the Threads page, offered to read the thread or to explore the sky. The owner asked whether to offer a search or the way back to Home. The main button is now "Try a search": it opens the sky with its search open and its ideas to try (`telescope.html#search`, a new address). "Read the thread" stays, quieter. Home is one tap away at the site's name, and is where the visitor came from.
- *Found on the way:* with the view turned, the star's name ran under the camera's buttons on a phone; it now stops at them.
- *Checked* at four window sizes, with the keys for Back, Next and End, and by the whole check (176 states, no page error). *Not checked:* the reduced-motion path, and the keyboard staying down on a real phone.

### A story on a phone, and reading it aloud (2 December 2026)

With a matched story open on a phone, the owner found three things wrong: the story "takes the full screen like jumping to a new page", with its close button "hidden among many other buttons"; Hear was easy to take for Play and hard to find; and Hear gave "the year and then ... background noise", with nothing read.

- **Why nothing was read.** Only the printings of AI-reviewed stories have recordings of their words. For any other story the announcer gave the town and the date and the words were shown on the sky, over the town's sound. On a phone the open story covered the sky.
- **A sheet, not a page.** On a narrow screen the story now comes up as a sheet and leaves a strip of sky above it. The page moves so that the chosen star stands in that strip, and moves back when the story closes. A tap on that sky closes the story.
- **Close has its own corner:** a round button at the story's top right, which stays there while the story is scrolled, on every screen.
- **Two buttons, named by what they do.** The picture's button is "Day by day": the days pass, and each printing appears on its day. "Read aloud", with a speaker, stands beside the words of the printing shown and reads that printing.
- **Every story can be heard.** A printing of an AI-reviewed story has its own recording, introduced by the announcer; until now only a story's first printing could be heard. A matched story is read by the browser's own voice, as the radio once read a passage without a recording. Where a browser has no voice, the button is not there.
- *Checked* at four window sizes by script: where the sheet stands, that Close is on top, what the buttons say, and what was handed to the browser's speech (recorded, not spoken). *Not checked:* sound on a real iPhone and touch on the strip of sky.
- **Back closes the sheet** (the same night, at the owner's word). Opening the sheet adds one entry to the browser's history; the phone's Back takes it away and the story closes, the visitor still on the sky. Closed by its button or by a tap on the sky, the entry is taken back, so the next Back leaves the page as it always did. On a wide screen, and during the tour, Back means what it meant. *Not checked:* the gesture on a real phone.

### The findings, in the sky (3 December 2026)

The Findings page states seven things this archive shows, each tested. A visitor on the Telescope had no way to them but the footer. The owner chose a sketch in which each finding is also one ready view of the sky.

- **A finding is a view and a sentence.** The sentence says what to look at and stands in the sky's own card, over what a search says of itself; a finding that is one story (the misread resolution, the Declaration) stands at the top of that story. Each links to the finding itself: how sure it is, and what it does not say.
- **One source for both pages.** `pipeline/findings_parts.py` writes the Findings page and the sky's seven sentences from the same numbers, so they cannot say different things. Every view counts all stories in two or more newspapers, as the findings do.
- **‹ and › go through the seven in place**: the stars move from one view to the next. The button beside Key, "7 findings", is the way in; each finding has an address (`telescope.html?finding=4`), and the first door of each finding on the Findings page leads to it. (The button left the sky's corner on 6 December 2026: below.)
- **A finding is left when the view is no longer its own** (the evidence, the years, how widely printed, the search, the arrangement, or its story): its words would no longer describe the picture. Turning, zooming, the colour and the star size leave it in place.
- **The thin years are shown as a spiral.** On the map the years 1784 to 1786 do not look thin. Seen from the side, Orbit makes each year one turn, and those three turns are nearly empty.
- **The misreading is on the screen.** A story opens on its earliest printing whose transcription matches the scan; the finding on misreadings opens its example on a printing where the machine read "slaves" for "ſtaves", with the scan.
- *Found on the way:* the Findings page counted the embargo's waves from the data and then described them in words typed earlier ("three European crises between"); with today's data one wave stands between the two American embargoes. The words now follow the data, here and in How it works.
- *Checked* by script at three window sizes: each finding opened by its address and reached from the one before gives the same view; what leaves a finding and what does not; the phone's Back with a story finding open. *Not checked:* a real phone, a screen reader, a real large monitor.

### Read aloud on Threads (3 December 2026)

A row of a thread opens the same story view as a star does, and every printing it shows belongs to an AI-reviewed story, so each has its own recording. Until now only the story opened in the Telescope could be heard. The owner agreed to add the button here.

- **The same button and the same recordings.** "Read aloud" stands beside the words of the printing a row shows: the announcer says its town, month and year, then a recorded voice reads the passage.
- **One reading at a time on the page.** It ends when the reader moves to another printing, closes the row, opens another thread, starts another row's reading or presses the button again.
- **Nothing before a row is opened.** The page loads the script of the voices (49 KB) and no sound. Opening a first row fetches the list of recordings, and the button appears once that list is in.
- *Checked* by script, silent (what a press hands to the voices is recorded, not played): the press and the page's width at three window sizes, and what stops a reading at one. *Not checked:* sound on a real phone.

### The public repository's own documents (3 December 2026)

Three documents of the public repository still spoke as the project did weeks earlier. The data's README gave the numbers of release v0.6.0 ("the reviewed stories of 1776 and 1797", 449 checks). The pipeline's README called the tier "Reviewed stories" and the story's button "Hear". The list of items read and not admitted said "counted by machine ... Not checked against the scans" in about 650 of its items.

- **No count is typed.** Every count that a release changes is a placeholder in those READMEs' sources, and `pipeline/export_public_repo.py` fills it from the release (its manifest, its checks, its metadata) and from the build's receipt. The export stops on a placeholder it does not know. The public README's story count is filled the same way: on 3 December it was one release behind for six minutes.
- **The tiers by their names**, as on the site: "AI-reviewed" and "matched by algorithm, not reviewed", with one verb for the comparison with the page scans (review).
- **The not-admitted list.** Its own sentences and its items' reasons say "by a script" where they said "by machine" (those counts are made by AI-written scripts with a fixed rule), and "not reviewed against the page scans" where they said "not checked against the scans". The ledgers keep their own words: they are the reviews' records.

### Home on a phone held sideways (3 December 2026)

The owner, with a phone held sideways: "What is here" lay on the tour's button.

- **Why.** Held sideways, a phone is too wide for the phone's layout and too low for the words of the first screen. "What is here" and the sky's date were pinned to the foot of that screen, and the words grew down under them.
- **A band of their own.** The foot of the first screen now keeps a band for those two notes that the words never enter. Where the window is high enough the same room stands above the words, so they stay in the middle as before.
- *Checked* by script at fifteen window sizes, before and after: no overlap at the four sideways sizes; nothing moves on a phone held upright or in a window 560 px high or higher. *Not checked:* a real phone. On a phone held sideways the first screen is still higher than the screen.

### For a visitor who cannot see the page: the base (3 December 2026)

The owner wants the whole site to be usable by ear, not a separate place to listen. A first look at what the site hands to a screen reader, and at what the keyboard alone can do, found the structure sound (headings, regions, names on every control, the tour by keyboard with its words announced, a spoken summary after a search) and three kinds of gaps. They are closed here; a sighted visitor with a mouse sees no change.

- **Where am I.** After one moves in the sky (the arrow keys, Earlier and Later, the arrangement, how far back), a line is said once the movement has rested: the line the page writes of itself, years first. Not while time drifts by itself, and not in the tour or a finding, which say their own words.
- **The reader's place.** Closing a story gives the focus back to the line that opened it; "The next printing" keeps the focus; a link inside Threads takes the focus where it takes the reader; on a phone the Menu's links take the focus when it opens. The list under the sky is drawn again whenever the view changes, and used to drop the focus each time: it now keeps it.
- **One voice at a time.** A printing is announced once and by its name (which printing, newspaper, town, day, page), not by its whole passage, which Read aloud reads. The megabytes of a download are shown, not announced: 71 messages on opening the Telescope became 6, and 251 on a first search became 7. The Telescope's Read aloud waits for the list of recordings before it shows, as on Threads.
- *Checked* by script: the accessibility tree the browser builds, and the same keyboard tasks before and after. *Not checked:* a real screen reader; that needs a person.

### The Audio guide: the night sky by ear (4 December 2026)

For a visitor who does not see the page, the sky is still the core, and sound is another way of seeing it (the owner, 3 December). Six sketches came first (`docs/notes/2026-12-03-audio-guide/sketches/`), and two of the owner's rules shaped it: sound must carry what the hand cannot feel, never the hand's own position; and a rule must be heard, not worked out.

- **A way of using the Telescope, not a page.** The same sky, the same years and filters. It opens from a button beside Key, from a link beside Home's tour, and from the second link a Tab or a screen reader meets on every page (`telescope.html?ear=tour`). Since 6 December 2026 the last of these is a door in every page's header, and the button beside Key is gone (below).
- **The lens.** A visitor moves a lens over the sky with a finger, the mouse, the arrow keys or the buttons under the sky. The lens looks straight back through time, so the page draws it as a tube into the distance; the stars inside it sound.
- **A star's voice.** A plucked string, the music's own, on the music's scale. Its note is the town where the story was first printed, high in the north and low in the south; it comes from the left or the right as the town lies west or east; it is louder if more newspapers printed the story, warmer if the story is AI-reviewed. More stars give more notes. A star keeps this voice in Place, Topic and Orbit.
- **A voice that names.** The site's announcer names the part of the sky the lens enters: a town, a kind of news, a month, and the middle of a ring and its outside (the owner: a hand cannot know where the middle is unless it is said). Each arrangement says what it is the first time, and in a ring what farther from the middle means.
- **A guide of ten steps** teaches the rule on the sky of a first visit, each step waiting for the visitor: one star, north, south, the towns, more stories, empty sky, the brightest star of Philadelphia read aloud, once around the topics, one year around the Orbit, and the sky handed over.
- **Small speakers.** A phone's or a laptop's speaker plays little under 300 Hz. The music marked New Year with one low beat, a felt drum or a timpani, which the owner had never heard. A first remedy, the same beat with higher partials, was audible and ugly; the owner asked for a bell, then for a deeper one that is easier to notice, and chose the deepest of three. New Year is now one stroke of a great bell on D3, most of its strength in the partials a small speaker can play, in the guide and over the music's low beat, which stays as it was. The notes of the southern towns also lie under 300 Hz, so in the guide a low note sounds at two, three and four times its pitch as well. Both were measured through a model of a small speaker, before and after.
- **Space serves the hand.** While the guide is on, the frame fills the sky with no margin left for looks, the line of words over the sky is put away, and nothing lies over the sky's corners: a visitor who cannot see gains nothing from empty room, and a finger tells larger things apart more easily (the owner's suggestion).
- **Nothing moves.** For a visitor who cannot see, the sky and every control keep their place and size whatever the arrangement or the state: the panel keeps one height from the guide's first step on, a control that does not apply is switched off where it stands, and the map is framed the same in every year (the owner, of a sketch in which a button that came and went moved the ring: a blind visitor has to learn the layout again).
- **A phone without sight.** A screen reader takes every touch, so with it on the buttons do everything. With it off the sky answers a finger: a slide moves the lens, two taps ask for the brightest star, a tap with two fingers changes the arrangement.
- **The words.** The guide's 33 sentences are in one file (`pipeline/ear_lines.json`), recorded once with the announcer's voice into a pack of their own; every other pack is byte for byte as before. The same file holds nineteen short lines, "Two newspapers." to "Twenty newspapers.": asked for the brightest star, the voice gives its month and year, then the number of its newspapers, then its tier, then its words (plan step 24; the owner, 4 December: the answer may say it). The line says neither "printed" nor "matched", so it is true of both tiers. The build stops if a sentence would no longer be true of the sky (the guide's years, the names of the kinds of news, the town it asks) or if the notes left the music's scale.
- **A story's days are heard (plan step 23).** Opened, a star is every newspaper that printed its story. Day by day in the story view lets the days pass for the eye; pressed by the visitor it is now heard as well, on the Telescope and on Threads: a soft tick is a day (every seventh day from the first printing a little firmer: a week), and a note sounds on the day a newspaper printed the story, at that newspaper's town, in the voice the stars have in the sky, warm for an AI-reviewed story and plainer for a matched one. A story that crossed the towns in a week sounds different from one that took two months. It says only what was observed: which newspaper printed, and on which day. Where the days pass too fast to count (more than eight a second, about one story in twelve), only the weeks tick, and the button and the key say "a tick is a week". One sound at a time: a reading aloud and the days end each other, one story's days pass at a time on a page, and a closed row, another thread or a hidden page ends them. The tour and the exhibition still play the picture alone; with reduced motion the picture stays still and the days are heard. It is the idea of the seventh sketch (`sketches/sky-by-ear-7.html`), which the owner tried and approved for every visitor ("都按你建议来"). The sound is `Ear.days` in `pipeline/ear.js`; `pipeline/story.js` calls it.
- **A bus without clicks.** The owner heard crackle in a recording of the guide ("最终总线尽量不要噼里啪啦的小破音"). Measured, since the sound cannot be heard here: a click is a place where the wave jumps from one sample to the next far more than around it (`tools/clicks.py`). The three recordings of that morning had 34 to 69 such jumps each, every one on the recorder's own block grid and none anywhere else: the recorder handed its blocks to the page's thread and lost a few milliseconds whenever the laptop was busy. The recorder (`tools/record_walk.mjs`) now taps with an AudioWorklet, which runs with the sound and loses nothing, after a copy of the page's limiter, so it records what a visitor hears. The page's last step was already one volume and one limiter (`pipeline/radio.js`). Three places where the page itself could step were closed all the same: a voice that is stopped fades over a fortieth of a second, a passage that is cut ends at nothing, and the loop of the room's breath joins smoothly. Recorded again: the guide's whole walk (286 seconds), a walk made to provoke clicks (voices cut short, the densest town with every year in view) and Day by day on both pages have no jump at all, no sample at full scale, and a level before the limiter that never passes 0.80 of full scale.
- **A star's days where one stands, and a word searched by ear (plan step 25).** After asking for the brightest star, Hear its days plays its days without opening its story, in the sound Day by day has. The guide has its own search field: the voice says about how many stories have the word (exactly up to twenty, then rounded as a person would say it; the page writes the exact number) and which year has the most, the sky goes to that year and the lens to the town that has the most there, and only the stars with the word sound until the search is cleared.
- **Time by ear.** The owner asked how a visitor who cannot see should move through the years, and what they should get, feel or hear. A ruler of the forty-one years lies under the sky. The hand's place along it is a year; under a sliding finger the stars of that year sound, as many notes as the lens would give them, so the shape of the archive through time is heard as the eye has it from the timeline: thick years, thin years, and 1784 to 1786 nearly silent. A soft stroke of the bell marks each New Year passed, and the voice names the year where the finger rests. With a search on, the years of a word are heard. For a screen reader the ruler is a slider, and then the voice keeps silent, because the screen reader says the value. Not yet tried by the owner.
- **The audit's leftovers and a phone's double tap.** A story's printings are one stop for Tab, with the arrow keys between them; each row of its table has a button; its headings take the level of the page they stand in; a finding that is one story is told with it; a story opened by a link on a phone takes the reader into it. Two quick taps on a control no longer zoom the page (the owner, on an iPhone). Home's first screen has two buttons again: the way to the guide for a visitor who cannot see is the second link every page begins with, and for everyone the Telescope's button and the foot of every page.
- **A short address (plan step 26).** The guide's own address is long and cannot be said aloud or passed on by word of mouth. The site's address and `/ear` (`newspapers.icare.love/ear`) now open the guide's opening card: a page of one link, built as `ear.html` from `pipeline/ear_way.html`, which GitHub Pages also serves without its ending. How it works names the address (the owner, 4 December: "/ear 也做"). Checked on the built site at a laptop's and a phone's size; the live address can only be checked once it is published.
- *Checked* by script, muted, recording what the page calls: the whole guide and the sky after it at phone size, and a shorter walk at a laptop's size and at 2560 by 1440. *Not checked:* how it sounds (the owner's ear), touch on a real phone, a real screen reader.

### Six findings: the embargo's waves leave (5 December 2026)

Finding 4, "The embargo came back with every crisis", left the Findings page and the sky's list at the owner's word ("Findings 页上禁运那一条要也拿掉", said while the exhibition was planned and passed on word for word: its effect was hard to see; asked afterwards whether it should leave in this way, the owner: "yes do it"). What it showed: of the 595 stories that name an embargo, 389 are of 1808 and 1809, and the wave rule marks three waves, 1794, 1801 and 1808 to 1810: one large and two small, of three different embargoes.

- **A number is an address.** `findings.html#f5` and `telescope.html?finding=5` still mean fever: a finding's number is never given to another. The pages show a finding's place in the list instead, 1 to 6 ("Finding 4 of 6" for fever), and the list at the top of the Findings page is written by the build from the findings it has.
- **The old address is sent on.** `telescope.html?finding=4` opens what that finding's view was, the search for the word over all the years, where the timeline still marks its waves, with no finding's words; `findings.html#f4` goes there too.
- **What stays.** How it works still gives the embargo as its example of how a word comes back in waves, because that explains the search's own wave marks; its link now opens the search. The thread of the embargo stays, and so does the finding on elections, about which the owner asked nothing on the site.
- **A typed count that had gone stale.** The Chesapeake thread's "What came next" said the embargo rose "in five waves: 1794, 1796, 1798, 1801 and 1808–1810". It was typed before the thin years were read; since 24 November the rule marks three, and the Findings page and How it works, which take the waves from the data, had followed. The typed sentence left with the door it led to. It is the build's own rule again: a count is filled in, never typed.
- *Checked* with a dev tool that renders the findings from the last build's files (`docs/notes/2026-12-01-simplification/dev/findings_page_dev.py`): with the module unchanged it reproduces the built page byte for byte, and after the change the six findings that remain differ only in their place number. On the dev pages: the new and old addresses, ‹ and › through the six, the list at the top. *Not checked:* a real phone, a real screen reader.

### The exhibition, moved by a clock (5 December 2026)

The exhibition (`exhibit.html`) plays the site by itself on a large screen with nobody attending: a museum wall, or a kiosk. The first one was built on 9 November (below, under "The website") and had not been looked at as a whole since the site was simplified. Looked at scene by scene on five walls (4 December; `docs/notes/2026-12-05-exhibition/`), it still ran without an error, but it showed the site of November: seven reloaded pages under captions typed then (one said a story was "retold in a fourth" paper that the data does not have), the Telescope's own words 12 pixels high on a 1080-pixel wall, an upright wall broken, nothing of Home's sky, of the findings or of the threads, and a wall that never said what it was.

**One sentence: the exhibition is Home's sky, moved by a clock instead of a thumb.** Home is already the ladder made for watching: one sky that stays while the words change. So a wall is a label and a picture side by side (the picture above the label on an upright wall), and a round goes down the ladder as Home does. Nine scenes in three groups, 208 seconds:

1. *What this is:* Home's first screen with the two tiers of evidence, then the sky on the map, by topic and around the year.
2. *One story:* the Declaration's printings lighting day by day on the map (Home's "One story"); the story itself, opened: where and when it was printed, the opening as transcribed and its scan, under the finding that is this story; then its thread, with its eight AI-reviewed stories named in the order first printed.
3. *What comes back:* fever in late summer (Home's "A finding"), and the ring of the year in the Telescope (the finding that the year is the only cycle).

- **Nothing is written for the wall alone.** `pipeline/exhibit_parts.py` reads every sentence from where the site says it: the Home page as the build has just filled it, the three arrangements (`home_parts.WAYS`), the findings as views of the sky (`findings_parts.SKY`), the thread's own sentence, the footer for the project's name and source, and Listen's sentence. The two findings are found by what they are, not by their numbers. The build stops if a sentence is missing, if one still asks for a hand ("Press Day by day…" is left out: on a wall the days pass by themselves), if Home's story has no faithful printing with its scan, or if a scene's link leads to no page.
- **What a wall does not show** (the owner, 4 and 5 December). Nothing about wrong or thin data: "drop those two items because it does not fit the exhibition setting", so the findings on misreadings and on thin years stay on the site. And no finding the sky itself does not show: the embargo and the election years are read from a chart of shares by year ("两幕都拿掉"). Three questions are asked of every scene: does it suit the place; does the picture show what the sentence says; is the effect plain to see. By the same measure the wall's sky plays 1803 to 1810 at 40 days a second, the years in which Home's sample of the most widely printed stories is full, each round from the same place; a finding is named by its kind (Seasons, A story travels), not by a number; and the Telescope's timeline is not shown under a finding's view, where a year with few surviving pages has a tall bar that a wall cannot explain.
- **One measure for every wall.** One rem is 1.25% of the wall's width (2.22% of its height on a low wall; 2.4% of its width on an upright one), every length is in rem, and each framed page is given the same root size, so walls of 1920, 2560 and 3840 pixels show the same picture. Where a wall's shape or a longer sentence leaves the words too little room, their measure goes down a little until they fit; the opened story gives up some of its scan first. Nothing is written over anything, and nothing is cut through a line.
- **How it is made.** Home has an exhibition mode of its own (`index.html?exhibit=1&sky=1803`): the sky alone, in the middle of the frame, its part named by the fragment of the address. It stays loaded for the whole round. The Telescope shows a finding's view without its card (`telescope.html?exhibit=1&finding=6`), loaded a scene ahead. The story is opened by `story.js` on the exhibition's own page. A picture is made ready behind the one in view; one that is not ready in 15 seconds is passed over, and if none is, or no scene has come for much too long, the page starts afresh, as it does every night at four. It then goes on by itself, and `Exhibit.freshStarts()` says when and why.
- **A touch** gives the visitor the site itself, at the view the scene shows, which is the address the scene's code opens, with a bar at the foot that leads back. A minute without a touch brings the round back, and the last 20 seconds are counted down. A link that leaves the site does not open on a kiosk: its code is shown. On a wall without touch nothing asks for one.
- **Sound** is off unless the staff turn it on (the key S, or `sound=1`). Then it is the site's own and nothing else: the story's days (a tick a day, a note a printing), a recorded voice reading the printing the story shows, and one more scene at the end of the round, a minute of Listen's music of the story's year. No scene needs its sound to be understood. A browser lets a page sound only after a touch; for an unattended screen, start it with `--autoplay-policy=no-user-gesture-required`.
- **For the staff:** F full screen, Space pause, the arrow keys for the scene, S sound. `?autostart=1` starts without a touch, `?scene=4` starts at a scene, `?kiosk=1` writes "Touch the screen" on the label (a touch screen gets it anyway). `window.Exhibit.log` keeps what happened.
- **Landed without a collision.** Two other sessions were working in the same templates, so the exhibition was made and checked on copies first (`docs/notes/2026-12-05-exhibition/dev/`): its changes to Home, the Telescope, the build script, How it works and the public repository's documents are exact replacements, each found once, and one script laid them on the files as they stood after the simplification's steps 27 and 28 had been published.
- *Checked* on the build by script, in a muted headless browser (`docs/notes/2026-12-05-exhibition/dev/watch.mjs` reads the wall every few seconds: the scene, the label's words against the data, the framed page's address, light in the picture, every page's errors, the memory): every scene on walls of 1920×1080, 2560×1440, 3840×2160, 3440×1440 and an upright 1080×1920, and on the laptop and a phone; a visitor's touch in seven steps; the fresh start, also with the page's clock moved to a minute before four; each scene's code at a phone's size; with the sound on, by recording what each page asks the browser to sound (only the story's scene and the music's do); and an hour left alone on a wall of 1920×1080, in the early morning of 5 December: 62 minutes, 17 rounds and 727 looks with nothing wrong, no scene that stayed and no blank picture, the memory in use back at the same level after every round, and one fresh start, at four by the page's own clock, after which it went on by itself. The build's links: 393, all arrive. After the first publish, one round of the live exhibition was watched in the same way with the sound on: every scene came, and the recordings arrive from the audio site. A picture of that round showed the opened story's last line cut through while its days passed: the date had been set larger for a wall, so its row was taller only while it showed a date, and the story is fitted to its frame before the days pass (without sound, the 16:9 walls and the upright one were not affected). The row now keeps one height, and a second check asks the page several times a second, on every screen, with and without sound, whether the story reaches beyond its frame (`fit.mjs`, beside `watch.mjs`, which now asks the same at every look). *Not checked:* a real wall and a real touch screen; sound on real speakers (nothing is played on this computer); a phone's camera on the codes.

### The Audio guide, tried with VoiceOver on a phone: a door in every header (6 December 2026)

The owner tried the Audio guide with VoiceOver on an iPhone, the first test with a real screen reader. It failed at the door: "the audio guide does not appear in voice over automatically and it is not on first page of the screen", and after long searching, "an invisible button ... is covered by the system top banner".

- **What it was.** The way in for a visitor who does not see the page was a second skip link, kept above the page until the keyboard's focus came to it. On a phone a screen reader moves a cursor of its own, by swipes and by touch, and that cursor is not the keyboard's focus: the link was read out, and stayed above the screen, under the status bar, where no finger finds it. The checks until then had been the list a browser gives a screen reader, and walks with the Tab key on a desktop; every record said that a real screen reader had not been tried.
- **A door on the screen (plan step 29).** The header of every page has the way to the guide at its right end, where the radio's switch once stood: headphones, a museum's sign for an audio guide, with the name "Audio guide: the night sky by ear" for a screen reader. It is the first thing in the header, so on a phone it is the first thing a screen reader meets on a page, and a finger finds it. The owner asked for an icon alone rather than words, and thought of a wheelchair; headphones were chosen because the wheelchair stands for access with limited movement and, on a web page, for a list of settings, and because the guide is for every visitor who wants to listen (the owner: "可以，用耳机").
- **No hidden link where the pointer is a finger.** "Skip to content" stays for the keyboard; on a touch screen it is not there at all.
- **The header keeps its shape in the guide.** While the guide is on, the page has the class of the guide's panel, and the panel's padding and button shapes reached the header: on a phone it stood 10 pixels in from each side and its Menu was larger. With the door in it, the row no longer fitted a phone 360 pixels wide. The header is the site's own there now. Under 343 pixels Menu keeps its three lines and gives up its word.
- **What a page cannot do.** It cannot know that a screen reader is on, so it cannot speak up by itself. It can be first, and on the screen.
- *Checked* on the built site: the header is one row at eight window widths from 320 to 2,560 pixels; with the guide on, the sky and the panel stand where they stood in the build before, at seven widths; in the list the browser gives a screen reader, the door is the first thing on Home, Threads and the guide's page at a phone's size, and the second, after "Skip to content", at a laptop's; every link arrives; thirty pages and twenty-two old addresses open without an error. *Not checked:* VoiceOver itself, which only the owner can run. The same test showed that the guide's own voice and the screen reader speak at once and that no step says what to press next: the next section. (While the guide is on, the header is put away and the guide's own strip is the first thing on the page.)

### The Audio guide and a screen reader take turns (6 December 2026)

The same test with VoiceOver showed the larger fault (plan step 30). The guide speaks with a recorded voice; a visitor who does not see the page has a screen reader on, and it speaks too. The owner: "when loaded, the voice over starts reading some basic info and key content it sees on the screen, at the same time the audio guide tour is reading. That is a not good time arrangement and also not a good planning of uiux with consideration of screen reading software"; "the guide does not tell you to hit next once it finishes one step"; "after hit next button, voiceover read some default things again while your audio guide is talking".

- **Measured on the page's side.** A probe wrote down what the page did after a press (where the focus went, which lines a screen reader reads out by itself changed, which button's words were written, when a recording began). After Start, the pressed button was put away with its card about two seconds later, and the first recording began 0.17 seconds after that. After Next, the page wrote the button's words again, the same words, and the recording began 0.04 seconds later. After a step there was silence, and none of the ten sentences named Next.
- **What was read about VoiceOver** (the owner asked for it; WebKit's bug reports 163719 and 263069, which are observed behaviour, not a specification). After a page loads, its cursor goes to the first thing on the page, whatever the page focuses. When the thing it is on disappears, it jumps to the nearest thing, and `focus()` on another does not prevent it. So the guide had left the cursor without its button exactly when its own voice began. The owner's suggestion fitted what was read: "moving the tour buttons to the top area of the screen ... since top things got read first maybe".
- **The guide's own strip, first on the page.** While the guide is on, a strip over the sky is the first thing on the page: the opening card, then the guide's step, then the lens's line and buttons. The tools for the years, the arrangement and a search stay between the sky and the timeline, switched off where they stand until the sky is the visitor's. The site's header is put away meanwhile, and Leave brings it back. When the address asks for the guide, the page is the guide's from its first moment, before the sky's data has come.
- **One button leads.** Start the guide, Next and What is brightest here? are one button that stays. It is never put away, and its words are written only when they change. A screen reader's cursor rests on it from the first press, so two taps anywhere are the next step. The focus is no longer sent to the sky; the lens's keys answer from the button.
- **Turns.** After every press the guide waits before it speaks: a second where the pointer is a finger or the press came from the keyboard or a screen reader, a little more when the main button has just taken another name (`?lead=1.5` sets the seconds, for trying on a phone). It gives a screen reader nothing else to read out meanwhile: no line that announces itself, no rewritten button.
- **What to press.** A step heard to its end says "When you are ready, press Next. It is the same button you started with.", and at later steps "Press Next." The tenth sentence no longer tells everyone to slide a finger first: with a screen reader on, a finger cannot move the lens, and the buttons do everything.
- **Nothing moves.** From the first step on, the strip keeps the height of its taller state, which the page measures (the step with the guide's longest sentence, or the lens's line and buttons), so the sky stays where it is.
- **A word the voice misread.** The voice's phonemes are looked at before anything is recorded. They showed "use the buttons" read as the noun (yoos). The sentence is written "uze" for the voice and "use" on the page. The tenth sentence recorded on 4 December had said "or use the arrow keys" that way.
- *Checked* by script, muted, on the dev pages and then on the built site: at nine window sizes the strip and the sky keep their place from the first step to the open sky; the whole guide was walked (every step heard to its end and followed by what to press, then the brightest star, north and south, a star's days, the three arrangements, a year played, a search, the years, the guide again, a story opened and closed, Leave); the page without the guide is as it was; the keys; the tour's and the exhibition's addresses; in the list a browser gives a screen reader, the main button is the first thing on the guide's page. *Not checked:* VoiceOver itself. How long the pause must be, where the cursor lands when the page loads, and whether the ruler of years answers as a slider there are for the owner's phone.

### The sky's corner keeps Key alone (6 December 2026)

The second note from the same test was a picture of the telescope on the phone. The sky's lower left corner held three buttons: Key, "6 findings", and "Audio guide" folded onto two lines. The owner: "Does this button help anything here?", and "I don't feel key findings button is a good choice to show up here" (plan step 31).

- **What the two buttons did.** One started the Audio guide in place, on the view the visitor had. The other walked through the findings from the sky itself. Neither says anything about the sky, which is what a key is for; and the corner block may take at most 42% of the sky's width, so three buttons did not fit on a phone.
- **Now the corner has Key.** The owner's answer to the proposal was "yes".
- **The Audio guide has one door**, the headphones in every page's header (the section before last), and the link at the foot of every page. On the telescope both start the guide in place, as the button did: the years, the arrangement and how widely printed stay as the visitor has them. With a key held for a new tab, and from any other page, they are plain links. Leaving the guide brings the header back, shows the page from its top and puts the keyboard on the headphones.
- **A finding is reached from the page that states it**: the first link of each finding on the Findings page, and Home's "A finding". Inside, the card's ‹ and › still go through all six, and leaving it puts the keyboard on the sky. The same reasoning keeps the tour's start on Home (3 December).
- **What it costs.** The telescope has no way to begin the findings any more, other than the footer's link to the Findings page.
- **On a phone** the folded button had pushed the corner block up by 17 px, so that the key's first line lay on a town's name. Key now sits 9 px above the sky's lower edge at every size.
- *Checked* by script, muted, on the dev pages and on the built site: the corner at six window sizes; the six findings walked forward and back, with the old address of the one that left; the guide left in three ways; the guide started in place from the header and from the footer, compared with the old button on three views; the whole guide walked again; the tour's, the exhibition's and Watch's addresses; the list a browser gives a screen reader. *Not checked:* a real phone; where VoiceOver's cursor lands when the guide starts in place.

### What a screen recording of VoiceOver showed (6 December 2026)

The three steps above went out that evening, and the owner tried them with VoiceOver on the phone and sent a screen recording: the guide was still a muddle (plan step 32). The owner had heard the cause: after every press VoiceOver read the opening's description again; and asked whether the button should stand above the words.

- **How the recording was read.** No video tool was at hand and none was installed. A headless browser gave the frames and the sound track, muted. The guide's own recorded lines are known, so each was looked for in the sound track a second at a time: where another voice covers a line, that second is found weakly and some 13 dB lower. VoiceOver's words were taken down roughly by the speech recognizer the computer already has, and read against sentences already known. The recording was deleted afterwards; a timeline, three strips of frames and the tools are kept with the notes.
- **What it showed.** About a fifth of a second after every press, VoiceOver says the pressed button again: its name, then its description, at about sixteen letters a second; and the phone lowers every other sound by 12 to 14 dB while it speaks. The main button's description was the opening's introduction, thirteen seconds of it. The page takes that description away when the guide starts; VoiceOver read it all the same, every time. So the first step's sentence was covered for thirteen of its fifteen seconds, and the second and third entirely. And the button moved: it stood under the words, 45 px lower once the first sentence replaced the introduction, and VoiceOver's frame stayed behind.
- **The main button has a name and nothing else.** The introduction is an ordinary paragraph after it. The arrows on Next and Back are for the eye only, and the strip is no longer a named region, which was read out each time as well.
- **The button first, on the screen too.** The words stand under it, so the order seen is the order read, and nothing above it can push it: it stands in one place from the opening to the open sky. This was the owner's suggestion.
- **The wait covers the name and the phone's own delay.** The recording gave one more number: after VoiceOver's last word the phone keeps every other sound down for another 1.2 to 1.6 seconds. So after a press that a screen reader may have made, the guide waits for the button's name to be said and for the sound to come back: a little over two seconds for Next, a little over three for What is brightest here?
- **Which presses are those.** A page cannot ask whether a screen reader is on, but it can see how a press came. A finger or a mouse goes down somewhere on the button; a screen reader presses for its user with no pointer at all, or at the button's very middle, and so does the keyboard. A press a finger really made keeps the second it had, so a visitor without a screen reader does not wait with the others. That VoiceOver's presses look like this is inferred from how WebKit is written; it has not been seen on a phone.
- **A line that is read out is written only when needed.** "Getting the sounds ready…" stood for less than half a second in the recording and was read; it is written now only when the sounds take more than a second.
- *Checked* by script, muted, on the dev pages and on the built site: the main button in one place in every state at nine window sizes, read in the order seen, with no description in the list a browser gives a screen reader; when the guide's voice begins after each kind of press; the whole guide walked; leaving, starting in place, the keys. *Not checked:* VoiceOver itself, again. Whether it now says only the button's name after a press is for the owner's phone.

### A knock while the guide is coming, and its recordings fetched ahead (6 December 2026)

Two things the owner added after reading about the wait (plan step 33). A wait of two or three seconds with nothing to hear reads as a broken page, and the room's breath does not say "wait". And the recordings were fetched only when they were needed, so a connection lost for a moment left a step without its voice.

- **The guide knocks.** From a third of a second after a press until its voice begins: two soft knocks on wood, again every two thirds of a second. A knock is not a star's note, since it has no town's pitch; not a day's tick, since it comes in twos; and not speech. A mouse's short wait has none, a finger's one second has one, a screen reader's has three or four. The same knocks sound while the sounds are being made ready and while a recording is still on its way. The owner heard a recording of it and kept it.
- **What the guide will say is fetched when its card opens**, before anything is pressed, and kept as it comes: its own 169 lines (one pack), the names it says (towns, months, years), and the passage of the star its seventh step asks for. From then on a lost connection takes no step's voice away. What cannot be fetched ahead is the passage of whatever star a visitor asks about later in the open sky: there are more than six thousand.
- **One stretch at a time.** Tried on the live site after it went out, the early fetching worked, but one of the 84 names was refused: they were asked of the audio site one by one, four at a time, and a browser can refuse parts of one file that are asked for at once. The recordings wanted from one pack are now gathered into stretches as they lie in it, and the stretches are asked for one after the other. The names are two stretches, 0.6 MB in all: a town the guide never says lies among them in the pack. Until 8 December 2026 this paragraph said one stretch and one request. That had been worked out from the list of recordings, not seen; on the live site, after the repair went out, there were two. The repair held: every recording was at hand when the guide's card opened.
- **A parameter that never worked.** `?lead=` was offered to the owner twice for trying the pause on a phone. It had no effect: the telescope rewrites its address before the guide's script is given the sky. The telescope now hands it over, and it stays in the address while the guide is on.
- *Checked* by script, muted: with nothing pressed, every one of the guide's recordings is at hand after the card has opened; with the connection cut after the first step, six more steps are said from memory and no request is made; a server that sends parts of a file, as the published one does, was tried with a stand-in; the number of knocks for each kind of press; the recording for the owner has no clicks. *Not checked:* how loud the knock is on a real phone once VoiceOver lowers it.

### A thread's chart shows all of its months (8 December 2026)

Each thread opens with a chart: its AI-reviewed stories by the day each was first printed, among the other stories of those months, drawn faint. The session that builds the project's MCP server read the code and saw that those other stories were taken from the thread's own years only. Three charts begin before their thread's first year, because the affair does: the King's speech of October 1775 was printed in America in January 1776. In them the earlier months were drawn empty, as if the papers had printed nothing: October to December 1775 in the King and Congress (124 stories in three or more newspapers), November and December 1797 in the envoys at Paris (33), and 15 to 31 December 1807 in the embargo (27). Home's picture of the first of these threads takes its stars by day and did show them, so two pages disagreed. Asked, the owner said: "补上" (fill them in). Plan step 35.

- **By the day first printed, whatever the year.** One condition left the code. The five charts that stay inside one year did not change by a byte.
- **A line where a new year begins**, with the year's name, as the embargo's chart already had. And the key counts the newspapers of every year the chart touches: "The archive holds 7 newspapers in 1775 and 16 in 1776". That is why the months of 1775 lie low in the chart: fewer newspapers survive there to have printed a story.
- *Checked* by script: a refill with nothing changed gives the published page; with the change, each of the three charts gains exactly the stories that a separate count over the sky's stars finds, nothing drawn before is gone or has moved, and every added mark lies before the thread's first year; each year's number of newspapers equals the newspapers with an issue dated that year in the data release. On the built site: the eight charts at a laptop's, a large monitor's and a phone's size, and every page for errors. *Not checked:* a real phone (the charts keep their size; on a phone a chart is wider than the screen and scrolls, so what a visitor sees first is its left end, which in the King and Congress was the empty stretch).

### A way in for an AI tool (8 December 2026)

The Night Sky kit became public on 8 December 2026: an MCP server, a figure kit and the sky engine, in a repository of its own. The owner asked that How it works and other fitting places say so, and gave the thought behind it: the kit is for an AI what the Audio guide is for a visitor who does not see the page, a way in made for it. So the site has three ways in: the sky for a visitor who sees it, the Audio guide by ear, and the kit for an AI tool that a person uses. The third is told like the second, and no louder (plan step 36).

- **How it works** has a short section after the one on using the site without a mouse or without sight. It says what an AI can hand a person with the kit (figures, slices of the data, the night sky, and the same from one's own collection), that whatever comes from this archive carries its tier of evidence, its coverage, its sources and the credit, and that the kit runs on the person's own computer while the site runs no AI for its visitors.
- **The footer of every page** has a link, "MCP server", beside "Audio guide". It is not in the header and not on the home page: those are for a person's first visit.
- **The word MCP.** The first wording kept to plain words: the link said "For AI tools", the heading "Using the archive through an AI tool", and "MCP server" stood once, in the text. The owner saw the draft and asked why the word was not used. The people this way in is for, and an AI reading a page, look for exactly that word. So the footer's link, the section's heading and its line in the contents carry it now, and the section says in one sentence what MCP is.
- **Two sentences fewer.** The section first went on to say how the kit had been tried and what had not been tried yet. The owner had both taken out: people will try the kit and say what does not work. What was and was not tested stays in the kit's own README.
- **Four builds, three too many.** The site was built three times for this section before the owner had seen its exact words: once on a draft sent as pictures, once after the word MCP came in, once after the first sentence went. Since then the exact words of a change go to the owner as text before anything is built, and are built once.
- **`llms.txt`** at the site's root is a short guide for AI tools that read web pages: what the site is, its two tiers, how to read the archive, and where the kit and the data are. The build fills its numbers.
- **The public repository's README** has a paragraph with the kit's address.
- *Checked* by script: every page with a footer differs from the build before by the footer's link and nothing else, How it works also by its section, its line in the contents and its line under Data and code, and the four pages without a footer not at all; `llms.txt` is the text the owner was shown, filled with the build's numbers; the footer's link arrives at the section from the home page, the Telescope and Threads; the pages at a laptop's, a large monitor's and a phone's size; every link between the pages; the exhibition's page is unchanged and reads the footer as before. *Not checked:* whether AI tools find and use `llms.txt`; the kit itself is tested in its own repository.

### The Audio guide: three voices take turns, and the page is a page again (8 December 2026)

The owner walked the whole guide with VoiceOver on a phone, sent a screen recording of it, and said what was wrong: the mode "can be better and simplified in its flows and legibility"; "the menu is missing in that mode now, user can only work on the sky but nothing else"; and "the audio is a bit noisy as it is constantly playing the random percussions when in the sky where dense stars are in focus but user not actively changing it or user is listening to the read aloud". Of the menu the owner added: "we do not need to have the menu in the tour. but after the tour you need to think how blind ppl navigate". Plan step 37.

- **What the recording showed** (six and a quarter minutes; read as the one of 6 December was, and deleted). After every press VoiceOver said "Next, button, main, landmark", two seconds of it: the guide's main button was the first thing inside the page's main part, and a screen reader names the landmark a pressed button stands in. The guide had counted on the name alone, so it began as VoiceOver ended, while the phone still held every other sound down: in five of the ten steps its sentence was 5 to 13 dB down at its beginning, and "From north to south, these are the towns." could not be made out. The ten steps took four minutes and five seconds. In the open sky the lens rested on Philadelphia and its stars sounded for 57 seconds without a break, fourteen notes a second, also under the answer and the reading. And the sky itself was a dead end: a touch on it was answered with its name, a double tap sent the lens to the middle of the map, where no town is, and everything fell silent. The owner touched it a dozen times and switched VoiceOver off.
- **One rule for three voices.** A visitor's screen reader, the guide's voice and the stars take turns: each speaks when it has something new, and none over another.
- **The screen reader first.** The guide's strip stands outside the page's main part now, between the site's header and the sky, in no landmark, so that the echo after a press is the button's name alone; and the phone's own delay after it is counted at a second and a half.
- **The stars answer a change, and then are silent.** They sound when the lens moves or comes to a new place, or when the years, the arrangement or a search change what it holds: in full for four tenths of a second, then thinning out, and after three seconds only the room's breath is left. While the voice answers, reads or explains, they wait; under a part's name, which is short, they go on. After a press that a screen reader may have made, they begin when it has finished. Before, a lens at rest kept a quarter of its notes for as long as it rested: measured on the built site, fourteen a second over Philadelphia.
- **Seven steps, the same sentences.** Where a note says its town (high in the north, low in the south, the towns from north to south) is one step, and how many notes there are (more stories, more notes; the empty sky) another. Three presses fewer, and nothing was recorded again. The strip writes the sentence that is being said.
- **The site's header stays.** It had been put away on 6 December so that a screen reader would meet the guide's button first. Now it keeps its place and its room. Through the opening and the guide's steps it is switched off, dimmed and hidden from a screen reader, as the tools under the sky are; when the sky is the visitor's it comes on, and nothing moves. After the guide, a visitor who cannot see finds the menu where every page has it: at the top, before the guide's button.
- **To a screen reader the sky is a slider.** A web page cannot take a finger directly while VoiceOver is on (WebKit bug 260511). What a screen reader does pass on is its gesture for a slider, which Safari turns into one press of an arrow key on the slider (WebKit's `postKeyboardKeysForValueChange`). So the arrow keys take the lens from part to part now (a town to the north or the south, the next kind of news or month; a finger or the mouse still moves it freely), and while the guide is on the sky is a slider named "The night sky" with the value "by ear", upright over the map and level over a ring. The value's words never change, so the screen reader has nothing to say after the gesture, and the guide's own voice names the part the lens comes to. A press that a screen reader makes on the sky asks for the brightest star and leaves the lens where it is.
- **Less on the screen.** One ruler of years while the guide is on: on a phone the page's own timeline stood under the guide's ruler and said the same years twice. The opening card lost its second paragraph, which the guide's last step says. "End the guide" and "Go straight to the sky" did the same thing and are both "Skip to the sky". A star's line was cut at two lines on a laptop and has three. How it works no longer says how the guide was checked, or by whom it has not been tried: the owner had asked for the second sentence to go, and had said of such sentences that people will try a thing and say what does not work.
- **A panel's padding on the whole page.** While the guide is on, the page's body wears the class its panels wear, and it took their padding too: the whole page stood ten pixels in from the window's edges. Found when the header came back and stood ten pixels low; the page reaches the edges now, as the Telescope does without the guide.
- *Checked* by script, muted, on copies and then on the built site: the seven steps walked with presses as a screen reader makes them, every sentence said in its order and "Press Next." after each; in the open sky no note while the lens rests or the voice answers, and a short run of notes after each change (three seconds, then the room's breath at its own level); an arrow key on the sky, and a slider value changed as a browser may change it, each one part on; a press at the sky's very middle asks and moves nothing; what a browser gives a screen reader on arrival (the guide's button first, no header), in the open sky (the header first, the sky a slider) and after leaving; the main button in one place in every state, nothing cut and nothing wider than the window at seven window sizes; the Telescope without the guide, an open story, the tour, a finding, the exhibition and Watch stand as they stood, at three sizes. *Not checked:* VoiceOver itself. Whether it says only the button's name after a press now, whether its swipe up or down on the sky moves the lens, and where its cursor lands on arrival, wait for the owner's phone. So How it works does not speak of the slider yet.

## The website

Since 1 December 2026 (the simplification, above) the site has four pages in its menu and a shared header:
- **Telescope** (`telescope.html`): every story as a star; a star opens its story beside the sky.
- **Threads** (`stories.html`, called Stories until 24 November 2026): eight threads, each one affair followed from story to story; a row opens the story.
- **Listen** (`radio.html`, called Radio in the menu until 23 November): a year, or one of its stories, as music.
  - Piano and Concerto load their recordings the first time they play (a few seconds on a first visit). Since 24 November 2026 Play says "Loading…" meanwhile and the picture waits, so picture and music start together; before, the picture ran on in silence.
- **How it works** (`method.html`): the method in plain language.

Beside them:
- **Home** (`index.html`): a first screen, then four blocks (the sky, one story, a thread, a finding) over one sky that changes with the scroll; a button starts the tour.
- **Findings** (`findings.html`) and **Research notes** (`notes.html`), linked from the footer. Each finding is also a view of the Telescope's sky, opened from its link on the Findings page or from Home's "A finding" (`telescope.html?finding=5`; seven until 5 December 2026; until 6 December a button beside Key was a third way in).
- **Exhibition** (`exhibit.html`, linked from the footer): the site playing by itself on a large screen ("The exhibition, moved by a clock", 5 December 2026, above; the first exhibition, of 9 November, is described below).
- **Notebook** (`notebook.html`): still built; no page links to it.
- `pulses.html` sends the old Pulses links on to the story or the sky.

The dated paragraphs below stand as they were written. Where they speak of Pulses, of the radio's page and switch, or of a star's card, read them as history: the simplification replaced those.

A first visit to the Telescope or Pulses shows a three-line hint, once per browser (12 November 2026): on the Telescope, drag to turn, slide the timeline to travel in time, click a star to open its card; on Pulses, what lights up, where to pick a story, and that a newspaper opens its passage. It never blocks a click, any touch, key or wheel hides it, and it never shows in an exhibition or in Watch.

The header and footer come from one file, `pipeline/site_parts.py`, so they cannot drift apart. The header's search box searches every story in the telescope. The pages link to each other where it helps: a story on the pulse page has "See it in the sky", a star in the telescope opens its pulses, and a story that a thread tells has "Read the thread". The public repository is made from this project by `pipeline/export_public_repo.py`.

**Accessibility (9 November 2026).** An audit of every page checked names, labels, contrast, targets, landmarks and reflow. Fixes:
- a *Skip to content* link that lands right after the menu;
- a main landmark on How it works and the exhibition;
- sliders and legend entries at least 24 pixels tall;
- one Tab stop per single-choice control (arrow keys within it);
- footers and long code that wrap on a 320-pixel screen.

How it works has a section on using the site by keyboard and screen reader.

**The radio (9 November 2026)** reads the newspapers aloud, as if a set could be tuned to the past. Nothing runs on a server and nothing is generated: the browser's own voice (the Web Speech API) reads what was printed, and the sounds are synthesised in the browser (the Web Audio API). The shared code is `pipeline/radio.js`.
- **The radio page:** a year dial over bars of the newspapers that survive each year. It starts on today's date in the year on the dial and greets the town of the first paper: *"Good morning, Philadelphia! It is Saturday, the sixth of July, seventeen seventy-six. From the Pennsylvania Evening Post."* Then it reads one passage from each paper that printed that day, reviewed passages first, then matched passages whose transcription the cross-check confirmed, then the most widely printed. Days with no surviving page are skipped.
- **The switch** sits at the top right of the header, the same on every page that reads aloud (Telescope, Pulses, Radio), and stays on as you move between them in one tab.
- **On Pulses and the telescope, voices speak when they are activated** (since 9 November 2026; before, a chorus read along with the playback, which the user found murmuring and random). Since 10 November the radio also plays on its own when nobody is at the controls (below).
  - Rest the pointer on a newspaper or a star (120 ms) and it reads its opening words; stars passed over quickly stay silent. Rest on another and the first stops like a record under a hand, with a scratch, while the new one spins up, so moving from one to the next alternates between them.
  - Pick a printing, or click a star, and it keeps speaking (a picked printing reads its passage). In the telescope more clicks add voices, up to five; a click on empty sky lets them go, and two clicks within 1.5 s open a star in Pulses.
  - Select an area (drag across the Pulses map; in the telescope, Select or Alt-drag) and up to five papers or stories in it speak together. A telescope search is a relay through time: its four most widely printed matches in view speak one after another, in date order, up to seven seconds each, with a tuning sound between them.
  - Until 10 November the voices came from eSpeak (meSpeak, GPL), made in the browser; now only recordings play there (below). Each voice is placed left or right by where its paper or star is on the screen. The papers on air have gold names, and the stars on air gold rings.
- **Recorded voices (10 November 2026).** Most of what the radio says is now recorded once, at build time, with Kokoro (an open speech model, Apache 2.0), on the owner's computer: `pipeline/audio_render.py` writes the texts to `pipeline/audio_manifest.json` (`manifest`), makes each clip (`render`, resumable, kept outside the repository) and joins them into packs with `audio/index.json` on the site (`pack`).
  - What is recorded: two announcers who take turns, a man and a woman (am_michael and af_heart), for towns, dates and newspaper names (265 lines each); every reviewed passage, whole, in its newspaper's reader voice (440); the titles of the 40 most widely printed matched stories of each year (about 1,500), and since 10 November the titles of every matched story in four or more papers (7,031 titles in all), read by a few voices per town so that women and men read about equally often. The owner chose "the highest rated" of Kokoro's voices, then asked for more variety: the nine readers are five men and four women, American and British. On 25 November 2026 one reader, af_nicole, a whispered voice ("like whispering and sounds a bit creepy", the owner), gave way to af_kore, chosen by the owner from samples; the 1,699 clips she had read were recorded again in 32 minutes on a school helper PC, and every other paper kept its voice.
  - The browser fetches a clip by byte range from its pack, decodes it once and keeps it, so a voice starts at once and costs almost no work. A reviewed passage sounds clear; a title comes through the radio band, like a distant station; a story with no recording gets the announcer's introduction with its words on air, and on the Radio page the browser's voice reads it.
  - A click, a pick or a search relay is introduced by the announcer ("Good morning, Boston! March, seventeen ninety-seven."); pointing at a star hears its first twelve seconds.
  - **Every reviewed passage recorded (23 November 2026):** the 1,306 clips the radio lacked (the passages added since 12 November, 1805, 1806 and 1809 among them) were made with the same setup on the school PC, so all 2,396 reviewed passages have a voice (9,811 clips, 239 packs, about 360 MB).
  - **Their own site (23 November 2026):** the recordings are published from a repository of their own, `Project-02-newspaper-night-sky-audio`, so the main site stays under GitHub Pages' size limit of 1 GB (it was at 756 MB, about half of it audio). The radio first looks for `audio/` beside the page (a local preview, or an offline exhibition) and otherwise reads that site, which GitHub Pages serves to any page with byte ranges.
- **The offline bundle (23 November 2026):** the two libraries the pages loaded from jsdelivr are kept with the site in `lib/`: three.js r160 for the telescope and qrcode-generator 1.4.4 for the exhibition's codes (the original `qrcode.js`, the same bytes on jsdelivr and unpkg). The pages load them first and fall back to jsdelivr, so a copy of the site with its `audio/` runs without the internet.
- **Steadier sound (10 November 2026),** after the owner heard lag, crackle and a busy fan in Chrome. A design review (`docs/notes/2026-11-10-audio-proposal.md`) traced most of it to the code: every star passed over was sent to eSpeak and then thrown away, the queue could not be cancelled, the old set's crackle and a 60 Hz hum were written into the background, several voices could clip, and the telescope redrew 48,000 stars on every frame. Now one worker gets one text at a time and drops texts nobody wants, the last 60 voices are kept, the context waits for the touch, a limiter guards the output, the crackle and hum are gone, and the telescope draws only when something changes (30 frames a second while it only drifts). If no voice can be made, the words still go on air.
- **The radio plays on its own (10 November 2026),** at the owner's request: with the radio on, Pulses and the telescope no longer wait for a click.
  - After six seconds without input, Pulses reads a printing that has just pulsed (a reviewed passage first, for 16 seconds, otherwise a recorded title). The telescope reads the most widely printed recorded story arriving at "now" as Drift moves it; with the sky still, the dozen most widely printed in view, in date order. A search narrows it to its matches. Pointing, a click, an area or a search takes over at once.
  - The atmosphere comes in three layers, so that quick switching still reaches the news. The town's bed (harbour, street, country, or New York's traffic) runs all the time and changes at most once in 2.5 seconds. A town's own sound starts under a voice, about a second long, only once the voice has been heard for half a second, and at most once in eight seconds. The long opening (strings, church bells, the town's sound and the greeting, about five seconds) comes only when the radio is turned on, and a short one (the tuning sound, then the place and date, about two seconds) before each story the radio plays on its own.
  - The long forms of the town sounds are a little longer than before (four church bells, six ship's bells, four siren wails), as the owner asked. eSpeak is gone: a story with no recording gets the announcer's introduction and its words on air.
- **Sounds, for atmosphere only:** a long, soft string chord when the radio is first turned on in a visit, a faint hiss of the set, a tuning whistle between passages and as the dial turns, a scratch when a voice is stopped or the station changes, church bells for a new day, a ship's bell in harbour towns, horses on busy streets, birds in the country, a drum under war news. New York has a police siren, a deliberate anachronism the user asked for: since 24 November 2026 it starts about a second before the greeting, is loudest with it and fades under the reading (it used to swell for six seconds and peak over the passage).
- **Text for speech:** cut marks are dropped, words broken at line ends are joined, and words in capitals are read as words.
- **Limits:** voices differ between browsers (Edge offers natural ones). The words read aloud are the machine transcription, misreadings included. Reviewed passages record their misreadings in notes, but their text is not corrected, so the 1776 ports resolution is heard with "slaves" for the printed "staves".

**Exhibition mode (9 November 2026)**, phase 2 of `docs/site-plan.md`. This was the first exhibition; the one of 5 December 2026 replaced it ("The exhibition, moved by a clock", above), and what follows stands as it was written. `exhibit.html` plays seven scenes in a loop:
1. the sky of all the stories;
2. *Peace and Plenty* travelling, with the radio;
3. the Declaration of Independence, with the radio;
4. Independence Day vs fever in Orbit;
5. the topics from the side;
6. the gaps of 1784–86;
7. the radio in July 1776.

How it works:
- **Scenes:** each scene is a page in its exhibition mode (`?exhibit=1`: no menus or lists, large type), with a caption and a QR code for the same view on a phone.
- **A band of its own (11 November):** the caption, the QR code and the scene dots sit in a band below the scene (a column on its right on screens wider than 19:9), never over it. The band keeps one size, so the scene does not jump. Before, they floated over the scene and covered the telescope's key and the radio's text on a laptop screen. On the radio, the line being read is kept in view.
- **Touch:** a touch pauses the loop for exploring, and a minute without a touch brings it back.
- **Staff keys:** F full screen, Space pause, arrows for the scene, M for sound.
- **Daily reload:** the page reloads itself at 4 a.m.
- **Sound:** browsers play sound only after a first touch. On an unattended screen, start Chrome with `--autoplay-policy=no-user-gesture-required`.
- **Scene dots:** the dots in the band show the scene, and a tap goes to it.
- **Stars:** in exhibition mode the telescope draws its stars 1.25 to 1.7 times larger (the square root of the screen height over 480 pixels; 1.6 to 2.8 times was too large), keeps region colours bright, and fits the view to the height of the screen. It ignores saved settings, so a scene looks the same every time.
- **The radio in a story scene:** nobody points or picks at an exhibition, so the scene reads the story's first printing as it starts.
- **Not built yet:** the offline bundle, with three.js stored locally.

## Worked example · *Peace and Plenty*, October 1797

1. **The lead.** The 1797 search for the seized brig *Peace* used the pattern "brig" near "Peace". It also matched "brig *Peace and Plenty*" in three papers. That is a different ship, so it was not added to the *Peace* group.
2. **Reading.** All three passages carry the same Boston marine report: Captain Dunbar, arriving from St. Croix, says a French privateer from Guadeloupe boarded his brig and took money, letters, stores and rigging.
3. **Second search.** Searching for Dunbar's distinctive phrases ("curse on my country", "inhumanly flogged") across all 1797 pages found a fourth item: a condensed retelling headed *Fraternity* in the *Gazette of the United States* on 16 October.
4. **Scan check.** On 13 October the *Gazette of the United States* scan prints Dunbar's full statement, but RevX leaves it out. The *New Hampshire Gazette*'s "65, 55" is a transcription error; the scan reads "65, 35". Both findings are recorded.
5. **Groups.** The three full versions form a **message group**. That group sits inside a **context group**, which also holds the condensed retelling.
6. **Pulses.** There are four pulses across three newspapers in ten days:

| Date | Newspaper | Role |
|---|---|---|
| 13 Oct 1797 | Gazette of the United States (Philadelphia) | report |
| 16 Oct 1797 | Gazette of the United States | condensed report |
| 17 Oct 1797 | New Hampshire Gazette (Portsmouth) | report |
| 23 Oct 1797 | The Eagle (Hanover, N.H.) | report |

**What the example shows:** when and where this account was printed, and how its wording varied.

**What it does not show:**
- whether Dunbar's account is accurate;
- which paper copied which;
- whether newspapers outside the collection printed it.

## What counts mean

| Unit | Meaning | Not the same as |
|---|---|---|
| Page | One scanned newspaper page | An article |
| Passage (topics) | A fixed 220-word span | An article or a story |
| Selection (groups) | A reviewed excerpt about one story | An event |
| Group | Reviewed selections about one message or matter | A verified historical event |
| Pulse | One admitted selection on its publication date | How many people read it |

## Limits to keep in view

- **Not exhaustive:** the searches find candidates, and they cannot guarantee every printing. Badly damaged transcriptions can hide a match.
- **Not independent:** all reading and scan checks so far were done by AI assistants (Codex, then Claude Code). A second human reader is still needed.
- **Fragile topics:** topic labels and the number 24 are provisional, and three topics are unstable. On reprinted stories, a topic's name fits about half of the stories in its wedge.
- **Not public opinion:** newspaper coverage in a surviving archive is not the same as public opinion, and changes in coverage are not proof of cause or of resolution.

## Where to find things

| What | Where |
|---|---|
| Topic model and sampling | `pipeline/audit_dataset.py`, `pipeline/discover_topics.py` |
| Full-collection scoring and trend checks | `pipeline/recheck_full_corpus.py` |
| Story searches | `pipeline/search_chains.py`, `pipeline/search_pilot_1797.py`, `pipeline/story_phrase_search_1797.py` |
| Text-reuse families, 1797 | `pipeline/reuse_1797.py` (matching), `pipeline/reuse_families_1797.py` (grouping) |
| Reviewed stories, 1776 | `pipeline/year_search_pages.py` (the year's pages), `pipeline/story_items.py` (single printed items), `pipeline/story_phrase_search.py`; the ledger is written by `pipeline/archive_data/ledgers/make_stories_1776.py`, and `pipeline/archive_data/add_reviewed_topics.py` adds the new groups' topics |
| Matched stories, all years | `pipeline/reuse_all.py`, `pipeline/reuse_families_all.py`, `pipeline/reuse_titles_all.py`, `pipeline/story_topics_all.py`; added to the release by `pipeline/archive_data/add_reuse_layer.py`, `add_reuse_titles.py` and `add_story_topics.py` |
| Seasons check | `pipeline/check_cycles_topics.py`, with results in [seasons-check.md](seasons-check.md) |
| Cycle lengths and waves | `pipeline/check_cycle_lengths.py` (every period from 6 to 400 days; in [seasons-check.md](seasons-check.md)) and `pipeline/check_waves.py` (how a word comes back, against known history; [waves-check.md](waves-check.md)) |
| Errors found in the archive itself | `pipeline/archive_errata.py`, with every case in [archive-errata/](archive-errata/) |
| Checks of the matched stories | `pipeline/transcription_check.py` (every printing against the page's other transcription), `pipeline/audit_matched.py` (the 200-story audit); added to the release, one printing per page, by `pipeline/archive_data/add_checks_layer.py` with `merge_printings.py` |
| Review decisions and corrections | `pipeline/archive_data/ledgers/`, applied by `pipeline/archive_data/apply_ledger.py`; scan crops made by `pipeline/scan_ledger.py` |
| Data release | [`data/`](../data) (v0.11.48) |
| Website | [`site/`](../site), built by `pipeline/build_pulse_explorer.py` from the templates beside it |
