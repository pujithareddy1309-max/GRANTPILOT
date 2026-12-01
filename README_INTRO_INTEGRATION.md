# Welcome animation integration

The main app loads the welcome animation from `grantpilot-intro-handoff/` and
shows it before the workspace in `grantpilot_integrated_workspace.html`.
`index.html` redirects to that integrated page.

## Behaviour

- The local MP4 starts muted, as required by common browser autoplay rules.
- Visitors can skip the animation or replay it with sound.
- The workspace is revealed when the animation finishes or is skipped.
- The animation is skipped when the browser has a reduced-motion preference.
- `intro.js` dispatches `grantpilot:intro-complete` once the workspace is
  revealed. Other code can listen for this event before starting work that
  depends on the workspace being visible.
- After the intro, Supabase Auth displays sign-in/account creation when there
  is no session, or reveals the signed-in workspace when a session exists.

## Standalone preview

Serve the repository from a local web server and open
`grantpilot-intro-handoff/index.html` to preview the animation independently.
The standalone page is a small HTML/CSS/JavaScript demo; it does not implement
authentication or the GrantPilot workspace.

## Limitations

The intro depends on the MP4 remaining at the path referenced by the HTML.
Autoplay with sound is not guaranteed by browsers, so sound is enabled only
after an explicit user action. The animation is decorative and does not
indicate that authentication, data loading, or any backend operation has
completed.
