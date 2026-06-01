# ASU Canvas Video Progress Tracker

A Chrome extension for saving and restoring video playback progress on ASU Canvas.

This extension detects videos embedded in ASU Canvas course pages, records the current playback position, and lets you restore a video to the last saved timestamp.

## Quick Install

- [Install from Chrome Web Store](https://chromewebstore.google.com/detail/asu-canvas-video-progress/cnonognoalnaeanngmdddpfomplhlcep)
- [Install from Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/asucanvas-video-progress/oblmmignfnefajjiidikdmcbfaijblnd)

## Features

- Detects regular video elements and embedded video iframes on Canvas pages
- Highlights detected videos with a visual border
- Adds save and restore buttons near detected videos
- Saves playback progress locally with Chrome extension storage
- Restores videos to saved timestamps
- Shows saved progress history in the extension popup
- Supports ASU Canvas pages and video iframes hosted on `*.file.myqcloud.com`

## Developer Installation

1. Download or clone this repository.
2. Open Chrome and go to `chrome://extensions/`.
3. Enable `Developer mode`.
4. Click `Load unpacked`.
5. Select this project folder.
6. Open an ASU Canvas course page that contains videos.

## Files

- `manifest.json`: Chrome extension configuration
- `content.js`: Main content script injected into ASU Canvas pages
- `iframe-content.js`: Script injected into supported video iframe pages
- `popup.html` and `popup.js`: Extension popup UI and progress list
- `styles.css`: Styles for floating controls, buttons, borders, and notifications
- `sample.html`: Example Canvas page structure used during development

## Privacy

Video progress is stored locally in Chrome using `chrome.storage.local`. This extension does not send saved progress to an external server.

## License

This project is licensed under the MIT License.
