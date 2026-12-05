# Pipeline

This folder holds the code that turns the archive into the data release and the website, in the order it runs. It uses Python 3.12, with the packages in [`requirements.txt`](requirements.txt).

> **These are the project's working scripts, copied as they are.** They keep the working folder layout: scripts and the raw dataset in `work/`, results in `outputs/`.
>
> They are here so you can read how each step was done. To run the whole chain again you need the dataset: six Parquet files, about 1.8 GB, downloaded from Hugging Face at the pinned revision. You also need that layout: put this folder's contents in `work/` and run each script from the folder above it.

## 1 · Audit and topics

| Script | What it does |
|---|---|
| `audit_dataset.py` | Checks the six dataset files against their published checksums. Applies the usability rule (at least 200 words in one transcription) and flags duplicate pages. Counts coverage by year and newspaper. |
| `discover_topics.py` | Samples 4,100 pages, at most 100 per year and spread across the papers, and cuts them into 220-word passages. Fits the 24-topic model (TF-IDF and NMF), then fits it a second time from another random start to check stability. |
| `recheck_full_corpus.py` | Applies the frozen model to all usable pages without refitting, for trend checks, and runs the phrase-led evidence search. |

## 2 · AI-reviewed stories (1770–1783 and 1787–1810)

| Script | What it does |
|---|---|
| `search_chains.py` | The first pilot, which searches both transcriptions for three message families in fixed date windows. |
| `search_pilot_1797.py` | Search for the two 1797 message dossiers, repeated with a recorded version. |
| `reuse_1797.py` | Text reuse in 1797. It compares five-word fingerprints, then aligns the texts word by word: at least 80 words, at least 70% similar, at most 120 days apart. |
| `reuse_families_1797.py` | Groups the 1797 matches into candidate story families, which were then read. |
| `story_phrase_search_1797.py` | Phrase searches over all 1797 pages, to find printings the matcher missed. |
| `year_search_pages.py` | For any year (used for 1770–1783 and 1787–1810): writes the year's pages with both transcriptions, for the two scripts below. |
| `story_items.py` | Splits the year's matched stories into single printed items, since many join neighbouring items, and finds every page that prints each one. |
| `story_phrase_search.py` | Phrase searches over the year's pages, in both transcriptions, to confirm the printings of the chosen items. |
| `scan_ledger.py` | Downloads the pinned scan of every passage in a ledger and crops the passage for checking. |
| `archive_data/ledgers/` | The review decisions. Each candidate is recorded as admitted, excluded or kept as a lead, with a reason and the scan findings. `make_stories_1776.py` (and the scripts for 1770–1775, 1777–1783 and 1787–1810 beside it) writes a year's ledger from the chosen stories and the review findings. |
| `not_admitted.py`, `not_admitted.json` | The items the reviews read and did not admit, every year, each with its reason ([the list](../docs/not-admitted/README.md)). The script checks that every item a ledger records as not admitted is listed or accounted for, so nothing drops out of view. |

## 3 · Matched stories, all years

| Script | What it does |
|---|---|
| `reuse_all.py` | The same text-reuse method over all 41 years (`tokens`, then `match`). Takes hours. |
| `reuse_families_all.py` | Joins overlapping matches into the matched stories, and flags the long-running ones. |
| `reuse_titles_all.py` | Gives each story a title from the text printed just before its shared wording, so the title starts where the item starts. |
| `story_topics_all.py` | Applies the frozen topic model to every printing. A story takes its strongest topic. |
| `check_cycles_topics.py` | The seasons check behind the telescope's Orbit view ([results](../docs/seasons-check.md)). |
| `transcription_check.py` | Checks every printing against the page's other machine transcription: is the passage in both? |
| `audit_matched.py` | The audit of 200 random matched stories: draws the sample, cuts the scan crops, prepares the reviewers' batches and sums up their verdicts. |

## 4 · Data releases (`archive_data/`)

