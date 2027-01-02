# Juthoor · جذور

A static Arabic reader for GitHub Pages. The 245 built-in readings include 20 guided lesson readings, 12 everyday conversations, 31 al-Fiqh al-Akbar path entries, 26 graded texts, 114 surahs and 42 Nawawi hadiths. There is no backend or API key. Serve locally with `python3 -m http.server 8783 --directory dist` and open http://localhost:8783.

## First lessons

Open `#lessons` to choose a topic. Each numbered page has a grammar guide, reading progress and links to the adjacent lessons. Lesson 5 contrasts a descriptive phrase with a complete sentence. Lesson 6 explains how two nouns express possession. Each reading includes a comprehension question and a grammar question.

Edit `lessons.py` and run `python3 lessons.py` to rebuild the readings. For new Arabic text, run `python3 word_audio.py PATH_TO_PIPER_MODEL CACHE_DIRECTORY` with the local Piper environment, include the new audio packs and index, then run `bash publish.sh --check`. Test with `python3 lessons_test.py http://localhost:8783/` while serving the site locally.

## Reading and progress

Select a word to inspect its analysis. Choose a reading, edit a meaning or note and save, or rate it immediately. Unknown, Seen, Hard, Good, Easy and Very easy follow the scheduling rules in the desktop app. Word colours and the progress panel reflect these ratings. Use Vocabulary for CSV and selective Anki exports.

Settings → Download backup transfers browser progress privately. Before switching domains or devices, download a backup on the old site. On the new site open Settings and choose the JSON file. Import replaces progress after confirmation. Original desktop JSON exports can seed vocabulary and review history. Web backups also import reviewed personal texts without replacing existing texts with the same ID. The desktop database, accounts and private corrections are never inputs to publication. There is no automatic cloud sync. Clearing site data deletes local progress.

The first online visit installs the offline cache. Check Settings before disconnecting. Recorded pronunciations stream from Quran.com only when requested. Device speech depends on the available Arabic voices and may use a network service.

## Updates

