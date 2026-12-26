# Juthoor feature comparison

Compared the GitHub Pages release 242c4d2 against the installed desktop reader, README, templates, data and Python services. Both editions use a bilingual Arabic reader. The website keeps its existing navigation and library.

| Area | Earlier website | Updated GitHub Pages edition | Remaining desktop differences |
|---|---|---|---|
| Reading | Fixed pagination, font size and English toggle | Reading options include focus mode, scroll or pages, page jump, target word count, spacing, diacritic display, page speech and Anki export. Reading position is stored locally. | A long verse stays intact. The browser does not generate new diacritics. |
| Learning | Six buttons inside a word dialog | Hover or select a word and press 0–5. The current level is outlined. The dashboard shows seven days of UTC activity and counts saved roots. The reader counts occurrences and shows familiarity. | The web edition groups by indexed lemma and part of speech when available. It cannot resolve every desktop homograph or reanalyse the sentence. |
| Meaning and roots | Separate root list, possible readings, estimated phrase | Open In this passage for context, or Qur’an examples & root connections for direct and related matches with links, notes and highlighted text. Word formation uses stored morphology and the desktop pattern rules. | English matches are estimates. Examples depend on the fixed grammar index. There is no live machine translation, model refresh or full desktop word-sense pipeline. |
| Vocabulary | Search, meaning, root and notes | Filters by level and root, search including lemma, sort by lemma, next review or recent rating, edit lemma and part of speech, see the latest 100 ratings. | Editing the displayed lemma keeps the same card and review history. It does not merge entries or change the source corpus. |
| Reviews | Spaced repetition and examples | The original six transitions remain. Reveal an answer to rate by number key and see stored English context when available. | Old cards may have no stored English example. |
| Appearance | Dark mode and text size | Four desktop colour presets and custom light and dark colours. Narrow screens use a bottom word drawer. | Saved palette collections are not transferred. |
| Anki | All-card TSV | Export a page, a reading or saved vocabulary with level selection, missing-meaning preview, stable web IDs, nine fields and the desktop HTML templates. General CSV remains separate. | Web IDs do not match previous desktop IDs. No direct AnkiConnect, bundled audio or APKG generation. Test importing into a separate deck before combining collections. |
| Backup | Local JSON backup and import | Confirmation compares incoming and current card and review counts. Desktop import retains lemma and part of speech. | No automatic sync, account login or full SQLite restore. Back up before clearing browser data or moving devices. |
| Texts and AI | 158 fixed readings | Same 114 surahs, 42 hadiths and two sample passages. Existing local texts remain readable. | Creating, importing and editing texts remain intentionally disabled. No ChatGPT account integration, generated stories or live AI requests. |
| Speech | Device voices and streamed Qur’an word recordings | Same sources plus device speech for the visible reading. | Recorded audio needs internet. Device speech is synthetic and voice support varies. Local desktop neural voices are not bundled. |

## Checks

Run `./publish.sh --check` for dataset, syntax and scheduling checks. With Python Playwright and Google Chrome installed, run `python smoke.py URL` and `python features_test.py URL` with the full site URL including its trailing slash. They use isolated profiles at 390 and 1280 pixels. They test browser behaviour and export contents, not a physical phone, actual Anki import, every pronunciation or the linguistic accuracy of every automatic match.
