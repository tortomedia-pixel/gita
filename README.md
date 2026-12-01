# శ్రీమద్భగవద్గీత — తెలుగు తాత్పర్యం (Android)

**Publisher:** Mahatru Media Solutions Pvt Ltd
**Package name:** `com.mahatrumedia.bhagavadgita` · **Version:** 1.0 (code 1)
**Min Android:** 7.0 (API 24) · **Target:** Android 16 (API 36, as Google Play requires for new apps)

An offline Bhagavad Gita reader in Telugu. All 701 shlokas, as numbered in the source dataset (18 chapters; chapter 13 includes Arjuna's opening question as verse 1):

- Sanskrit shloka in **Telugu script**, plus optional **Devanagari** and **IAST** (English transliteration)
- **Telugu తాత్పర్యం** for every verse, speaker labels (శ్రీభగవానువాచ, అర్జున ఉవాచ…), Telugu chapter summaries
- Verse of the day, continue reading, reading progress per chapter
- Search (Telugu, Sanskrit, English transliteration, or verse number like `2.47`)
- Bookmarks (ఇష్టమైనవి), share, copy, swipe between verses
- Font size, light/dark/auto theme. No internet permission, no ads, no data collection.

---

## 1. Build the APK in Android Studio (easiest)

1. Install **Android Studio** (latest) from developer.android.com/studio.
2. **File → Open** → select this `BhagavadGitaTelugu` folder. Wait for "Gradle sync" to finish (first time downloads ~1 GB of tools).
   If Android Studio offers to upgrade the Android Gradle Plugin, you can accept.
3. Connect a phone with USB debugging on (or start an emulator) → press **Run ▶**.
4. To get an installable file: **Build → Generate App Bundles or APKs → Build APK(s)**.
   The file appears in `app/build/outputs/apk/debug/app-debug.apk` — share it to any Android phone to install.

## 2. Or build automatically on GitHub (no Android Studio needed)

1. Create a GitHub repository and upload this folder.
2. Open the **Actions** tab → *Build Android app* runs on every push (or press *Run workflow*).
3. When it finishes, download **bhagavad-gita-telugu-debug-apk** from the run page.

## 3. Release build for the Play Store

Google Play needs an **App Bundle (.aab)** signed with your **upload key**. Create the key once and keep it safe (lose it = you need Google's key-reset process).

**In Android Studio:** *Build → Generate Signed App Bundle or APK → Android App Bundle → Create new…* and follow the dialog. The `.aab` goes into `app/release/`.

**From the command line:** create `keystore.properties` next to this README (it is git-ignored):

```
storeFile=upload-key.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=upload
keyPassword=YOUR_KEY_PASSWORD
```

then run `./gradlew bundleRelease` → `app/build/outputs/bundle/release/app-release.aab`.

**On GitHub:** add these repository secrets (Settings → Secrets and variables → Actions):
`GITA_KEYSTORE_BASE64` (output of `base64 -w0 upload-key.jks`), `GITA_KEYSTORE_PASSWORD`, `GITA_KEY_ALIAS`, `GITA_KEY_PASSWORD`. The workflow then also produces the signed `.aab`.

Before each new upload, increase `versionCode` (and `versionName`) in `app/build.gradle.kts`.

## 4. Editing the Telugu meanings

The meanings are plain text, one verse per line: `content/meanings/02.txt` → `47|కర్మ చేయడంలోనే నీకు అధికారం…`
Chapter names and summaries are in `content/chapters.txt`.

After editing, rebuild the app data:

```
pip install indic_transliteration
python3 tools/build_data.py
```

This regenerates `app/src/main/assets/www/data.js` (it also checks that every verse has a meaning).

## 5. Project layout

```
app/src/main/assets/www/    the reader (index.html, app.js, data.js, fonts)
app/src/main/java/…/MainActivity.java   WebView shell: offline asset loading, share/copy bridge,
                                        system bars, Android back gesture
app/src/main/res/           launcher icons (adaptive + themed), colours, splash
content/                    editable source text (verses.json, meanings, chapters)
store/                      Play Store icon, feature graphic, screenshots, listing text, privacy policy
.github/workflows/build.yml automatic APK / AAB builds
```

## 6. Content and licences

- **Sanskrit text:** ancient text, public domain. Taken from the open dataset github.com/gita/gita (released into the public domain under the Unlicense). The Telugu-script and IAST versions are generated from it with the `indic_transliteration` library.
- **Telugu తాత్పర్యం and chapter summaries:** written for this app. **These were AI-drafted — have a Telugu Sanskrit scholar review them before publishing.**
- **Fonts:** Tiro Telugu, Mandali, Tiro Devanagari Sanskrit — SIL Open Font License 1.1 (licence files in `assets/www/fonts/`).
