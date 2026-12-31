# Wardi

Prayer times with azan and iqama, tasbih, morning and evening azkar, qibla, and the 604-page Madinah Mushaf with seven qaris and Somali tafsir. Plain HTML, CSS and JavaScript with no build step.

## Run it
`python3 -m http.server 8000` in this folder, then open http://localhost:8000.

## Put it on a phone
Upload this folder to any HTTPS static host (GitHub Pages, Netlify, Cloudflare Pages). Open the address on the phone, then:
- iPhone: Safari, Share, Add to Home Screen
- Android: Chrome menu, Install app

HTTPS is required for location, the compass and offline use.

## Limits
- A web app cannot ring once it is closed. Use "Add to my calendar" for alerts then, and add again every 30 days.
- Recitation streams from mp3quran.net unless you load your own MP3 files.

## Sources
- Mushaf: QCF4 fonts, King Fahd Glorious Quran Printing Complex (1441H), via the `quran-qcf4` package. The fonts are not open source: do not sell or modify them.
- Azkar: Hisn al-Muslim, via `@kazishariar/morning-evening-adhkar-data` (CC BY 4.0), with vowelling corrections; Quran verses use the KFGQPC Hafs text via `@quran.ws/text` (CC BY 4.0).
- Prayer times and qibla: `adhan` (MIT). Magnetic declination: `magvar`, WMM2025 (MIT). Cities: `city-timezones` (MIT).
- Default azan (`adhan-wardi`): from a video supplied by the app's owner; the reciter and the licence are not known.
- Other azan recordings: github.com/achaudhry/adhan. That repository states no licence, so replace them before distributing the app publicly.
- Interface fonts: Readex Pro and Amiri (SIL OFL).
