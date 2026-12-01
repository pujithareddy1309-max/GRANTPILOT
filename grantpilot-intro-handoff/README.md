# GrantPilot welcome animation

This folder contains the welcome video, its HTML/CSS/JavaScript, and the
standalone preview. The main GrantPilot page also loads the animation from this
folder.

## Files

- `index.html` — standalone animation preview.
- `intro.css` — presentation and responsive styles.
- `intro.js` — playback controls, reduced-motion handling, and workspace
  reveal event.
- `Man_climbing_stairs_and_entering_34776d7e.mp4` — local video asset used by
  the preview and integrated app.

To preview it, serve the repository with a local web server and open this
folder's `index.html`.

## Integration contract

The integration relies on the element IDs in `index.html` and `intro.js`.
When the workspace is revealed, the script dispatches the
`grantpilot:intro-complete` event on `window`. It fires once whether the user
skips, the video completes, or reduced motion bypasses playback.

The video is muted for autoplay compatibility. Sound playback requires an
explicit user action. Keep the MP4 at its referenced path or update the video
source in both the standalone preview and integrated workspace.

This animation is only a presentation layer. It does not authenticate users,
load data, or validate that the backend is ready.
