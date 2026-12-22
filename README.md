# Daiveek Portfolio

## Run locally
1. Open this folder in VS Code.
2. Open `index.html` in a browser, or use the Live Server extension.
3. Internet access is needed for Google Fonts and the Lanyard Discord API.

## Add your photo
Put your image in `assets/` and name it `profile.jpg`. Then update the `src` of `#main-avatar` in `index.html` from `assets/profile-placeholder.svg` to `assets/profile.jpg`.

## Discord integration
The site uses the public Lanyard API with Discord User ID `1313091726356906014`.
Join the Lanyard Discord server to make your presence available: https://discord.gg/lanyard
The page uses Lanyard's WebSocket for live presence changes and also polls the REST API every 45 seconds as a fallback. The Discord avatar is used both in the Discord widget and the main hero portrait, and updates when Lanyard returns the updated avatar hash.
If the API is unavailable, the widget reports that instead of inventing a status.

## Update links
GitHub and Discord links are already configured. Instagram, LinkedIn and email have intentionally been left out until you provide them.

## Publish
Upload the contents of this folder to a GitHub repository, then enable GitHub Pages in Settings > Pages and choose the `main` branch and `/ (root)`.
