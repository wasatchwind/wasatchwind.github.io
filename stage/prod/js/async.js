"use strict";

const progressEl = document.getElementById("progress");
const dataSources = [
  { name: "windAloft", url: "https://e9b6ls8sb9.execute-api.us-east-1.amazonaws.com/forecast", displayName: "Wind Aloft" },
  { name: "windMapScreenshotMetadata", url: "https://storage.googleapis.com/storage/v1/b/wasatch-wind-static/o/wind-map-save.png", displayName: "Wind Map" },
  { name: "sounding", url: "https://storage.googleapis.com/wasatch-wind-static/raob.json", displayName: "Sounding" },
  { name: "generalForecast", url: "https://api.weather.gov/gridpoints/SLC/97,175/forecast", displayName: "Forecast" },
  { name: "timeSeries", url: "https://python-synoptic-api-483547589035.us-west3.run.app", displayName: "Stations" },
  { name: "sunsetTime", url: "https://api.sunrise-sunset.org/v2?lat=40.77069&lng=-111.96503", displayName: "Sunset" },
  { name: "areaForecast", url: "https://api.weather.gov/products/types/AFD/locations/SLC/latest", displayName: "AFD" },
  { name: "soaringForecast", url: "https://api.weather.gov/products/types/SRG/locations/SLC/latest", displayName: "SRG" },
];

function filterPastWindAloftHours(windAloft) {
  if (!windAloft?.short_forecast && !windAloft?.extended_forecast) return windAloft;
  const currentHourStartMs = new Date().setMinutes(0, 0, 0);
  const filterForecast = (forecast) => {
    if (!Array.isArray(forecast?.hourly_forecast)) return forecast;
    return {
      ...forecast,
      hourly_forecast: forecast.hourly_forecast.filter((item) => Date.parse(item.valid_time_utc) >= currentHourStartMs)
    };
  };

  return {
    ...windAloft,
    short_forecast: filterForecast(windAloft.short_forecast),
    extended_forecast: filterForecast(windAloft.extended_forecast),
  };
}

async function fetchWithCache(source) {
  let cached = null;
  try {
    const hasLocalStorage = localStorage.getItem(source.name);
    cached = hasLocalStorage ? JSON.parse(hasLocalStorage) : null;
    const headers = cached?.etag ? { "If-None-Match": cached.etag } : undefined;
    const res = await fetch(source.url, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(10000), // Abort if request takes longer than 10s
    });
    if (res.status === 304) {
      if (cached) return { data: cached.data, stale: false };
      throw new Error(`Received 304 for ${source.name} with no local cache`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${source.name}`);

    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    const etag = res.headers.get("etag");
    if (etag && data) localStorage.setItem(source.name, JSON.stringify({ data, etag, timestamp: Date.now() }));

    return { data, stale: false };
  } catch (error) {
    console.error(`API error: ${source.name}`, error);
    if (cached) return { data: cached.data, stale: true };
    throw error;
  }
}

function renderLoadingStatus(statusMap) {
  progressEl.innerHTML = Object.entries(statusMap)
    .map(([displayName, status]) => `
      <div class="d-flex justify-content-center my-2">
        <div class="col-5 text-end">${displayName}</div>
        <div class="mx-4">|</div>
        <div class="col-5 text-start">${status}</div>
      </div>`
    ).join("");
}

async function fetchData() {
  const statusMap = Object.fromEntries(dataSources.map((source) => [source.displayName, "Fetching..."]));
  renderLoadingStatus(statusMap);
  const results = await Promise.allSettled(
    dataSources.map(async (source) => {
      try {
        const { data, stale } = await fetchWithCache(source);
        statusMap[source.displayName] = stale ? "Cached" : "100%";
        renderLoadingStatus(statusMap);
        return data;
      } catch (error) {
        statusMap[source.displayName] = "error";
        renderLoadingStatus(statusMap);
        throw error;
      }
    })
  );

  const data = {};
  results.forEach((result, i) => {
    const { name } = dataSources[i];
    if (result.status === "fulfilled") {
      data[name] = name === "windAloft"
          ? filterPastWindAloftHours(result.value)
          : result.value;
    } else data[name] = { error: true };
  });
  return data;
}

const data = await fetchData();
main(data);
console.log(data);