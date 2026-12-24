"use strict";

function processTimeseries(data) {
  const kslcDiv = {
    elementId: "KSLC-main",
    href: "https://www.weather.gov/wrh/timeseries?site=KSLC&hours=72",
    title: "KSLC",
    style: `align-items-end bg-dark d-flex rounded-4" id="KSLC-chart`
  };
  standardHtmlComponent(kslcDiv);

  const stations = stationList();
  stations.push({ id: "KSLC" });

  const container = document.getElementById("wind-charts");
  container.innerHTML = "";

  stations.forEach(station => {
    const stationData = data.find(d => d.STID === station.id);
    if (!stationData) {
      const stationDiv = document.createElement("div");
      stationDiv.id = `${station.id}-main`;
      stationDiv.innerHTML = `
      <a href="https://www.weather.gov/wrh/timeseries?site=${station.id}&hours=72" target="_blank">
        <div class="border-bottom d-flex justify-content-between pb-3 mt-3">
          <div class="d-flex">
            <div class="align-self-center display-5">&#9940;</div>
            <div class="display-3 text-info mx-4">${station.name}</div>
          </div>
          <div class="align-self-center display-5 fw-semibold me-5 text-end text-secondary">Offline</div>
        </div>
      </a>`;
      container.appendChild(stationDiv);
      return;
    }
    const readingCount = stationData.STID === "AMB" ? 6 : 12;

    if (station.id !== "KSLC") { // KSLC does not have an expandable chart
      const elevation = parseInt(stationData.ELEVATION).toLocaleString();
      const stationDiv = document.createElement("div");
      stationDiv.id = `${station.id}-main`;

      stationDiv.innerHTML = `
        <div class="align-items-end border-bottom d-flex justify-content-between pb-3 station-header">
          <div class="d-flex align-items-end">
            <div class="align-self-center display-1 text-warning" id="${stationData.STID}-expand-toggle">+</div>
            <div class="mx-4">
              <div class="display-6 fw-semibold text-start text-secondary">${elevation}</div>
              <div class="display-3 text-info">${station.name}</div>
            </div>
          </div>
          <div class="col-6 d-flex justify-content-between me-2">
            <div class="align-self-end display-6 fw-semibold" id="${stationData.STID}-time-${readingCount}">No Data</div>
            <div class="col-2 display-2" id="${stationData.STID}-wdir-${readingCount}"></div>
            <div class="col-2 display-4 fw-semibold rounded-4 text-center" id="${stationData.STID}-wspd-${readingCount}"></div>
            <div class="col-2 display-6 fw-semibold gust-color" id="${stationData.STID}-gust-${readingCount}"></div>
          </div>
        </div>

        <div class="bg-dark rounded-4">
          <div class="collapse" id="${stationData.STID}">
            <a href="https://www.weather.gov/wrh/timeseries?site=${stationData.STID}&hours=72" target="_blank">
              <div class="align-items-end d-flex" id="${stationData.STID}-chart"></div>
            </a>
          </div>
        </div>`;

      container.appendChild(stationDiv);
      stationDiv.querySelector(".station-header").addEventListener("click", () => toggleWindChart(stationData.STID));

      const stationIsVisible = localStorage.getItem(station.id) || "on"; // Default is "on"
      stationDiv.style.display = stationIsVisible === "off" ? "none" : "";
    }

    const chart = document.getElementById(`${stationData.STID}-chart`);

    for (let i = 0; i < readingCount; i++) {
      const div = document.createElement("div");
      div.className = "col px-1";
      div.innerHTML = `
        <div class="gust-color h2" id="${stationData.STID}-gust-${i}">&nbsp;</div>
        <div class="gust-bar" id="${stationData.STID}-gbar-${i}"></div>
        <div id="${stationData.STID}-wbar-${i}"></div>
        <div class="bg-secondary fs-1 fw-bold" id="${stationData.STID}-wspd-${i}"></div>
        <div class="display-4" id="${stationData.STID}-wdir-${i}"></div>
        <div class="fs-4" id="${stationData.STID}-time-${i}"></div>`;

      chart.appendChild(div);
    }

    function toggleWindChart(id) { // Wind chart toggle expand/collapse for each station (Now page)
      const element = document.getElementById(id);
      const toggle = document.getElementById(`${id}-expand-toggle`);

      const isHidden = element.classList.toggle("collapse");

      toggle.textContent = isHidden ? "+" : "−"; // Use minus sign instead of hyphen for spacing consistency
    }

    buildWindChart(stationData.STID, stationData.OBSERVATIONS, readingCount, stationData.ELEVATION);
  });

  const kslcData = data.find(station => station.STID === "KSLC");
  getZone(kslcData.OBSERVATIONS.altimeter_set_1, kslcData.OBSERVATIONS.air_temp_set_1);
}

