"use strict";

// External destination
const WIND_ALOFT_URL = "https://aviationweather.gov/gfa/#winds";

// Forecast timing
const HOUR_MS = 60 * 60 * 1000;
const FORECAST_HOURS = 24;
const HOURS_PER_VIEW = 6;

// Wind aloft rows, ordered from highest to lowest altitude.
// Each row defines the corresponding data key for each location.
const WIND_ALOFT_ROWS = [
  // Shared KSLC / MNTN rows
  { key: "18000ft_msl", label: "18 k'" },
  { key: "16000ft_msl", label: "16 k'" },
  { key: "14000ft_msl", label: "14 k'" },
  { key: "12000ft_msl", label: "12 k'" },
  { key: "11000ft_msl", label: "11 k'" },
  { key: "10000ft_msl", label: "10 k'" },
  { key: "9000ft_msl", label: "9 k'" },
  { key: "8000ft_msl", label: "8 k'" },
  { key: "7000ft_msl", label: "7 k'" },

  // KSLC 6,000 / MNTN 80m
  {
    kslc: { key: "6000ft_msl", label: "6 k'", altitude: 6000 },
    mntn: { key: "surface_80m", label: "80m AGL", altitude: 6000 }
  },

  // KSLC 5,000 / MNTN 10m
  {
    kslc: { key: "5000ft_msl", label: "5 k'", altitude: 5000 },
    mntn: { key: "surface_10m", label: "Surface", altitude: 5000 }
  },

  // KSLC surface rows / MNTN blank
  {
    kslc: { key: "surface_80m", label: "4.5 k'", altitude: 4.489 },
    mntn: null
  },
  {
    kslc: { key: "surface_10m", label: "Surface", altitude: 4.226 },
    mntn: null
  }
];

// Four six-hour forecast periods
const WIND_ALOFT_TIMEFRAMES = [
  {
    key: "hours1to6",
    id: "wind-aloft-hours1to6",
    gridId: "openmeteo-grid-hours1to6",
    startIndex: 0
  },
  {
    key: "hours7to12",
    id: "wind-aloft-hours7to12",
    gridId: "openmeteo-grid-hours7to12",
    startIndex: 6
  },
  {
    key: "hours13to18",
    id: "wind-aloft-hours13to18",
    gridId: "openmeteo-grid-hours13to18",
    startIndex: 12
  },
  {
    key: "hours19to24",
    id: "wind-aloft-hours19to24",
    gridId: "openmeteo-grid-hours19to24",
    startIndex: 18
  }
];

// Keep track of the active Wind Aloft click handler.
let windAloftClickHandler = null;

////////////////////////////////////////
// Build the 24-hour forecast timeline //
////////////////////////////////////////
function build24HourForecast(data = {}) {

  // Round the current time down to the beginning of the UTC hour.
  const startTime =
    Math.floor(Date.now() / HOUR_MS) * HOUR_MS;

  const endTime = startTime + FORECAST_HOURS * HOUR_MS;

  // Store forecast records indexed by their UTC timestamp.
  const forecastByTime = new Map();

  // Add forecast records within the requested 24-hour window.
  function addForecastRecords(records, isShortForecast) {
    for (const hour of records) {

      // Ignore missing or invalid records.
      if (!hour || typeof hour !== "object") {
        continue;
      }

      const time = new Date(hour.valid_time_utc).getTime();

      // Ignore invalid timestamps and records outside the forecast window.
      if (
        !Number.isFinite(time) ||
        time < startTime ||
        time >= endTime
      ) {
        continue;
      }

      // Short-range records take priority over extended records.
      if (isShortForecast || !forecastByTime.has(time)) {
        forecastByTime.set(time, hour);
      }
    }
  }

  // Load short-range records first.
  // Later short-range records replace earlier duplicates.
  addForecastRecords(
    Array.isArray(data.short_forecast?.hourly_forecast)
      ? data.short_forecast.hourly_forecast
      : [],
    true
  );

  addForecastRecords(
    Array.isArray(data.extended_forecast?.hourly_forecast)
      ? data.extended_forecast.hourly_forecast
      : [],
    false
  );

  // Return exactly 24 hourly positions.
  // Missing forecast records are represented by null.
  return Array.from({ length: FORECAST_HOURS }, (_, index) => {
    const time = startTime + index * HOUR_MS;

    return {
      time,
      data: forecastByTime.get(time) ?? null
    };
  });
}

