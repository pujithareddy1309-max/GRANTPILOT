# GrantPilot intro animation handoff

This bundle contains the welcome video and a small, dependency-free HTML/CSS/JavaScript demo. Open `index.html` to preview it, or serve this folder from your development server.

## Integrating with the backend-connected app

1. Copy the MP4 into the app's static/public assets and update the `<source>` path in `index.html` to its served URL.
2. Move the intro section markup and styles into the frontend. Keep the element IDs used by `intro.js`, or update the selectors to match your app.
3. Keep the backend-connected workspace inside the `#workspace` element, or change that selector in `intro.js`.
4. Listen for `grantpilot:intro-complete` on `window` to start backend-dependent loading or other app behavior. This event fires once when the workspace is revealed, including when the animation is skipped or reduced motion is enabled.

The video autoplays muted to comply with browser autoplay rules. The user can choose **Play intro with sound** to replay it with audio, or skip it. The workspace reveals near the end of the video; reduced-motion preferences skip the animation.
