# Juthoor · جذور

A static Arabic reader for GitHub Pages. The 158 fixed readings include two short texts, 114 surahs and 42 Nawawi hadiths. There is no backend or API key. Serve locally with `python3 -m http.server 8783 --directory dist` and open http://localhost:8783.

## Reading and progress

Select a word to inspect its analysis. Choose a reading, edit a meaning or note and save, or rate it immediately. Unknown, Seen, Hard, Good, Easy and Very easy follow the scheduling rules in the desktop app. Word colours and the progress panel reflect these ratings. Use Vocabulary for CSV and selective Anki exports.

Settings → Download backup transfers browser progress privately. Before switching domains or devices, download a backup on the old site. On the new site open Settings and choose the JSON file. Import replaces progress after confirmation. Original desktop JSON exports can seed vocabulary and review history. Text imports are disabled. Texts already stored in the same browser remain readable. The desktop database, accounts and private corrections are never inputs to publication. There is no automatic cloud sync. Clearing site data deletes local progress.

The first online visit installs the offline cache. Check Settings before disconnecting. Recorded pronunciations stream from Quran.com only when requested. Device speech depends on the available Arabic voices and may use a network service.

## Updates

The target repository is `ersinbo/juthoor`. Choose GitHub Actions under Settings → Pages once. The workflow validates each push to main and deploys only dist. No server, runtime AI calls or paid services are required.

* Run `node check.cjs` to validate the reading data. Run `./publish.sh --check` to refresh the offline cache version and validate without committing or pushing.
* For ordinary updates commit source changes and run `./publish.sh`. This checks the build, commits tracked dist updates if needed and pushes HEAD to main. It never force-pushes.
* Run `./publish.sh --rebuild /absolute/path/to/Arabic_lute` on the desktop with its installed .venv311 and data resources to regenerate and publish. Review any source changes before running. Only public datasets and the two sample files are included. Keep additional material out of these directories unless it is cleared for publication. Update the reading manifest, translations, test counts and sample glosses together if expanding the library.
* To test a release, open it in a fresh browser profile, check Settings, rate a word, reload and verify its colour. Test both a Qur’an and a hadith reading offline. If a deployment fails, inspect the Pages workflow run before retrying.

## Data

The build uses build.py for approved resources and dictionary candidates, prepare.py for sentence analysis, corpus.py for verse-level grammar, recordings.py for checked recording locations and align.py for local English phrase alignment. Running the language models can take several minutes. The alignment script uses the desktop multilingual model on the supplied translations. Phrase links are automatic estimates. Ambiguous forms and low-confidence matches can fall back to dictionary lookup. English translations and Arabic source text remain unchanged.

Data notices are distributed with the site. See [Tanzil and QuranEnc](dist/NOTICE.txt), [Quranic Arabic Corpus](dist/ROOT-NOTICE.txt), [CAMeL morphology data](dist/dictionary-LICENSE.txt), [Noto Naskh Arabic](dist/fonts/LICENSE.txt) and [Hadith JSON](https://github.com/AhmedBaset/hadith-json/tree/v1.2.0). The deployed website needs only dist. Keep personal exports, caches, keys and model files outside this repository.

See [desktop comparison](COMPARISON.md) for reader shortcuts, supported workflows, limitations and browser tests.

Hover over an Arabic word to preview its meaning. Left moves forward in Arabic reading order, Right moves back, and Up or Down selects the nearest word on the adjacent line. Press Enter to open details, Escape to hide the preview, or 0–5 to rate. Run `python hover_test.py URL` to check navigation, saved meanings and page transitions.

Click or tap a word to pin it. Use the on-screen arrows, arrow keys or another word to move the selection. Details opens the complete entry. Click outside the words and selection bar or press Escape to dismiss.

The pinned panel shows the lemma, linked root, part of speech, grammar, meaning and occurrence count for the open reading. Use its six rating buttons, Save word or pronunciation controls without leaving the passage. Details opens editing and Qur’an examples.

## Saved roots and speech

Expand the saved count in the reader to see distinct vocabulary cards with that root. The current word counts if saved. Root comparisons ignore separators and vowel marks. The Roots page and Vocabulary filter also show counts.

The two short readings and their individual words use 50 locally rendered SILMA MP3s, cached for offline playback. Settings → Arabic audio controls playback speed and the fallback Arabic voice. Hadith passages use device speech. Qur’an pages stream Alafasy recitation, and individual word recordings stream from Quran.com. The synthetic clips are generated by voice.py using the original speech worker and ffmpeg. See dist/speech/NOTICE.txt for credits.
