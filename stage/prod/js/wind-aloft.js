"use strict";

////////////////////////////////////////
// Wind Aloft configuration and data //
////////////////////////////////////////
// External destination
const WIND_ALOFT_URL = "https://aviationweather.gov/gfa/#winds";

// Forecast timing
const HOUR_MS = 60 * 60 * 1000;
const FORECAST_HOURS = 24;
const HOURS_PER_VIEW = 6;

// Pressure levels, ordered from highest to lowest altitude
const PRESSURE_LEVELS = [
  500, 550, 650, 675, 700, 725,
  750, 775, 800, 825, 850
];

// Wind data rows
const WIND_ALOFT_ROWS = [
  ...PRESSURE_LEVELS.map(hPa => ({
    key: `${hPa}mb`,
    label: `${hPa} hPa`
  })),
  { key: "surface_80m", label: "80m" },
  { key: "surface_10m", label: "Surface" }
];

// Ground elevations (feet)
const SURFACE_ELEVATIONS_FT = {
  KSLC: 4226,
  CHRC: null
};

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
  if (
    speed === null ||
    speed === undefined ||
    (typeof speed === "string" && speed.trim() === "") ||
    !Number.isFinite(Number(speed))
  ) {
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
// Calculate mean pressure altitudes  //
////////////////////////////////////////
function getMeanPressureAltitudes(panelHours, selectedLocation) {

  return PRESSURE_LEVELS.map(hPa => {
    const altitudes = panelHours
      .map(hour =>
        hour.data?.locations?.[selectedLocation]?.[`${hPa}mb`]?.altitude_ft
      )
      .filter(value =>
        value !== null &&
        value !== undefined &&
        !(typeof value === "string" && value.trim() === "") &&
        Number.isFinite(Number(value))
      )
      .map(Number);

    if (altitudes.length === 0) return "—";

    const average =
      altitudes.reduce((sum, value) => sum + value, 0) /
      altitudes.length;

    return Math.round(average).toLocaleString();
  });
}

////////////////////////////////////////
// Build wind aloft row labels         //
////////////////////////////////////////
function buildWindAloftRowLabels(altitudeMeans, selectedLocation) {

  // Ground elevation for the selected location
  const surfaceElevationFt = SURFACE_ELEVATIONS_FT[selectedLocation];

  // Calculate elevation 80 meters above ground
  const surface80mElevationFt = surfaceElevationFt == null
    ? null
    : Math.round(surfaceElevationFt + 80 * 3.28084);

  // Build labels for pressure levels and surface levels
  const labels = [
    ...PRESSURE_LEVELS.map((hPa, index) => ({
      label: altitudeMeans[index],
      sub: `${hPa} hPa`
    })),
    {
      label: surface80mElevationFt == null
        ? "—"
        : surface80mElevationFt.toLocaleString(),
      sub: "80m"
    },
    {
      label: surfaceElevationFt == null
        ? "—"
        : surfaceElevationFt.toLocaleString(),
      sub: "Surface"
    },
    {
      label: "",
      sub: ""
    }
  ];

  return {
    labels,
    surfaceElevationFt,
    surface80mElevationFt
  };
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
// Build an individual wind aloft row  //
////////////////////////////////////////
function buildWindAloftRow(
  row,
  rowIndex,
  panelHours,
  selectedLocation,
  surfaceElevationFt,
  surface80mElevationFt
) {
  const rowEl = document.createElement("div");
  rowEl.className = "wind-aloft-row";

  // Each row has one label column followed by six hourly columns.
  for (let col = 0; col < 7; col++) {
    const cell = document.createElement("div");
    cell.className = "display-5 wind-aloft-cell";

    // First column: altitude and pressure-level labels.
    if (col === 0) {
      cell.innerHTML = `
        <div>${row.label}</div>
        <div class="display-6 fw-semibold fs-2 text-secondary">${row.sub}</div>`;
    }

    // Remaining columns: wind speed, direction, and barb.
    else if (rowIndex < WIND_ALOFT_ROWS.length) {
      const hour = panelHours[col - 1];
      const rowConfig = WIND_ALOFT_ROWS[rowIndex];

      // CHRC has no usable surface-level data.
      // Keep the cells in the grid, but leave them blank.
      if (
        selectedLocation === "CHRC" &&
        (rowConfig.key === "surface_80m" ||
          rowConfig.key === "surface_10m")
      ) {
        cell.innerHTML = "";
        cell.style.backgroundColor = "transparent";
      } else {
        // AWS data for the selected location and hour.
        const wind =
          hour?.data?.locations?.[selectedLocation]?.[rowConfig.key];

        const speed = wind?.speed_mph;
        const direction = wind?.direction_deg;

        // Use the AWS altitude for pressure levels.
        // Preserve the original surface elevations.
        const altitudeFt =
          rowConfig.key === "surface_80m"
            ? surface80mElevationFt
            : rowConfig.key === "surface_10m"
              ? surfaceElevationFt
              : wind?.altitude_ft;

        const altitude =
          altitudeFt === null ||
            altitudeFt === undefined ||
            (typeof altitudeFt === "string" && altitudeFt.trim() === "") ||
            !Number.isFinite(Number(altitudeFt))
            ? null
            : Math.round(Number(altitudeFt) / 1000);

        populateWindCell(cell, speed, direction, altitude);
      }
    }

    // Final row: display forecast time/hour.
    else {
      cell.textContent = formatWindAloftTime(
        panelHours[col - 1].time
      );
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

  // Get the six hourly forecast records for this panel.
  const startIndex = timeframe.startIndex;
  const panelHours = hourlyForecast.slice(
    startIndex,
    startIndex + HOURS_PER_VIEW
  );

  // Calculate mean altitude for each pressure level.
  const altitudeMeans = getMeanPressureAltitudes(
    panelHours,
    selectedLocation
  );

  // Build labels for pressure levels and surface elevations.
  const {
    labels,
    surfaceElevationFt,
    surface80mElevationFt
  } = buildWindAloftRowLabels(
    altitudeMeans,
    selectedLocation
  );

  // Build and append each grid row.
  labels.forEach((row, rowIndex) => {
    container.appendChild(
      buildWindAloftRow(
        row,
        rowIndex,
        panelHours,
        selectedLocation,
        surfaceElevationFt,
        surface80mElevationFt
      )
    );
  });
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

    const previous = index > 0
      ? `<div data-wind-view="${WIND_ALOFT_TIMEFRAMES[index - 1].key}">&#171; -6 hours</div>`
      : "";

    const next = index < WIND_ALOFT_TIMEFRAMES.length - 1
      ? `<div data-wind-view="${WIND_ALOFT_TIMEFRAMES[index + 1].key}">+6 hours &#187;</div>`
      : "";

    toggle.innerHTML = `
      <div>
        <div class="d-flex justify-content-around">
          <div class="col-4">${previous}</div>
          <div class="col-4">${next}</div>
        </div>
        <div class="d-flex align-items-center justify-content-center my-5">
          <div class="btn-group" role="group">
            <div class="d-flex justify-content-center">
              <button type="button" class="btn text-white wind-aloft-location-button rounded-4 bg-secondary col-8" data-location="KSLC">KSLC</button>
              <div class="text-white mx-5 align-self-center">or</div>
              <button type="button" class="btn text-white wind-aloft-location-button rounded-4 bg-secondary col-8" data-location="CHRC">Mountains</button>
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
          const grid = document.getElementById(timeframe.gridId);
          grid.innerHTML = "";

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