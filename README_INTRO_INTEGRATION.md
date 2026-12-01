# GrantPilot intro integration

The welcome video is integrated into `grantpilot_integrated_workspace.html` and runs as an overlay before the existing app interface.

- `index.html` continues to redirect to the integrated workspace.
- The video autoplays muted (browser autoplay policy), with a Replay intro with sound control and Skip intro.
- When the video ends, the intro fades away and the existing app/authentication flow is revealed.
- The existing Supabase authentication code and session persistence are unchanged.
- If the visitor is signed out, the existing login/create-account screen appears after the intro.
- If the visitor already has a valid Supabase session, the existing app opens after the intro instead of asking them to log in again.
- The animation is skipped when the browser requests reduced motion, or if the visitor presses Skip intro.