function isOldReading(time) {
  const readingMs = time instanceof Date ? time.getTime() : Number(time) || Date.parse(time);
  if (Number.isNaN(readingMs)) return false;

  const saved = localStorage.getItem("oldreading");
  const oldLimit = saved !== null ? Number(saved) : 2; // Match DEFAULT_OLD_READING
  const cutoff = oldLimit * 60 * 60 * 1000;

  return Date.now() - readingMs > cutoff;
}

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "America/Denver"
});

function formatShortTime(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  return timeFormatter
    .formatToParts(date)
    .filter(part => ["hour", "literal", "minute"].includes(part.type))
    .map(part => part.value)
    .join("");
}

/////////////////////////////////////////////
// Inject wind chart data for each station //
/////////////////////////////////////////////
function buildWindChart(stid, data, readingCount, altitude) {
  const requiredKeys = ["date_time", "wind_direction_set_1", "wind_speed_set_1", "wind_gust_set_1"];
  const chartData = {};

  const rawTimes = Array.isArray(data.date_time) ? data.date_time : [];
  const totalLen = rawTimes.length;
  const startIndex = Math.max(0, totalLen - readingCount);
  const padFrontCount = Math.max(0, readingCount - totalLen);

  // 1. Align all arrays strictly to the date_time slice indices
  requiredKeys.forEach(key => {
    const rawArr = Array.isArray(data[key]) ? data[key] : [];
    const sliced = [];

    for (let i = startIndex; i < totalLen; i++) {
      // If a sensor array is missing the newest reading(s), pad with null instead of shifting
      sliced.push(i < rawArr.length ? rawArr[i] : null);
    }

    // Pad the front with nulls if the station has fewer than readingCount total observations
    const padded = new Array(padFrontCount).fill(null).concat(sliced);

    // Append 1 duplicate of the latest reading for the non-collapsible main row (13th item)
    padded.push(padded[padded.length - 1]);
    chartData[key] = padded;
  });

  // 2. Convert ISO strings to Date objects (null-safe so null padding doesn't become Jan 1, 1970)
  const times = chartData.date_time.map(iso => (iso ? new Date(iso) : null));

  // 3. Round wind speed and gust speeds
  const speedData = chartData.wind_speed_set_1.map(d => d === null ? "&nbsp;" : d < 0.5 ? "Calm" : Math.round(d));
  const gustData = chartData.wind_gust_set_1.map(d => d === null ? "&nbsp;" : Math.round(d));

  // 4. If wind speed and gust are both 0 or null then direction should be null also
  const hasWind = (val) => typeof val === "number" && val > 0;
  const directionData = chartData.wind_direction_set_1.map((dir, i) => (hasWind(speedData[i]) || hasWind(gustData[i])) ? dir : null);
  
  windChartTime(stid, times);
  windChartDirection(stid, directionData);
  windChartSpeed(stid, speedData, altitude);
  windChartGust(stid, gustData);
  windChartBarHeight(stid, speedData, gustData);
  windChartBarColor(stid, speedData, altitude);
}

function windChartTime(stid, times) {
  times.forEach((time, i) => {
    const element = document.getElementById(`${stid}-time-${i}`);
    const dateObj = time instanceof Date ? time : new Date(time);
    const isValid = !Number.isNaN(dateObj.getTime());

    let displayTime = isValid ? formatShortTime(dateObj) : "";
    if (stid === "KSLC" && i === times.length - 1 && displayTime) {
      displayTime = `${displayTime} KSLC`;
    }

    element.textContent = displayTime;

    if (isValid) {
      // Save exact timestamp so your settings listener can re-evaluate colors later
      element.dataset.time = dateObj.getTime();

      if (isOldReading(dateObj)) {
        element.style.color = "#fd9843";
        element.style.fontWeight = "bold";
      } else {
        element.style.color = "";
        element.style.fontWeight = "";
      }
    }
  });
}

function windChartDirection(stid, directions) {
  directions.forEach((direction, i) => {
    const element = document.getElementById(`${stid}-wdir-${i}`);
    element.innerHTML = direction != null ? "&#10148;" : "&nbsp;";
    element.style.transform = `rotate(${(direction ?? 0) + 90}deg)`;
  });
}

