SONORA — Personal Music Player (PWA)

WHAT IT DOES
- Mobile-first premium music player interface.
- Import and play audio files stored in your browser's local IndexedDB.
- Create playlists, like tracks, search your library, shuffle/repeat, seek and adjust volume.
- PWA shell caching and Add to Home Screen support.

IMPORTANT LIMITATIONS
- This app does not download or extract audio from YouTube or Spotify.
- Spotify playlist import can only be added for permitted playlist metadata; it cannot unlock or download Spotify audio.
- Use audio files you own or are licensed to use.
- On iOS, background audio behavior depends on Safari/iOS. Start playback in the installed app; iOS may limit playback in some situations.
- Local music is stored in the browser on that device. Clearing website data can delete it. Keep backups of original audio files.
- This is a front-end starter app, not a hosted public website yet.

RUN LOCALLY
1. Unzip the folder.
2. Serve it over HTTPS or localhost (service workers require a secure context).
   Example with Python installed: python -m http.server 8000
3. Open http://localhost:8000 in your browser.

PUBLISH
Upload all files to a static host that supports HTTPS (for example GitHub Pages, Netlify, or Cloudflare Pages).
Then open the HTTPS URL on iPhone Safari → Share → Add to Home Screen.
