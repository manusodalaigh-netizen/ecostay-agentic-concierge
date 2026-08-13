# Verification Log

## Live package data
- Status: Pending public Google Sheet CSV URL.
- Evidence needed: screenshot of Google Sheet and browser Network tab showing CSV fetch from docs.google.com.

## Live weather API
- Status: Implemented in app.js using Open-Meteo.
- Evidence needed: screenshot of recommendation and browser Network tab showing request to api.open-meteo.com.

## Known test cases
1. Budget under €160 and hiking style should favour Wicklow Woodland Cabin.
2. Budget traveller query may reveal Galway Slow Travel Stay has zero availability.
3. City break query may reveal Dublin Urban Green Stay has an implausibly high price and should be caveated.
4. Any selected stay should trigger a live Open-Meteo weather request.

## Fix log
- Initial project folder created.
- Prototype files added.
- Agent definitions added.
- Local sample CSV added for import into Google Sheets.
- Next fix: replace local CSV fallback with public Google Sheet CSV URL before final submission.


## Live data source configured
- Published Google Sheet CSV URL added to `app.js`.
- URL: https://docs.google.com/spreadsheets/d/e/2PACX-1vSKiGbfEKlaMT17bfBYi2g6slqbFnuhbYA4YoQWyhBdscW83OQ5ky9pMZYyEKF77Ppi8RulrGi64SbT/pub?gid=1247693906&single=true&output=csv
- Expected browser evidence: Network tab should show a request to `docs.google.com/spreadsheets/...output=csv` when the page loads.
- The app uses `fetch(source, { cache: "no-store" })` so package data is queried at runtime rather than hardcoded.

## 2026-08-13 - Live sheet fetch debugging

- Imported EcoStay package data into a Google Sheet named `EcoStay Packages - Live Data Source`.
- Published the `Packages` tab as CSV and added the published CSV URL to `app.js`.
- Local browser test opened from `file://` showed `Failed to fetch`, likely due to browser CORS behaviour.
- Updated `app.js` to attempt a direct fetch first and then use a CORS proxy that requests the published Google Sheet CSV at runtime.
- Evidence to capture next: screenshot showing `Fetched 8 packages from the live Google Sheet at runtime`.
