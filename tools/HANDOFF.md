# Sori: notes for the next Claude chat

Two versions share one codebase:
- `tools/claude-version/`: the source (index.html, app.js, app.css, data.js, sfx, font). Also the Claude artifact "Sori" (slug 9b9c73e6-5f4e-4539-b0c7-baf70ebc22ee).
- Repo root: the installable app built from it (`python3 tools/build_standalone.py` from a folder that has app/ and standalone-src/; it adds standalone.js, icons, manifest, service worker). Live at https://melvyu.github.io/Sori/ (GitHub Pages, branch main, root).

## Done: recorded voices (ElevenLabs, 18 Dec 2026)
Voice: 온담 (YqC99jwBYfaDjlBypyn8), eleven_multilingual_v2, batches of ~10-20 items with 1s break tags; split with tools/vsplit.py (pauses) or tools/valign.py (free alignment via transcribe on the speech node); packed by tools/vpack.py into voice/n*.mp3 (normal) and voice/s*.mp3 (slowed 0.8 with ffmpeg atempo). To add new lines: generate the same way, split, repack.

## (old notes) recorded voices
Needs `elevenlabsusercontent.com` in claude.ai Settings > Capabilities (allowed domains) so the session can download clips.
1. `node tools/voicelist.js` (expects data.js at app/data.js) writes voice-list.json: 758 Korean texts, about 2,300 characters (every CV syllable, final blocks, words, sentences, scene lines).
2. Generate with one native Korean voice (pick from creative_list_voices, languages ko), in batches of about 40 items with a clear pause between them; split on silence with ffmpeg, check each batch's piece count matches, trim, and pack the pieces back into a few sprite files (mp3).
3. Also make a slower take (speed about 0.8) for the "Slow" setting.
4. Write `voice/index.json` as {"normal": {text: [file, startSec, lengthSec]}, "slow": {...}} next to index.html. app.js already plays these through Web Audio (audio.loadVoice / audio.playRecorded); nothing else to change.
5. Add voice/ to the artifact (publish_files) and rebuild + push the installed app (build script adds voice files to the offline cache).

## Still open
- Korean checked by a native speaker
- Dropbox sync tested on two real devices
- Microphone check with Korean on her devices
- Figma frames for states built straight in the app (rescue rounds, early stop, scene word panel, My lines results, day 9, stroke order)