The project owner has given standing approval to publish completed Juthoor updates to [the live site](https://ersinbo.github.io/juthoor/) after checks pass. No separate confirmation is needed for routine releases. Verify the deployment and report any failures. Destructive operations and paid services still require explicit approval.

The target repository is `ersinbo/juthoor`. Choose GitHub Actions under Settings → Pages once. The workflow validates each push to main and deploys only dist. No server, runtime AI calls or paid services are required.

* Run `node check.cjs` to validate the reading data. Run `./publish.sh --check` to refresh the offline cache version and validate without committing or pushing.
* For ordinary updates commit source changes and run `./publish.sh`. This checks the build, commits tracked dist updates if needed and pushes HEAD to main. It never force-pushes.
* Run `./publish.sh --rebuild /absolute/path/to/Arabic_lute` on the desktop with its installed .venv311 and data resources to regenerate and publish. Review any source changes before running. Only public datasets and the two sample files are included. Keep additional material out of these directories unless it is cleared for publication. Update the reading manifest, translations, test counts and sample glosses together if expanding the library.
* To test a release, open it in a fresh browser profile, check Settings, rate a word, reload and verify its colour. Test both a Qur’an and a hadith reading offline. If a deployment fails, inspect the Pages workflow run before retrying.

## Data

The build uses build.py for approved resources and dictionary candidates, prepare.py for sentence analysis, corpus.py for verse-level grammar, recordings.py for checked recording locations and align.py for local English phrase alignment. Running the language models can take several minutes. The alignment script uses the desktop multilingual model on the supplied translations. Phrase links are automatic estimates. Ambiguous forms and low-confidence matches can fall back to dictionary lookup. Source files retain their supplied Arabic and English texts. The reader distinguishes English study summaries from translations.

Data notices are distributed with the site. See [Tanzil and QuranEnc](dist/NOTICE.txt), [Quranic Arabic Corpus](dist/ROOT-NOTICE.txt), [CAMeL morphology data](dist/dictionary-LICENSE.txt), [Noto Naskh Arabic](dist/fonts/LICENSE.txt) and [Hadith JSON](https://github.com/AhmedBaset/hadith-json/tree/v1.2.0). The deployed website needs only dist. Keep personal exports, caches, keys and model files outside this repository.

See [desktop comparison](COMPARISON.md) for reader shortcuts, supported workflows, limitations and browser tests.

Hover over an Arabic word to preview its meaning. Left moves forward in Arabic reading order, Right moves back, and Up or Down selects the nearest word on the adjacent line. Press Enter to open details, Escape to hide the preview, or 0–5 to rate. Run `python hover_test.py URL` to check navigation, saved meanings and page transitions.

Click or tap a word to pin it. Use the on-screen arrows, arrow keys or another word to move the selection. Details opens the complete entry. Click outside the words and selection bar or press Escape to dismiss.

The pinned panel shows the lemma, linked root, part of speech, grammar, meaning and occurrence count for the open reading. Use its six rating buttons, Save word or pronunciation controls without leaving the passage. Details opens editing and Qur’an examples.

## Saved roots and speech

Expand the saved count in the reader to see distinct vocabulary cards with that root. The current word counts if saved. Root comparisons ignore separators and vowel marks. The Roots page and Vocabulary filter also show counts.

The first two readings and their individual words use 50 locally rendered SILMA MP3s. Additional stories have sentence-level narration. All bundled audio is cached for offline playback. Settings → Arabic audio controls playback speed and the fallback Arabic voice. Hadith passages use device speech. Qur’an pages stream Alafasy recitation, and individual word recordings stream from Quran.com. The synthetic clips are generated by voice.py using the original speech worker and ffmpeg. See dist/speech/NOTICE.txt for credits.

### Anki

Use **Export to Anki** from Reading options or Vocabulary. Select levels, preview individual cards and choose a destination. Hard and Good start selected.

- **Download .apkg** creates a deck entirely in the browser. Reimports use a stable web GUID. Apple and Android users can open it with an Anki package importer. SILMA recordings ship with the short readings. Quran.com clips need network access and browser permission to fetch them. Unavailable clips leave a text card. Desktop voice generation is unavailable on Pages.
- **Send directly** needs Anki Desktop with AnkiConnect on this computer and local network access in the browser. Allow only the specific trusted site origin in AnkiConnect, never a wildcard. Approval applies to all pages on the same origin. The optional key stays in the dialog. Decks must exist. Duplicates are skipped unless you enable updates and confirm. Updates match one exact JuthoorID across decks without rescheduling. A nine-field model needs an Audio field and {{Audio}} on the front for playback.
- **Existing desktop cards** use private database IDs. Connect or load a desktop Juthoor CSV, then explicitly link the correct sense. Use direct send or the nine-field CSV with HTML and first-field matching on Juthoor Arabic. Leave Audio unmapped. Avoid mixing package imports with desktop/CSV notes because Anki package matching uses GUIDs instead of JuthoorID. Links are saved with browser vocabulary. Anki review history is independent.

The package writer lazy-loads vendored sql.js 1.13.0 and fflate 0.8.2 (MIT licenses in dist/vendor). Run anki_template.py with genanki 0.13.1 after modifying note templates. Run anki_test.py URL sample.apkg with Playwright and then anki_import_test.py sample.apkg with the Anki Python package. Tests mock AnkiConnect and use a temporary collection.

### Text review

Use Library → Add text to paste Arabic and English in paired lines or import a complete JSON analysis. Use Reading options → Review text & words for any existing reading. A dictionary match is a draft and may miss inflections, ambiguous meanings or idioms. Supply the full translation or have your chosen LLM complete it.

Copy the changes-only prompt for one passage or the full text. The model returns only modified fields, keyed by passage ID and numbered word occurrence. An empty changes array leaves everything intact. Stale or mismatched patches are rejected as a unit. Paste the reply into the same editor, preview changes, edit individual entries and save. No content is sent automatically. Review imports preserve the source Arabic and require an exact word sequence. For a different Arabic source, import a new complete analysis. Use the example in the import panel for the format. A phrase spans multiple word entries by repeating its Arabic and English on each member.

Saving a built-in reading creates a personal copy. Corrections apply to reading occurrences without rewriting saved cards. Download analysis JSON for transfer or backup. Run text_review_test.py URL with the same Playwright setup as the reader tests.

Each passage accepts optional natural English (`english`) and close English (`literal`). Paste Arabic alone or include an existing translation. The changes-only prompt requests missing translations together in one passage update. A live word-by-word gloss line remains available until a literal rendering is provided. Browsers exposing an Arabic-to-English Translator model can draft missing natural English on device with user consent. Existing translations are left intact. The reader’s English toggle controls both versions.

The reader uses dist/syntax.js to combine morphology with nearby words, explicit endings and editorial notes. It preserves saved personal grammar. The first 24 practice readings each have a reading pattern, also shown in cumulative reviews. Source spelling is retained except for separating two joined words at ينقُصُ وَالمؤمنونَ. Run node syntax_test.cjs to validate token coverage across all shelves. Automated analysis is a study aid and can be ambiguous.

### Copy text for AI

The reader prepares the prompt locally. Only the clipboard workflow is available for AI review. The optional helper now serves local Anki audio exclusively. Restart an older installation with systemctl --user restart juthoor-review after updating.

### Reusing saved review work

The browser remembers reviewed passages and saved lemma/root edits with the personal reading. A new draft can reuse an exact Arabic passage when the supplied English is absent or identical. Conflicting saved analyses are skipped. The copy button excludes unchanged, reviewed passages by default. Choose **Recheck saved passages too** for a fresh assessment. For a different sentence, only matching surface forms and parts of speech with compatible lemmas and unambiguous saved edits supply lexical corrections. Grammar and translations are contextual. No server-side training occurs. Run reuse_test.py URL for a simulated regression test.

For audio, use .apkg or direct send. CSV contains text only. If recordings are unavailable, export tries the optional local SILMA voice through the private helper. It needs the desktop Arabic_lute SILMA installation and ffmpeg. Missing clips prompt before continuing. To fix existing notes, connect to Anki Desktop, select matching saved words and choose **Repair missing audio**. Confirm changes to missing playback tags or fields if prompted. This action only updates Audio on ID-matched notes with missing recordings. It does not reschedule cards.

### Graded short readings

The original stories in graded.txt and beginners.txt use approximate A1–C2 difficulty labels. Each line contains Arabic, natural English, literal English and pipe-separated word glosses in reading order. graded.py validates counts and builds dist/graded.json using the local analyzer during --rebuild. Keep the existing story order stable for saved reading positions. Stories without bundled narration use browser Arabic speech. Run graded_test.py URL for mobile and desktop offline checks.
The longer A1 and A2 readings in beginners.txt include three focus roots per header. Each must occur in the story and have at least 100 occurrences in the bundled Quran index. Use the longer beginner stories filter to find them.

## Towards al-Fiqh al-Akbar

Open #fiqh for 24 original bilingual exercises, six cumulative reviews and the [Arabic matn](https://alsunna.org/maktaba/alfiqh.htm) attributed to Abu Hanifa. The source retains partial vowels, omitting editorial footnotes, elongation marks and introductory matter. The practice texts and matn have occurrence-specific English glosses and grammar notes in dist/fiqh.json. Cumulative reviews reuse those entries. Reviewed notes take precedence over automatic parsing, with saved personal meanings shown separately. The exercises are educational paraphrases and stories. dist/fiqh.json contains the readings. dist/fiqh.js uses local card ratings to choose a reading in the current unit and adapt page breaks. Coverage counts occurrences at level 4 or 5. Run python3 fiqh_test.py against a local site URL to check both screen sizes and offline mode.

## Guided practice and narration

Each short reading and dialogue ends with two questions. Edit practice.txt in three-line groups (reading ID, topic and exact phrase, then two questions with the correct option first, two distractors and feedback). Run `python3 practice.py` after edits. The app shuffles answer choices and stores completion in the reading position. Personal texts have no public share link.

Run `python3 narrate.py /path/to/Arabic_lute` with the local SILMA setup to render new graded sentences. Use `python3 narrate.py --index` to include only fully rendered stories. Review the audio before publishing. The SHA-256 prefix in each filename binds the clip to the exact vocalised sentence. Run `bash publish.sh --check` and `python3 practice_test.py URL` to check the bank, offline speech, sharing and saved progress.

## Everyday conversations

The 12 original Modern Standard Arabic dialogues use s26–s37 and include 49 individually playable SILMA clips. Each turn has a natural translation, a literal reading, and one record per Arabic word with a gloss, lemma, root when relevant, part of speech, zero-based natural English word positions and an explanation. Edit conversations.txt, run `python3 conversations.py`, then build the practice bank. Keep the IDs stable. Run `python3 dialogue_test.py URL` to verify both roles and all highlighted spans offline. Role-play uses English cue cards, including when the regular translation is hidden. It does not record the learner.

## Nawawi reading notes

The supplied English dataset has missing passages in reports 6, 8, 9, 10, 16, 19, 25, 31, 33, 36, 37 and 40. For those reports, the reader displays a labelled English study summary with a link to the full reference. It does not use a summary as a translation for a saved word, an export or a phrase match. Original resources remain unchanged. The notes are language-learning aids. Use the linked editions when citing a report. Edit hadith-guide.txt and hadith-aids.txt, run `python3 hadith_guide.py` to validate all excerpts, and check with `python3 hadith_test.py URL`.

## Release checks

The site uses a 1200 × 630 social card rendered from the existing artwork. Run `python3 share_preview.py` after changing the branding. With Python Playwright, Chrome and full Git history available, `python3 upgrade_test.py` checks the original public build upgrading in place. `python3 playback_test.py URL` decodes all cached MP3s and checks seeking, interruption, recovery and paused playback. Device voices vary. The reader resumes device speech at the start of the paused line.

For a dialogue-only audio refresh run `python3 narrate.py /path/to/Arabic_lute --dialogues` and then `python3 narrate.py --index`. Stage only the filenames in dist/narration.js. Do not publish incomplete renders or add private voice inputs.

## Site navigation

Use the main navigation for Library, Vocabulary, Roots and Review. Browse opens the collection list on desktop and mobile. Settings remains in the header. Breadcrumbs show the current location and link back to its collection, including individual lesson topics. The reader’s focus mode hides site navigation until you exit focus mode.

Collection paths and reading return links share the destination definitions in `dist/navigation.js`. Run `python3 navigation_test.py URL` against a local server with Playwright and Chrome installed to check desktop and mobile navigation.

## Textbook layout

The lesson index appears beside the reading area on wide screens and as a disclosure on narrow screens. It tracks completed readings and the current lesson. Focus mode hides the index. The paper and ink styles live in `dist/textbook.css` and support both themes. Run `python3 textbook_test.py URL` against a local server for layout checks.

## Study paths

The library offers a beginner path through First lessons and A1–A2 stories, and an intermediate path to B1–B2 stories. Story filters can be shared using `#samples/beginner`, `#samples/intermediate` or an individual level. Clear the filter to browse every level. The lesson index appears only in First lessons and its readings. Run `python3 study_paths_test.py URL` against a local server for browser checks.

## Reading appearance

The textbook stylesheet provides high-contrast bilingual collection links, chapter headings, grammar notes and compact reading progress indicators. Both themes retain the existing vocabulary rating colours and reading controls.