| Script | What it does |
|---|---|
| `build.py` | Builds the first release (v0.1.0) from the pinned project inputs. |
| `migrate_v0_2_0.py`, `apply_ledger.py` | Apply a review's ledger to the previous release to make the next one, with topic rows for its new groups. `--keep-current` cuts a release without switching the site to it (v0.7.2). |
| `set_current.py` | Switch `CURRENT.json` to a release, after checking every file of it against its manifest. |
| `apply_corrections.py` | Makes a correction release. It adds notes that supersede the old ones and never edits them; a few plain text fields can change, with the old value kept (v0.6.1, the English notes). |
| `add_reuse_layer.py`, `add_reuse_titles.py`, `add_story_topics.py` | Add the matched-story layers: v0.5.0, v0.5.1 and v0.5.2. |
| `add_checks_layer.py`, `merge_printings.py` | v0.6.0: count each printing once per page, and add the transcription checks and the audit. |
| `add_reviewed_topics.py` | v0.7.1: topics for AI-reviewed groups added after the topic layer (the 1776 stories), from the same frozen model. |
| `refile_revx_pages.py` | v0.8.1: files matched printings under the scan pages their RevX text transcribes, in the 133 issues whose RevX pages are stored under other pages. The check behind it is `revx_page_shift_check/check_page_shift.py`. |
| `redate_issues.py` | v0.10.2: dates the 106 misfiled Kentucky Gazette issues as printed; ids keep the filed date. The checks behind it are `kentucky_gazette_dates/check_dates.py` (every masthead of the series) and `kentucky_gazette_dates/rematch.py` (the pages matched again in the windows of their printed dates). |
| `validate.py` | Integrity and count checks. Every release must pass them; v0.11.48 passes 7,348. |
| `consumer.py`, `check_consumers.py` | Read a release without the website, and check that the site agrees with the release. |

Releases are never edited. New evidence always makes a new version; see [`archive_data/README.md`](archive_data/README.md) for the commands.

## 5 · The website

| File | What it does |
|---|---|
| `build_pulse_explorer.py` | Builds the whole site from the current release: the pages, their data files, and the shared header and footer. |
| `home.html`, `telescope.html`, `radio.html`, `exhibit.html`, `method.html`, `notes.html` | The page templates. `pulses_moved.html` is what remains of Pulses, retired on 1 December 2026: it sends old links on to the story or the sky. |
| `story.js`, `story_data.py` | The story view, the same wherever a story is named (beside the sky, and from a row of a thread), and the module that writes its data: one file per AI-reviewed year, with each printing's scan-check grade. The scan verdicts it reads stay in the working project. |
| `site_parts.py`, `site.css`, `glass.js` | The header and footer that every page shares, the styles and the glass controls. |
| `findings.html`, `findings_parts.py` | Findings: the page, and the module that computes each finding's numbers and chart from the build's data. |
| `exhibit.html`, `exhibit_parts.py` | The exhibition: the page that plays the site by itself on a large screen, and the module that reads its scenes, and every sentence on its label, from what the site already says (the build stops if one is missing). |
| `stories.html`, `stories_parts.py`, `stories.json` | Threads: the page; the threads (storylines in the ledger), written for each affair, not generated; and the module that checks each storyline before rendering it (each opening shown comes from a printing whose transcription the scan check found faithful, every quoted phrase is in a printing, its group or its scan verdict, and dates and counts come from the data). The scan verdicts it reads stay in the working project. |
| `notebook.html`, `notebook_parts.py`, `notebook.json` | Notebook: the page, its checks, and its entries, written as the work goes on. |
| `radio.js` | The voices in the visitor's browser (a story's Read aloud button; the radio that read day by day was withdrawn as a page on 1 December 2026): the recorded voices, the browser's own voice for a story that has no recording, and the synthesised sounds. |
| `audio_render.py`, `audio_manifest.json` | Records the radio's voices once, at build time, with Kokoro (an open speech model, Apache 2.0): the list of clips, the recording and the packs, published from their own repository, [Project-02-newspaper-night-sky-audio](https://github.com/Major-Studio-1/Project-02-newspaper-night-sky-audio). |
| `export_public_repo.py` | Makes this repository from the working project. |
