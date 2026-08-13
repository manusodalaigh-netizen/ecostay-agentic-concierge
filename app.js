// EcoStay Ireland AI Travel Concierge
// IMPORTANT FOR FINAL SUBMISSION:
// Replace the empty string below with the public CSV URL for the live Google Sheet.
// Example format after publishing a sheet as CSV:
// https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/export?format=csv&gid=0
const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSKiGbfEKlaMT17bfBYi2g6slqbFnuhbYA4YoQWyhBdscW83OQ5ky9pMZYyEKF77Ppi8RulrGi64SbT/pub?gid=1247693906&single=true&output=csv";
const LOCAL_SAMPLE_CSV = "data/ecostay_packages.csv";
const CORS_PROXY_PREFIX = "https://api.allorigins.win/raw?url=";

let packages = [];

const dataStatus = document.getElementById("data-status");
const weatherStatus = document.getElementById("weather-status");
const result = document.getElementById("result");
const form = document.getElementById("recommendation-form");

function toNumber(value) {
  // Published Google Sheets CSV may include formatted values such as "€210".
  // Strip currency symbols and other display characters before numeric comparison.
  const cleaned = String(value || "").replace(/[^0-9.-]/g, "");
  return cleaned ? Number(cleaned) : 0;
}

function parseCsv(text) {
  const rows = [];
  let current = "";
  let row = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(current);
      current = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (current || row.length) {
        row.push(current);
        rows.push(row);
        row = [];
        current = "";
      }
      if (char === "\r" && next === "\n") i += 1;
    } else {
      current += char;
    }
  }
  if (current || row.length) {
    row.push(current);
    rows.push(row);
  }

  const headers = rows.shift().map((header) => header.trim());
  return rows.filter((r) => r.length > 1).map((r) => {
    const item = {};
    headers.forEach((header, index) => {
      item[header] = (r[index] || "").trim();
    });
    item.latitude = toNumber(item.latitude);
    item.longitude = toNumber(item.longitude);
    item.price_per_night_eur = toNumber(item.price_per_night_eur);
    item.available_slots = toNumber(item.available_slots);
    item.eco_score = toNumber(item.eco_score);
    return item;
  });
}

async function fetchCsvWithFallback(source) {
  try {
    const direct = await fetch(source, { cache: "no-store" });
    if (!direct.ok) throw new Error(`Direct fetch returned ${direct.status}`);
    return { text: await direct.text(), route: "direct" };
  } catch (directError) {
    if (!SHEET_CSV_URL) throw directError;

    // Google Sheets published CSVs can be blocked by browser CORS when opened from file://
    // or some static-host origins. This proxy still fetches the live published sheet URL at runtime.
    const proxiedUrl = `${CORS_PROXY_PREFIX}${encodeURIComponent(source)}`;
    const proxied = await fetch(proxiedUrl, { cache: "no-store" });
    if (!proxied.ok) throw new Error(`Live sheet fetch failed directly and through proxy: ${proxied.status}`);
    return { text: await proxied.text(), route: "CORS proxy to live Google Sheet" };
  }
}

async function loadPackages() {
  const source = SHEET_CSV_URL || LOCAL_SAMPLE_CSV;
  const { text, route } = await fetchCsvWithFallback(source);
  packages = parseCsv(text);

  if (!packages.length) {
    throw new Error("The data source loaded, but no package rows were found.");
  }

  if (SHEET_CSV_URL) {
    dataStatus.textContent = `Fetched ${packages.length} packages from the live Google Sheet at runtime via ${route}.`;
  } else {
    dataStatus.textContent = `Fetched ${packages.length} packages from the local sample CSV. Replace SHEET_CSV_URL before final submission to prove live external data.`;
  }
}