function windChartSpeed(stid, speeds, altitude) {
  const lastIndex = speeds.length - 1;
  const isKSLC = stid === "KSLC";
  const roundedAltitude = Math.round(Number(altitude) / 1000);

  speeds.forEach((speed, i) => {
    const element = document.getElementById(`${stid}-wspd-${i}`);
    const isLast = i === lastIndex;

    if (speed === "Calm") {
      element.className = isLast
        ? (isKSLC ? "" : "align-self-end col-2 fs-2 fw-semibold px-1 py-3 rounded-4 text-center")
        : "fs-3 fw-normal";
    }

    if (isLast) { // Final reading for station main row
      if (speed === "&nbsp;") {
        element.style.backgroundColor = "";
        speed = "Ø";
      } else if (!isKSLC) {
        const numericSpeed = typeof speed === "number" ? speed : 0;
        element.style.backgroundColor = windSpeedColor(numericSpeed, roundedAltitude);
      }
    }

    element.innerHTML = speed;
  });
}

function windChartGust(stid, gust) {
  gust.forEach((gust, i) => {
    const element = document.getElementById(`${stid}-gust-${i}`);
    element.innerHTML = gust === "&nbsp;" ? gust : `g${gust}`;
  });
}

function windChartBarHeight(stid, speeds, gusts) {
  // Remove duplicate last reading since station main row has no wind bar
  speeds.pop();
  gusts.pop();

  const wspdMax = Math.max(...speeds.filter(d => typeof d === "number"));
  const gustMax = Math.max(...gusts) || 0;

  let heightModifier = 12; // Standard pixel multiplier (no gusts, wind <= 10), shrink size incrementally as wind speed gets higher
  if (wspdMax > 10 || gustMax > 10) heightModifier = 8;
  if (wspdMax > 25 || gustMax > 20) heightModifier = 4;
  if (wspdMax > 40 || gustMax > 35) heightModifier = 3;

  speeds.forEach((speed, i) => {
    const wbarElement = document.getElementById(`${stid}-wbar-${i}`);
    const gbarElement = document.getElementById(`${stid}-gbar-${i}`);
    wbarElement.style.height = `${speed * heightModifier}px`;
    gbarElement.style.height = `${(gusts[i] - speed) * heightModifier}px`;
  });
}

function windChartBarColor(stid, speeds, altitude) {
  const barColors = windSpeedColor(speeds, Math.round(Number(altitude) / 1000));
  barColors.forEach((color, i) => {
    const element = document.getElementById(`${stid}-wbar-${i}`);
    element.style.backgroundColor = color;
  });
}

function calculateZone(pressure, temp) {
  const zones = [
    { slope: -0.000555, intercept: 29.9167 },
    { slope: -0.001111, intercept: 30.0111 },
    { slope: -0.001666, intercept: 30.1083 },
    { slope: -0.003000, intercept: 30.2700 },
    { slope: -0.004286, intercept: 30.4286 },
    { slope: -0.004933, intercept: 30.5327 },
    { slope: -0.005500, intercept: 30.6425 },
    { slope: 99, intercept: 99 }
  ];

  const zonePressureLimits = zones.map(({ slope, intercept }) =>
    Math.round((slope * temp + intercept) * 100) / 100
  );

  let zoneIndex = zonePressureLimits.findIndex(zone => zone >= pressure); // Find the first zone at or above the altitude
  if (zoneIndex === 3 && pressure === zonePressureLimits[3]) zoneIndex = "LoP";

  return zoneIndex;
}

function getZone(alti, temp, trendChar) {
  const zone = calculateZone(alti[alti.length - 1], temp[temp.length - 1]);
  const altiDiff = Math.round((alti[alti.length - 1] - alti[0]) * 100) / 100;

  if (altiDiff > 0.01) trendChar = "&nbsp;&nbsp;&uarr;&uarr;";
  else if (altiDiff > 0) trendChar = "&nbsp;&nbsp;&uarr;";
  else if (altiDiff < -0.01) trendChar = "&nbsp;&nbsp;&darr;&darr;";
  else if (altiDiff < 0) trendChar = "&nbsp;&nbsp;&darr;";
  else trendChar = "";

  if (!alti[alti.length - 1]) return;
  document.getElementById("alti").textContent = alti[alti.length - 1].toFixed(2);
  document.getElementById("temp").innerHTML = `${Math.round(temp[temp.length - 1])}` + "&nbsp;/&nbsp;";
  document.getElementById("trend").innerHTML = trendChar;
  document.getElementById("zone").src = `prod/images/zones/zone${zone}.png`;
}