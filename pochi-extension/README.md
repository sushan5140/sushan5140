# Pochi on Susan’s GitHub profile

Pochi normally stays inside her study. She walks on her own, sits down and naps with her leaf pillow. Move the pointer inside the scene or tap to say hello. With the keyboard, focus the study and press Enter or Space.

GitHub displays a looping picture by default. This optional Chrome or Edge extension adds live interaction in that same space for the person who installs it. Without the extension, follow the picture’s link to visit the interactive room.

## Install

1. [Download the extension ZIP](https://github.com/sushan5140/sushan5140/raw/main/assets/pochi-in-the-box.zip) and extract it somewhere you plan to keep.
2. Open `chrome://extensions` or `edge://extensions`, turn on **Developer mode** and choose **Load unpacked**.
3. Select the extracted folder containing `manifest.json`, then refresh [Susan’s profile](https://github.com/sushan5140#about).

To update an existing unpacked copy, replace the files in its folder, then select **Reload** on the extensions page and refresh the profile.

## Settings

Open **Pochi on Susan’s profile** in the browser’s Extensions menu.

- **Enable on Susan’s profile** restores the interactive version when checked. Turning it off restores GitHub’s original animation and link.
- **Let her explore the whole page** switches to the earlier roaming companion. Pochi leaves an empty study behind and walks along the profile’s headings, cards, contribution calendar or viewport floor. The roaming sprite lets clicks pass through to GitHub.
- **Gentle break reminders** are optional in roaming mode. After 20 visible minutes on the profile, Pochi can offer a water or stretch reminder. Returning to the study ends that roaming session.

The companion respects reduced motion. A first visit through GitHub’s in-page navigation may need one refresh because Chrome injects the extension only on matching profile URLs.

## What runs locally

The extension bundles its own scripts and artwork. It stores the three preferences locally and has no background worker, analytics, remote scripts or access tokens. In room mode, input stays on the canvas. In roaming mode the extension reads on-screen geometry to place the sprite. The script runs only on the lowercase HTTPS profile path, including its optional trailing slash and query tabs. The manifest exposes the bundled PNG and WebP images to GitHub for rendering.

[The study renderer](../pochi-study/) uses Pochi’s original drawings. The prior roaming mode retains the [desktop gait](https://github.com/sushan5140/Pochi/blob/fa0bbf8c8676580e3afbbd0c30688a5180827bbf/renderer/renderer.js), adapting its stride to the smaller sprite. The extension restores the unmodified profile picture and link before GitHub caches the page, when the extension’s popup switch is off, and if the interactive artwork fails to load.
