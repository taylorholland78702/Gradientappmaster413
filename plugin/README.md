# WĀV plugin and desktop app

A native window around the web app in this repository. One source gives a **VST3** (Mac, Windows, Linux), an **AU** (Mac) and a
**desktop app**.

- The plugin goes on a track as an effect. The sound passes through unchanged; a copy moves the picture.
- Tempo and bar position come from the music program while the song plays.
- Eight macros can be automated, or put on a controller, from the music program. In the plugin, a slider's reaction button has a
  Macro tab that says which one moves it. One macro can move many sliders.
- Meters in the Audio panel show the track's level, loudness (LUFS) and stereo. They measure while the window is open.
- The look on screen is saved with the song and comes back when it is opened.
- Presets, shows and settings are shared by every music program on the computer and the desktop app. Two windows open at once do not
  see each other's new presets until one is reopened, and the last one to save a list wins.
- Saved pictures and videos open a normal save dialog. A video has the track's sound while Audio follows the track; a seamless loop has none.
- The desktop app listens to an input you choose. It never plays that input back.

## Get a build

On GitHub: **Actions → Plugin → Run workflow**. When it finishes, the Mac and Windows files are at the bottom of the run's page.
These builds are not signed, so they are for testing only.

| | Put the plugin here |
|---|---|
| Mac VST3 | `~/Library/Audio/Plug-Ins/VST3` |
| Mac AU | `~/Library/Audio/Plug-Ins/Components` |
| Windows VST3 | `C:\Program Files\Common Files\VST3` |

A Mac blocks unsigned downloads. For each file: `xattr -dr com.apple.quarantine "<the file>"`, then have the music program rescan.

## Build it yourself

Needs CMake 3.22 or later, Node, and Xcode (Mac) or Visual Studio 2022 (Windows).

```sh
npm ci && npm run build            # the web app, which is packed into the plugin
cmake -S plugin -B build-plugin -DCMAKE_BUILD_TYPE=Release
cmake --build build-plugin --config Release
```

The results are in `build-plugin/Wav_artefacts/Release`. Windows also needs the WebView2 package: see `.github/workflows/plugin.yml`.
Linux needs `libasound2-dev libwebkit2gtk-4.1-dev libgtk-3-dev libfontconfig1-dev` and the X11 development packages.

## Check it

`-DWAV_BUILD_CHECK=ON` also builds `WavCheck`, which loads the VST3 like a music program would, plays it a 128 BPM beat and checks
the sound, the window and the saved look: `WavCheck "<path to the .vst3>" 30`. [pluginval](https://github.com/Tracktion/pluginval)
covers the rest.

## How it fits together

| File | |
|---|---|
| `Source/PluginProcessor.*` | the audio side: passes sound through, reads the song position, keeps the look |
| `Source/SoundFeed.h` | carries the sound to the window without making the audio thread wait |
| `Source/PluginEditor.*` | the window: serves the web app, sends sound and tempo, saves files |
| `Source/Store.h` | the shared file of presets and settings |
| `../src/app/utils/pluginStore.ts` | the web app's end of that file |
| `../src/app/utils/pluginHost.ts` | the web app's end of everything else |
| `../src/app/utils/hostTape.ts` | keeps the sound for a video |
| `../src/app/utils/hostAnalyser.ts` | turns the sound into what the app's audio code expects |

## Not there yet

- Finishing a video as MP4 and signing in to sync presets need a connection.
- Macros move only in the plugin. On the web a slider that follows one stays where it was set.
- The live output window is only on the web.

## Before it is sold

- **JUCE licence.** JUCE is free under the AGPL, which would require publishing the plugin's source under the same terms, or under a
  JUCE licence. Read the current terms at juce.com.
- **The AAC encoder** (`@mediabunny/aac-encoder`, for web views without one) is MPL-2.0 and contains FFmpeg code under the LGPL. Ship
  their notices, and check whether AAC needs a patent licence.
- **Signing.** An Apple Developer account (signing and notarizing) and a Windows code-signing certificate.
- **The four-letter codes** in `CMakeLists.txt` (`Wavv`, `Wvis`) and the macro ids identify the plugin and its curves in saved songs. They must never change after release.