function scorePackage(pkg, preferences) {
  let score = 0;
  const county = preferences.county.toLowerCase();
  const style = preferences.style.toLowerCase();
  const bestFor = pkg.best_for.toLowerCase();
  const text = `${pkg.county} ${pkg.location} ${pkg.name} ${pkg.description}`.toLowerCase();

  if (!county || county === "any" || text.includes(county)) score += 25;
  if (pkg.price_per_night_eur <= preferences.budget) score += 25;
  if (preferences.needsAvailability && pkg.available_slots > 0) score += 20;
  if (!preferences.needsAvailability) score += 5;
  if (style === "any" || bestFor.includes(style) || text.includes(style)) score += 15;

  if (preferences.ecoPriority === "high") score += pkg.eco_score * 2;
  if (preferences.ecoPriority === "medium") score += pkg.eco_score * 1.4;
  if (preferences.ecoPriority === "low") score += pkg.eco_score;

  if (preferences.needsAvailability && pkg.available_slots === 0) score -= 50;
  if (pkg.price_per_night_eur > preferences.budget) score -= 20;
  if (pkg.price_per_night_eur > 350) score -= 10;
  return Math.min(100, score);
}

function recommend(preferences) {
  return packages
    .map((pkg) => ({ ...pkg, match_score: scorePackage(pkg, preferences) }))
    .sort((a, b) => b.match_score - a.match_score)[0];
}

async function fetchWeather(pkg) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", pkg.latitude);
  url.searchParams.set("longitude", pkg.longitude);
  url.searchParams.set("current", "temperature_2m,precipitation,wind_speed_10m");
  url.searchParams.set("timezone", "Europe/Dublin");

  const response = await fetch(url.toString(), { cache: "no-store" });
  if (!response.ok) throw new Error(`Weather fetch failed: ${response.status}`);
  return response.json();
}

function caveats(pkg) {
  const notes = [];
  if (pkg.available_slots === 0) {
    notes.push(`<p class="warning"><strong>Availability warning:</strong> the live data says this stay has zero available slots. The bot should not hide that from the customer.</p>`);
  }
  if (pkg.price_per_night_eur > 350) {
    notes.push(`<p class="danger"><strong>Price caveat:</strong> the live data lists a very high price (€${pkg.price_per_night_eur}). This should be shown with a caveat and checked by a human before booking.</p>`);
  }
  return notes.join("");
}

function renderRecommendation(pkg, weather) {
  const current = weather?.current;
  const weatherHtml = current
    ? `<p><strong>Live weather note:</strong> ${current.temperature_2m}°C, ${current.precipitation} mm precipitation, wind ${current.wind_speed_10m} km/h near ${pkg.location}. This is fetched from Open-Meteo at runtime.</p>`
    : `<p><strong>Live weather note:</strong> Weather could not be fetched for this location.</p>`;

  result.innerHTML = `
    <h2>Recommended stay: ${pkg.name}</h2>
    <div class="meta">
      <div><strong>Price</strong><br>€${pkg.price_per_night_eur} per night</div>
      <div><strong>Availability</strong><br>${pkg.available_slots} slot(s)</div>
      <div><strong>Eco score</strong><br>${pkg.eco_score}/10</div>
    </div>
    <p><span class="score">Match score: ${Math.round(pkg.match_score)}</span></p>
    <p><strong>Why this match:</strong> This stay is in ${pkg.location}, ${pkg.county}. It is best for ${pkg.best_for}, has an eco score of ${pkg.eco_score}, and the live package data lists ${pkg.available_slots} available slot(s).</p>
    <p><strong>Sustainability note:</strong> ${pkg.carbon_note}</p>
    <p><strong>Description:</strong> ${pkg.description}</p>
    ${weatherHtml}
    ${caveats(pkg)}
    <p class="disclosure"><strong>AI disclosure:</strong> This recommendation was generated by an AI-supported prototype using live package and weather data. A customer can ignore it, change preferences, or ask for human support.</p>
  `;
  result.classList.remove("hidden");
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!packages.length) await loadPackages();

  const preferences = {
    county: document.getElementById("county").value.trim(),
    budget: Number(document.getElementById("budget").value || 0),
    style: document.getElementById("style").value,
    ecoPriority: document.getElementById("eco-priority").value,
    needsAvailability: document.getElementById("needs-availability").checked,
  };

  const pkg = recommend(preferences);
  weatherStatus.textContent = `Fetching live weather for ${pkg.location}...`;

  try {
    const weather = await fetchWeather(pkg);
    weatherStatus.textContent = `Live weather fetched for ${pkg.location}.`;
    renderRecommendation(pkg, weather);
  } catch (error) {
    weatherStatus.textContent = `Weather fetch failed: ${error.message}`;
    renderRecommendation(pkg, null);
  }
});

loadPackages().catch((error) => {
  dataStatus.textContent = error.message;
});
