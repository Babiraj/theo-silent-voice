# THEO Silent Voice

An original, experimental, camera-based assistive communication research prototype.

## Phase 1 scope
- Browser camera preview (HTTPS or localhost required).
- MediaPipe Face Landmarker for facial landmarks.
- Basic mouth-opening measurement and lip-point visualization.
- Hindi/English text-to-speech test using voices installed on the device.

**Important:** This is not yet a silent-speech recognizer. Facial landmarks are geometric measurements, not words. A trained temporal model and evaluation across multiple speakers are future milestones. Do not use this prototype as a replacement for a validated AAC device or clinical communication support.

## Run locally
Requires Node.js 22.12+.

```bash
npm install
npm run dev
```

Open the Vite URL. Camera access requires HTTPS or localhost and explicit browser permission.

## Build
```bash
npm run build
npm run preview
```

## Deployment
The GitHub Actions workflow builds and deploys the Vite site to GitHub Pages. In Settings → Pages, select **GitHub Actions** as the deployment source. The expected site URL is:
https://babiraj.github.io/theo-silent-voice/

## Privacy and consent
- Camera frames are processed in the browser; this app does not upload or save video.
- MediaPipe Tasks performs input processing on-device, but its SDK may send usage/performance metrics to Google. Review the current MediaPipe privacy notice and disclose this to users.
- Do not collect or export facial movement samples without informed consent. Treat exported movement data as sensitive.
- No medical claims; research prototype only.

## License
MIT for this original project code. Third-party dependencies retain their own licenses.