////////////////////////////////////////
// Populate an individual wind cell   //
////////////////////////////////////////
function populateWindCell(cell, speed, direction, altitude) {

  // Handle missing forecast data
  if (speed == null || speed === "" || !Number.isFinite(Number(speed))) {
    cell.textContent = "—";
    return;
  }

  speed = Number(speed);

  // Display wind speed
  const speedEl = document.createElement("div");
  speedEl.className =
    "fs-1 fw-semibold text-white wind-aloft-forecast-speed";

  speedEl.textContent = Math.round(speed);

  // Select the appropriate wind barb image
  const barb = speed < 0.5
    ? "calm"
    : Math.min(50, Math.floor(speed / 5) * 5);

  const img = document.createElement("img");
  img.src = `prod/images/barbs/barb${barb}.png`;
  img.className = "wind-aloft-forecast-barb";
  img.alt = Math.round(speed);

  const windDirection =
    direction === null ||
      direction === undefined ||
      direction === "" ||
      !Number.isFinite(Number(direction))
      ? 0
      : Number(direction);

  img.style.transform = `rotate(${windDirection}deg)`;

  // Add speed and barb, then color the cell
  // based on wind speed and altitude
  cell.append(speedEl, img);

  // Apply altitude-based color when altitude is available
  if (altitude !== null) {
    cell.style.backgroundColor = windSpeedColor(
      Math.round(speed),
      altitude
    );
  }
}

////////////////////////////////////////
// Format forecast time                 //
////////////////////////////////////////
function formatWindAloftTime(time) {
  return new Date(time).toLocaleTimeString([], {
    hour: "numeric",
    hour12: true
  }).toLowerCase();
}

////////////////////////////////////////
// Build an individual wind aloft row //
////////////////////////////////////////
function buildWindAloftRow(
  row,
  panelHours,
  selectedLocation
) {

  const rowEl = document.createElement("div");
  rowEl.className = "wind-aloft-row";

  const locationKey = selectedLocation.toLowerCase();

  const location = Object.hasOwn(row, locationKey)
    ? row[locationKey]
    : row;

  const dataKey = location?.key ?? null;
  const isBlankRow = !dataKey;

  if (isBlankRow) {
    rowEl.classList.add("wind-aloft-blank-row");
  }

  // Each row has one label column followed by six hourly columns.
  for (let col = 0; col < 7; col++) {

    const cell = document.createElement("div");
    cell.className = "display-5 wind-aloft-cell";

    // First column: fixed altitude label.
    if (col === 0) {
      cell.textContent = location?.label ?? "";
      cell.className = "align-self-center display-5 text-info";
    }

    // Remaining columns: wind speed, direction, and barb.
    else {

      // MNTN has no data for its bottom two rows.
      // Preserve the cell dimensions but leave it visually blank.
      if (!dataKey) {
        cell.textContent = "";
        cell.style.backgroundColor = "transparent";
      }
      else {

        const hour = panelHours[col - 1];

        const wind =
          hour?.data?.locations?.[selectedLocation]?.[dataKey];

        const speed = wind?.speed_mph;
        const direction = wind?.direction_deg;

        // Use fixed altitude for color coding.
        const configuredAltitude = location?.altitude;

        const altitudeFt = wind?.altitude_ft ?? configuredAltitude;

        const altitude = altitudeFt == null || !Number.isFinite(Number(altitudeFt))
          ? null
          : Math.round(Number(altitudeFt) / 1000);

        populateWindCell(
          cell,
          speed,
          direction,
          altitude
        );
      }
    }

    rowEl.appendChild(cell);
  }

  return rowEl;
}


////////////////////////////////////////
// Build a six-hour forecast container //
////////////////////////////////////////
function buildWindAloftChartContainer({ id, gridId }, index) {
  return `
    <div class="bg-dark border ${index === 0 ? "" : "collapse"} rounded-4" id="${id}">
      <a href="${WIND_ALOFT_URL}" target="_blank">
        <div id="${gridId}" class="wind-aloft-grid"></div>
      </a>
      <div class="display-3 fw-semibold mt-4 pt-4 text-warning clickable wind-aloft-toggle"></div>
    </div>`;
}

////////////////////////////////////////
// Populate a six-hour forecast grid  //
////////////////////////////////////////
function populateWindAloftGrid(
  timeframe,
  hourlyForecast,
  selectedLocation
) {

  const container = document.getElementById(timeframe.gridId);
  if (!container) return;

  // Clear existing grid contents.
  container.innerHTML = "";

  // Get the six hourly forecast records for this panel.
  const startIndex = timeframe.startIndex;

  const panelHours = hourlyForecast.slice(
    startIndex,
    startIndex + HOURS_PER_VIEW
  );

  // Build and append each altitude row.
  WIND_ALOFT_ROWS.forEach((row, rowIndex) => {

    container.appendChild(
      buildWindAloftRow(
        row,
        panelHours,
        selectedLocation
      )
    );

  });

  // Add the forecast time row.
  const timeRow = document.createElement("div");
  timeRow.className = "wind-aloft-row";

  for (let col = 0; col < 7; col++) {
    const cell = document.createElement("div");
    cell.className = "display-5 wind-aloft-cell";

    if (col === 0) {
      cell.textContent = "";
    } else {
      const hour = panelHours[col - 1];
      cell.textContent = hour
        ? formatWindAloftTime(hour.time)
        : "";
    }

    timeRow.appendChild(cell);
  }

  container.appendChild(timeRow);
}

