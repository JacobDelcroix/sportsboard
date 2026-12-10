# Changelog

All notable changes to SportsBoard are documented in this file. The project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.5.1] - 2026-12-10

### Fixed

- A still arrow stays exactly as drawn while the step plays, even when its player glides to where the next step places them.

## [1.5.0] - 2026-12-10

### Added

- Movements that are not animated: an arrow drawn only to show an option (`data.animate: false`) stays on the board while the step plays, gets no beat and does not change who has the ball. The editor offers « Not animated » at the top of an arrow's Beat menu, and the Sequence panel lists these arrows in their own group; drag one into a beat to animate it again, or a played arrow into the group to stop animating it.
- `isStill(element)` and `stillActionsOf(document)` in `@jacobdelcroix/sportsboard/animation`.

### Fixed

- `StepPlayer.play()` shows the first step as drawn again once the sequence has played, instead of staying on the last movements' end position. Stopping mid-way still stays where it stopped.

## [1.4.1] - 2026-12-10

### Fixed

- ⌘/Ctrl + S reaches the host page again when the editor hides its own Save button (`showSave: false` / `show-save="false"`), so the page's own save shortcut keeps working while the board has focus.

## [1.4.0] - 2026-12-10

### Added

- Double-click (or double-tap) a movement to add a curve point exactly where the pointer is; the « Add curve » button stays. The board emits `waypointadd` and `waypointremove`.
- The inspector names the selected element (« Attacker number 1 », « Pass ») with Duplicate and Delete buttons, and says what to do when nothing is selected.
- Unsaved changes: `isDirty()`, `setDirty()`, a `dirtychange` event and a dot on the Save button. Leaving the page with unsaved changes asks first when the Save button is shown, or with `warnOnUnsavedChanges` / the `warn-unsaved` attribute. ⌘/Ctrl + S saves instead of opening the browser's « Save page ».
- Keyboard: the arrow keys move the selection (Shift: further); R and Shift + R rotate it.
- The help shows touch gestures instead of keyboard shortcuts on touch screens.
- `SportsBoard.updateMany()`, `canUndo()`, `canRedo()` and `BOARD_ZOOM_LIMITS`.

### Changed

- Zoom goes up to 400 % (was 200 %), for precise placement on a full court on a phone.
- A tapped tool lands near the center but beside what is already there, instead of on top of it.
- Bigger touch targets: players and balls answer a finger in a wider radius, larger transformer and route handles, 40 px zoom buttons. The zoom bar fades while unused and hides its reset button at 100 %.
- Undo, redo, delete and clear look unavailable when they would do nothing. Clearing the board asks for confirmation.
- Attackers read « #1 runs » / « #2 passes to #3 » in the sequence panel.
- Error messages stay six seconds; on phones and tablets messages appear above the panel tabs instead of over the step title.
- The palette no longer repeats board colors it already holds; long tool names wrap on two lines instead of being cut.
- The notes drawer says notes are saved with the diagram, not « automatically ».
- Faster editing of long sequences: one serialization per change, beats written in one update, notes no longer redraw thumbnails and ghosts, thumbnails and ghosts recomputed only for the steps that changed.

### Fixed

- Touch: a tap on the empty court deselects; a pinch started with a finger on a player no longer drags it; a long press no longer opens the browser's image menu.
- A viewer at 100 % no longer blocks page scrolling under one finger; pinch and pan still work once zoomed.
- Shortcuts no longer act on the hidden board while the help or notes are open, and « ? » no longer opens the help over the notes. The notes drawer keeps keyboard focus inside it.
- Undoing a court change puts every step of a sequence back on the same court.
- Moving the editor element in the page, or changing its locale, court or save button, no longer wipes the undo history or the step shown.
- « Add curve » on a phone shows the board, where the new handle is. The Space key that stops a preview no longer also presses the focused button.
- Screen readers: messages are announced reliably, player tools, color swatches and court buttons have proper names and states, the board has one tab stop and a label.
- The « select an element first » error for movements is translated.

## [1.3.1] - 2026-12-09

### Fixed

- On phones and tablets, the sequence panel's « Preview » (and each beat's play button) no longer plays the step on a hidden board: the editor switches to the board panel first.

### Added

- On phones and tablets, a « Play this step » button beside the zoom controls when there are several steps, so a single step can be played without leaving the board (the main button keeps playing them all).

## [1.3.0] - 2026-12-09

### Changed

