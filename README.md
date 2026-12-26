# Juthoor browser edition

The complete static app is in dist. Run `python3 -m http.server 8783 --directory dist` and open http://localhost:8783. No server database, API keys, analytics or AI requests. Browser speech depends on installed voices and may use a device service. The public site is https://juthoor-arabic.transparentdolphin6.chatgpt.site/

## Updates

Edit dist directly. Change the cache version in both app.js and sw.js on each release. Check both with node --check. Test with a new browser profile and an existing profile. Commit changes to Git. For the hosted Sites project, ask Codex to publish the updated source for the ID in .openai/hosting.json. Publishing needs Sites credentials and a saved deployment version. A Git push alone does not publish this public Site. For a separate GitHub Pages deployment, push this web repository to main and select GitHub Actions under Settings → Pages. The included workflow uploads only dist. Do not push the desktop repository or private backups.

Refresh public resources with `python3 build.py /path/to/Arabic_lute` using the original installed resources. Review changes before publishing. Preserve data notices. The reader uses Noto Naskh Arabic, the original samples, Tanzil via Quran JSON, QuranEnc Saheeh International 1.1.2, hadith-json v1.2.0, the existing Quranic Arabic Corpus root index and a compact stem index derived from the installed CAMeL morphology database. See Settings for attribution. Glosses are candidates, not contextual translations. The web scheduler follows app/services/spaced_repetition.py.

## Storage

Use Settings → Download backup and transfer the file privately. Imports replace local web state. The desktop JSON export can seed browser texts, saved and reviewed vocabulary, schedules and review history. Desktop-only analysis, exact reading offsets, preferences and account connections stay on desktop. Web files are not desktop restore files. Browser storage has a quota and may be cleared. Use one tab at a time. Avoid shared browser profiles. No automatic synchronization. Offline use requires successful first cache installation. No paid services configured.