////////////////////////////////////////
// Update location selection buttons  //
////////////////////////////////////////
function updateWindAloftLocationButtons(
  windAloftContainer,
  selectedLocation
) {
  windAloftContainer.querySelectorAll("[data-location]").forEach(btn => {
    const isActive = btn.dataset.location === selectedLocation;

    btn.classList.toggle("active", isActive);
    btn.classList.toggle("bg-success", isActive);
  });
}

////////////////////////////////////////
// Display a selected forecast period //
////////////////////////////////////////
function showWindAloftView(
  timeframe,
  views,
  windAloftContainer,
  selectedLocation
) {
  // Show only the selected forecast period.
  Object.entries(views).forEach(([key, element]) => {
    element.classList.toggle("collapse", key !== timeframe);
  });

  // Build navigation links in fixed positions.
  WIND_ALOFT_TIMEFRAMES.forEach((view, index) => {
    const toggle =
      views[view.key].querySelector(".wind-aloft-toggle");

    const hasPrevious = index > 0;
    const hasNext = index < WIND_ALOFT_TIMEFRAMES.length - 1;

    const previous = `
      <div
        class="${hasPrevious ? "clickable" : "text-secondary"}"
        ${hasPrevious ? `data-wind-view="${WIND_ALOFT_TIMEFRAMES[index - 1].key}"` : ""}>&#171; -6 hrs
      </div>`;

    const next = `
      <div
        class="${hasNext ? "clickable" : "text-secondary"}"
        ${hasNext ? `data-wind-view="${WIND_ALOFT_TIMEFRAMES[index + 1].key}"` : ""}>+6 hrs &#187;
      </div>`;

    toggle.innerHTML = `
      <div>
        <div class="d-flex justify-content-around">
          <div class="col-4">${previous}</div>
          <div class="col-4">${next}</div>
        </div>
        <div class="d-flex align-items-center justify-content-center">
          <div class="btn-group" role="group">
            <div class="d-flex justify-content-center my-5">
              <button type="button" class="wind-aloft-location-button rounded-4 col-7 border" data-location="KSLC">KSLC</button>
              <div class="text-white mx-5 align-self-center">or</div>
              <button type="button" class="wind-aloft-location-button rounded-4 col-7 border" data-location="MNTN">Mountains</button>
            </div>
          </div>
        </div>
      </div>`;
  });

  updateWindAloftLocationButtons(
    windAloftContainer,
    selectedLocation
  );
}

////////////////////////////////////////
// Main Wind Aloft Forecast component //
////////////////////////////////////////
function processWindAloft(data) {
  try {
    const windAloftContainer = document.getElementById("wind-aloft");

    if (!windAloftContainer) {
      throw new Error('Could not find element with id "wind-aloft".');
    }

    const hourlyForecast = build24HourForecast(data);

    // Currently selected forecast location
    let selectedLocation = "KSLC";

    // Insert the forecast heading, forecast containers, and location switch
    windAloftContainer.innerHTML = `
      <div class="mb-4">
        <div id="wind-aloft-heading" class="display-3 text-info">Wind Aloft Forecast 24 hrs</div>
        ${WIND_ALOFT_TIMEFRAMES.map(buildWindAloftChartContainer).join("")}
      </div>`;

    // Store references to all forecast containers
    const views = Object.fromEntries(
      WIND_ALOFT_TIMEFRAMES.map(({ key, id }) => [
        key,
        document.getElementById(id)
      ])
    );

    // Remove the previous click handler, if one exists.
    if (windAloftClickHandler) {
      windAloftContainer.removeEventListener(
        "click",
        windAloftClickHandler
      );
    }

    // Handle navigation and location selection using event delegation.
    windAloftClickHandler = function (e) {

      // Handle -6 / +6 hour navigation.
      const viewButton = e.target.closest("[data-wind-view]");

      if (viewButton) {
        showWindAloftView(
          viewButton.dataset.windView,
          views,
          windAloftContainer,
          selectedLocation
        );
        return;
      }

      // Handle KSLC / Mountains selection.
      const locationButton = e.target.closest("[data-location]");

      if (locationButton) {
        selectedLocation = locationButton.dataset.location;

        updateWindAloftLocationButtons(
          windAloftContainer,
          selectedLocation
        );

        // Refresh all forecast grids.
        WIND_ALOFT_TIMEFRAMES.forEach(timeframe => {
          populateWindAloftGrid(
            timeframe,
            hourlyForecast,
            selectedLocation
          );
        });
      }
    };

    windAloftContainer.addEventListener(
      "click",
      windAloftClickHandler
    );

    // Initialize the first view and populate all forecast grids
    showWindAloftView(
      "hours1to6",
      views,
      windAloftContainer,
      selectedLocation
    );
    WIND_ALOFT_TIMEFRAMES.forEach(timeframe => {
      populateWindAloftGrid(
        timeframe,
        hourlyForecast,
        selectedLocation
      );
    });

  } catch (error) {
    console.error("AWS Wind Aloft data error:", error);
    return;
  }
}