- More room for the board in the editor: a lower top bar, a denser palette (four objects per row, movements on two columns, tighter spacing) and, from 681 px wide (tablets included), the steps in a column beside the board instead of a strip under it.
- On phones the steps fold into one line under the board (‹ Step 2/3 ›) with a button that unfolds the thumbnails and step tools, and the step title is a discreet field always shown above the board.
- On tablets and computers a step's title is no longer an always-visible field: click the name of the open step (or double-click any thumbnail) to rename it in place. Enter confirms, Escape cancels.
- Step thumbnails show the whole surface at its own proportions instead of a cropped band, and are drawn sharper. On phones the « New step » card matches the thumbnails.
- The step bar no longer has its own play button: the sequence panel's « Preview » plays the step shown and the main button plays them all.

### Removed

- The `playStep` editor message, now unused.

## [1.2.0] - 2026-12-08

### Added

- Movement animation: the arrows of a diagram are its animation. Runs, dribbles, passes, shots and screens follow their drawn route, the ball follows its carrier (passes fly to the receiver, shots arc to the basket), and arrows shrink as they are played.
- Beats: every movement has a beat (`data.beat`). Movements in the same beat play together, the next beat starts when the previous one ends. Beats are proposed automatically when an arrow is drawn (and for older documents on load), then stay under the coach's control.
- Editor "Sequence" panel listing the step's movements by beat: drag and drop between beats, per-action ↑/↓ buttons (touch friendly), move or play a whole beat, and automatic reordering on demand. Arrow badges cycle the beat on click, and the movement properties gain a "Beat" field.
- Multi-step sequences (`schema: "sportsboard-sequence"`): the editor accepts and returns every step of an exercise or play, with a step strip under the board (live thumbnails, optional titles, reorder, delete, insert after the current step, add at the end), a ghost of where the previous step left each player, and undo history kept per step. A new step starts from the end positions of the previous one.
- Playback in the editor: the main button plays every step in a row ("Play all") and the step bar plays the step shown, from where the previous one ends. Any click or edit stops playback.
- `@jacobdelcroix/sportsboard/animation` entry point: `StepPlayer`, `buildTimeline`, `resolveBeats`, `inferBeats`, `compactBeats` and related helpers.
- Editor element API: `step` attribute, `getSequence()`, `loadSequence(sequence, step)`, `getActiveStep()`, `setActiveStep(index)`, `addStep(after?)`, `renderStepImage(index, options)`, a `stepchange` event, and `sequence`/`step` in the `change` event detail.
- Help dialog section explaining beats, steps and playback.

### Fixed

- Reading an editor's document no longer adds an empty `meta.notes` and an undo entry.
- Loading a document no longer reports a `change` when only missing beats were filled in.

## [1.1.1] - 2026-09-03

### Changed

- Editor and viewer fields now fit both the available container width and height while preserving the active surface ratio.
- Tool and movement buttons are more compact, with clearer spacing between player buttons.
- The tool palette now scrolls independently in short editor containers.
- The playground now includes live width and height controls with desktop, tablet, mobile, and short-container presets.
- Zoom controls are now smaller and anchored to the bottom-right corner of the field.
- Double-clicking or double-tapping an element or movement now opens its editable properties, including the compact-layout Inspector panel.

## [1.1.0] - 2026-09-03

### Changed

- Added proportionate usable space outside the boundary lines of every basketball and football surface.
- Football goals now render outside the playing area within the surrounding grass.
- Basketball coaches now explicitly accept movement endpoints and ball attachment, matching player behavior.
- Newly inserted basketball defenders face away from the basket by default on the half-court surface only.
- Clicking the Ball tool now attaches it immediately to a compatible selected player or coach; drag-and-drop remains free placement.
- Left and right arrow shortcuts now rotate the selected element in ten-degree steps.
- Reduced the additional basketball basket by roughly 18% for better visual balance with players and training equipment.

### Fixed

- Low-level position and rotation updates can no longer bypass disabled `move` or `rotate` permissions.

## [1.0.1] - 2026-08-26

### Fixed

- Published the initial npm package after the unavailable `1.0.0` release attempt.

## [1.0.0] - 2026-08-26

### Added

- Declarative `<sports-board-editor>` and `<sports-board-viewer>` custom elements.
- Basketball and football surfaces, players, equipment, movements, and localized English/French interfaces.
- JSON loading, form association, change/save events, image and thumbnail export.
- Responsive desktop, tablet, mobile, keyboard, touch, zoom, pan, clipboard, and history interactions.
- Extensible Konva registries, custom sports, translations, permissions, and focused npm entry points.

### Quality

- Complete document validation, attachment safety, deterministic semantic layers, and non-destructive connector detachment.
- Automated type checking, tests, package export verification, playground build, and GitHub Actions CI.

[Unreleased]: https://github.com/JacobDelcroix/sportsboard/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/JacobDelcroix/sportsboard/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/JacobDelcroix/sportsboard/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/JacobDelcroix/sportsboard/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JacobDelcroix/sportsboard/releases/tag/v1.0.0
