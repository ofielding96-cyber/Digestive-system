# Known limitations

## Testing
- The app has been checked automatically in **headless Chromium with software WebGL (SwiftShader)** only (see TESTING.md).
- It has **not** been tested on real school hardware, Chromebooks, iPads, interactive whiteboards or with screen readers. Please run the manual checklist in TESTING.md before relying on it with a class.
- Frame rate in headless software rendering is not representative. Performance on low-end devices is unknown.
  - The *Low* graphics setting (or `?quality=low`) reduces villi, geometry and resolution.
  - A prompt suggests switching if the average frame rate falls below 24 fps.

## Platform
- It requires WebGL. A clear error page appears if WebGL is unavailable.
- Touch devices can use the guided trip and drag-to-look. Free exploration expects a keyboard.
- Narration uses the browser’s built-in speech synthesis. Voices vary by device, and some browsers have none.
- Fullscreen and pointer lock may be blocked inside some embedded frames (for example a VLE iframe). The app still works without them.

## Saving
- Progress is stored in **localStorage on one browser and one device**. It does not follow a pupil between computers.
  - Private or incognito windows, and some managed school browsers, clear or block it. The app warns when storage is blocked.
  - Pupils should export or print their journal report to hand work in.
- There is no teacher dashboard and no class collection of results; this is by design (no backend or accounts).

## Assessment
- Extended and short written answers are **self-assessed**. The report labels these marks separately from automatically marked ones. They should be moderated by a teacher.
- Objective questions award marks for a correct first attempt only. Pupils can retry for learning, but the mark does not change.
- Exam-style questions are original and written in the AQA style. They are not past-paper questions.

## Science and representation
- This is a schematic model. Scale, molecule shapes, tracker percentages and investigation data are illustrative (see SCIENCE_NOTES.md).
- The 3D anatomy is simplified and not suitable for detailed anatomical teaching beyond GCSE.

## Languages
- Interface strings are translation-ready (`src/i18n/strings.js`), but only English (UK) is provided. Teaching content in `src/content/` would need translating file by file.
