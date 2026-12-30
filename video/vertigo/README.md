# NOURology: dizziness and vertigo film

Vertical 1080×1920, 30 fps, about 15 min. Every frame is computed from `timing.json`, so the film can be re-timed to the presenter's voice.

| File | Role |
|---|---|
| `script.py` | Narration, visuals, delivery notes. Running it writes `timing.json` |
| `core.js`, `anatomy.js`, `sets.js`, `film.js` | Shader and helpers, head and labyrinth, macula/canal/body/artery sets, shots and presenter path |
| `render.js`, `run_render.sh`, `build.sh` | Render 56 resumable parts (labelled and text-free), join them |
| `export.js`, `docs.py`, `pdf.js` | Thumbnails and presenter path, script PDF, teleprompter, SRT |
| `logo.png` | Channel logo: corner of every labelled frame, then the closing card (`film.js`) |
| `ambient.py` | Original synthesised ambient bed |
| `sync.py`, `test_sync.py` | Align the script to a recording and write a new `timing.json` |
| `voice.py`, `score.py`, `mix.sh` | Voice clean-up and stumble cut, synthesised music and effects placed from `timing.json`, ducked mix at -14 LUFS |
| `studio.py` | Presenter clip: reframing, light, colour, light skin retouch; real background, no reshaping |
| `retime.py`, `compose.py` | Timing from the edited voice; presenter into the moving circle, in parallel segments |
| `presenter.py` | One-pass alternative for a quick preview: put the recording in the moving circle (crop and uniform scale only) |
| `reels.sh` | Cut the four plain-language clips (scenes lay1-lay4) out of a finished film |
| `ovl.js` | Check that no word box or presenter circle lies on rendered anatomy |
| `qc.js` | Layout collisions and Epley debris path over the whole timeline |

## Build
```
npm i three @fontsource/el-messiri @fontsource/ibm-plex-sans-arabic   # needs Playwright + Chromium, ffmpeg
pip install numpy scipy opencv-python faster-whisper
export NODE_PATH=$(npm root -g)
python script.py && node export.js thumbs && python docs.py && node pdf.js
python ambient.py out/ambient.wav 859.4667
./run_render.sh out/parts && ./build.sh out/parts out/final
```
## With a recording
```
python sync.py me.mp4          # new timing.json
node qc.js; node export.js; ./run_render.sh out/parts; ./build.sh out/parts out/final
python presenter.py --film out/final/NOURology_vertigo_labelled.mp4 --rec me.mp4 --bed out/ambient.wav --out final.mp4
```
Full pass used for the final film: `voice.py` → `retime.py` → `node export.js` → render → `studio.py` → `compose.py` → `score.py` → `mix.sh` → `reels.sh`. The recording itself is private and is not in this repository.

## Credits
3D anatomy: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (meshes merged, simplified and smoothed). Labyrinth, macula, canal, eyes, red cells and thrombus are original models.
Fonts: El Messiri, IBM Plex Sans Arabic (SIL OFL 1.1).

Schematic elements: nuclei and tract positions, infarct borders, enlarged cupula motion, compressed Epley timing.
