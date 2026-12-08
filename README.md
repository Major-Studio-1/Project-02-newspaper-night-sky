# Newspaper Night Sky

**How news moved through American newspapers, 1770–1810.**
Every story printed in two or more papers of one surviving archive, 48,406 in all. You can explore them as a sky of stars, open any star to see where and when it was printed, and follow one affair from story to story.

**[Open the website →](https://newspapers.icare.love/)** · [How it works](https://newspapers.icare.love/method.html) · Major Studio 1, Project 02

![The story telescope: every story is a star, and the further away a star is, the earlier the story](docs/images/telescope-side.jpg)

## The question

Society has a limited amount of attention, and problems keep coming back. So what can a surviving archive of early American newspapers show about how news spread, how long it stayed in print, and what kept coming back?

The project answers with **observed facts, not big claims**: *newspaper X printed this on date Y*. It never draws who-copied-whom lines unless a paper names its source. It also shows where the archive is missing pages, so a gap in the archive is never mistaken for silence. Readers draw their own conclusions.

## What you can do on the site

| Page | What it shows |
|---|---|
| **[Telescope](https://newspapers.icare.love/telescope.html)** | All 48,406 stories as stars. Time runs into the depth: the front is "now", and the further away a star is, the earlier the story. You can arrange the stars by **place** (town of first printing), **topic** (24 topics in seven families), or **orbit** (time of year), and colour them by **region**. You can search any word, **compare** up to three searches in colour (for example France · Britain · Congress), turn and zoom the view, and let time drift. **Click a star and its story opens beside the sky:** whether it is AI-reviewed or matched by algorithm, a row for each newspaper with the days it printed the story (and the days its issues survive), the words beside the page scan, and every printing as a table. |
| **[Threads](https://newspapers.icare.love/stories.html)** | Eight affairs followed from story to story, in the order the papers printed them: Boston and the Congress in 1774, the King and Congress in 1776, the embargo of 1808 and five more. Each thread is one sentence, a chart and a numbered list of its printed pieces; a row opens the story, with its words beside the scan. |
| **[Listen](https://newspapers.icare.love/radio.html)** | A year of the archive, or one of its stories, as music: every note is a surviving issue or a printing. In the telescope and on Threads, the printing a story shows can also be read aloud (Read aloud): by a recorded voice where the story is AI-reviewed, otherwise by your browser's own voice. The site sends nothing anywhere and generates nothing as you listen. |
| **[How it works](https://newspapers.icare.love/method.html)** | The method in plain language, and what the site cannot tell you. |
| **[Exhibition](https://newspapers.icare.love/exhibit.html)** | The site playing by itself on a large screen: a label and a picture, a QR code for each view, and a touch to explore. |

| | |
|---|---|
| ![A story open beside the sky: the Declaration of Independence, newspaper by newspaper, July 1776](docs/images/story.jpg) | ![Orbit view: fever reports cluster in July to September](docs/images/telescope-orbit.jpg) |

## What it shows

- **Reprinting was how news travelled.** The archive holds 48,251 stories printed in two or more of its papers (164,149 printings in all). About two thirds of them were printed in exactly two. In 1776, 14 of the archive's 16 papers of that year printed the Declaration of Independence between 6 and 26 July.
- **Some news returns with the seasons.** Independence Day stories cluster in summer: 81% fall in July–September, in 25 of the 30 years that have them. The President's annual speech comes in November–January, fever in late summer, ice in winter, and Congress while it sits. Fires show no rhythm. The surviving pages are spread evenly over the year, so these rhythms do not come from gaps in the archive. ([the check](docs/seasons-check.md))
- **The archive has a shape.** Only two newspaper series survive for 1785–86, against 10 to 17 a year after 1800. Before 1800 the papers are mostly from New England and the Middle States; from 1802 about half are from Virginia, Washington, Kentucky and South Carolina. The site keeps these gaps visible.
- **Machine transcriptions need checking.** For 1770–1783 and 1787–1810, 857 stories were reviewed by AI: every printing was compared with its page scan. In one, the transcription reads "distressed" where the paper printed "dismasted". Every paper printed Congress's resolutions of 6 April 1776 with "ſtaves" (staves), and the transcription reads "slaves" in eight of the nine. Another transcription leaves out a 350-word statement that is plainly on the page. Every error found in the archive itself, in where pages and issues are filed and in what the transcriptions say, is listed for the archive's keepers in [docs/archive-errata](docs/archive-errata/README.md).

## How it was made

```mermaid
flowchart LR
  A["77,793 scanned pages<br/>110 newspaper series<br/>(Library of Congress, via the Smithsonian)"] --> B["Audit:<br/>which pages are usable"]
  B --> C["Text reuse:<br/>shared wording across papers"]
  C --> D["Matched stories<br/>(by algorithm, not reviewed)"]
  B --> E["Close reading and scan checks<br/>(1770–1783 and 1787–1810)"]
  E --> F["AI-reviewed stories"]
  D & F --> G["Versioned data release<br/>with validation"]
  G --> H["Website:<br/>the sky, the story, the threads"]
```

There are two tiers of story, and they are kept apart everywhere:

- **AI-reviewed stories:** AI read and grouped them, and compared every printing with its page scan.
- **Matched stories:** an algorithm put them together, from long runs of shared wording in the machine transcriptions. They are not reviewed.

The reading and scan checks were done with AI assistants. An independent human second reading is still to come. The full account is in [docs/process.md](docs/process.md).

## Repository

| Folder | What is in it |
|---|---|
| [`site/`](site) | The website, ready to serve: its pages and an exhibition loop, with the data they load. The first telescope is kept as `telescope-v1.html`. |
| [`data/`](data) | The current data release (v0.11.48): tables, the matched-story data, the schema and the validation |
| [`pipeline/`](pipeline) | The code, in the order it runs: audit, topics, finding stories, data releases, the site |
| [`docs/`](docs) | The full process, the seasons and waves checks, the errors found in the archive, the items the reviews read and did not admit, and the site plan |
| [`process/`](process) | How the three original proposals and their sketches became this site |

The recorded voices and the music's recordings are published from a repository of their own, [Project-02-newspaper-night-sky-audio](https://github.com/Major-Studio-1/Project-02-newspaper-night-sky-audio), so this site stays under GitHub Pages' size limit of 1 GB.

**For AI tools (MCP):** the [Night Sky kit](https://github.com/Major-Studio-1/Project-02-newspaper-night-sky-kit) is an MCP server, a figure kit and the sky engine, in a repository of its own. With it an AI tool can hand a person this archive's figures, data slices and night sky, each with its tier of evidence, its coverage and the credit, and can build the same sky from the person's own collection. The site says the same in [How it works](https://newspapers.icare.love/method.html#ai), and gives AI tools that read web pages a short guide at [`llms.txt`](https://newspapers.icare.love/llms.txt).

**Run the site locally** (any Python 3):

```bash
python -m http.server 8000 --directory site
```

Then open <http://localhost:8000>. The pages load their data over HTTP, so opening the files directly does not work.

## Limits

- **Not everything printed:** the site shows only what survives in this collection and could be read from its transcriptions.
- **Not public opinion:** how often papers printed something is not how much people cared about it.
- **Not copying routes:** the order of printing does not show who copied whom, unless a paper names its source.
- **Matched stories are not reviewed:** a match can join neighbouring items, and damaged text is missed.

## Credits

**Data:** the Smithsonian's *Revolution Crossroads* collection, drawn from the Library of Congress's *Chronicling America* newspapers. It is the Hugging Face dataset `RevolutionCrossroads/loc_chronicling_america_1770-1810`, pinned at revision `0b97906`.

**Made by** Haolong for Major Studio 1. The analysis, code and writing were developed with AI assistants (OpenAI Codex and Anthropic Claude Code). The sketches in `process/` are AI-assisted digital drafts.
