"use strict";

// Table of contents
// 1. DOM: IIFE build sticky top
// 2. DOM: Marquee (+ all other marquee code)
// 3. DOM: Afternoon surface wind images
// 4. DOM: Settings > stations & Misc. pages
// 5. DOM: Display all standard web-accessed and hosted images
// 6. DOM: Function to create many standard DOM components
// 7. Create navigation slider
// 8. Functions for wind speed color & list of stations
// 9. Old station reading settings

// 1. ///////////////////////////////////////////////////////////////////////////////////////////////
// IIFE to immediately build HTML DOM for sticky top (title/heading, top navigation) and cams page //
/////////////////////////////////////////////////////////////////////////////////////////////////////
(() => {
  // Title heading (row 1) - includes reload button
  document.getElementById("title-heading").innerHTML = `
    <h1 class="align-items-center d-flex justify-content-between">
      <img src="prod/images/pg.gif" height="125">
      <div class="display-1 fw-semibold text-info">Wasatch Wind</div>
      <button id="reload" class="clickable" aria-label="Reload page">
        <img src="prod/images/refresh.png" height="125">
      </button>
    </h1>`;

  // Reload button listener
  document.getElementById("reload").addEventListener("click", (e) => {
    history.scrollRestoration = "manual";
    location.reload();
  });

  // Top navigation (row 3)
  document.getElementById("topnav").innerHTML = `
    <div class="align-items-end d-flex display-1 justify-content-between text-secondary">
      <button class="fw-semibold text-warning clickable" data-direction="left" aria-label="Previous">&#171;</button>
      <div class="col display-2" id="topnav-left"></div>
      <div class="col fw-semibold text-white" id="topnav-active"></div>
      <div class="col display-2" id="topnav-right"></div>
      <button class="fw-semibold text-warning clickable" data-direction="right" aria-label="Next">&#187;</button>
    </div>`;

  // Cams page container
  const camNames = ["cam-east", "cam-southeast", "cam-south", "cam-southwest", "cam-southwest2", "cam-west", "cam-west2"];
  const camContainer = document.getElementById("cams-page");
  camNames.forEach(cam => {
    const div = document.createElement("div");
    div.id = `${cam}`;
    camContainer.appendChild(div)
  });
})();

// 2. /////////////////////////////////////////////////
// Marquee: HTML DOM, controller, and user settings) //
///////////////////////////////////////////////////////
const MarqueeController = (() => {

  // DOM Setup - Marquee slider/ticker
  const marqueeDiv = document.getElementById("marquee");
  marqueeDiv.className = "display-5 keen-slider";

  const row = (content) => `<div class="d-flex justify-content-center">${content}</div>`; // Reused class
  const tickers = [
    { topRow: "-3 Index", bottomRow: `<div id="negative3"></div>` },
    { topRow: "Top of Lift", bottomRow: `<div id="top-of-lift"></div>` },
    { topRow: "Temp", bottomRow: row(`<div id="temp"></div><div id="hi-temp"></div>`) },
    { topRow: "Pressure", bottomRow: row(`<div id="alti"></div><div id="trend"></div>`) },
    { topRow: "Zone", bottomRow: `<img id="zone">` },
    { topRow: "KSLC", id: "KSLC-time-12", bottomRow: row(`<div id="KSLC-wdir-12"></div><div class="ms-3" id="KSLC-wspd-12"></div><div class="gust-color fs-1 ms-3" id="KSLC-gust-12"></div>`) },
    { topRow: "Sunset", bottomRow: `<div id="sunset"></div>` },
  ];

  marqueeDiv.innerHTML = tickers.map((t, i) => `
    <div class="keen-slider__slide number-slide${i + 1}">
      <div class="text-info" ${t.id ? `id="${t.id}"` : ""}>${t.topRow}</div>
      ${t.bottomRow}
    </div>`).join("");

  // DOM Setup - Marquee speed settings
  const marqueeSettingsDiv = document.getElementById("marquee-speed");
  marqueeSettingsDiv.innerHTML = `
    <div class="border-bottom d-flex justify-content-between py-4">
      <div class="display-3 text-info">Marquee Speed</div>
      <div class="align-items-center col-7 display-4 d-flex justify-content-between" id="marquee-settings"></div>
    </div>`;

  const marqueeSettingsSpeeds = document.getElementById("marquee-settings");

  // Create the Marquee
  const speeds = [
    { label: "Slow", value: 4000 },
    { label: "Medium", value: 1000 },
    { label: "Fast", value: 500 }
  ];

  let currentSpeed = Number(localStorage.getItem("marquee")) || speeds[1].value;

  const animate = (m) => m.moveToIdx(m.track.details.abs + 1, true, { duration: currentSpeed, easing: t => t });
  const options = {
    loop: true,
    slides: { perView: 4 },
    created: (m) => animate(m),
    updated: animate,
    animationEnded: animate
  };
  const marquee = new KeenSlider("#marquee", options);

  // Function to build the Marquee speed options on the user settings page
  function buildSettingsUI() {
    const baseBtnClass = "marquee-speed border px-4 py-2 rounded-5";
    marqueeSettingsSpeeds.innerHTML = speeds.map(s => `
    <div 
      class="${baseBtnClass} bg-dark fw-normal"
      data-speed="${s.value}">
      ${s.label}
    </div>`).join("");

    marqueeSettingsSpeeds.addEventListener("click", (e) => {
      const btn = e.target.closest(".marquee-speed");
      if (!btn) return;
      setSpeed(+btn.dataset.speed);
    });

    setSpeed(currentSpeed);
  }

  // Function to set the Marquee speed based on user selection or default
  function setSpeed(speed) {
    currentSpeed = speed;
    localStorage.setItem("marquee", speed);
    animate(marquee);

    marqueeSettingsSpeeds.querySelectorAll(".marquee-speed").forEach(btn => {
      btn.classList.toggle("bg-success", btn.dataset.speed == speed);
      btn.classList.toggle("fw-semibold", btn.dataset.speed == speed);
      btn.classList.toggle("bg-dark", btn.dataset.speed != speed);
      btn.classList.toggle("fw-normal", btn.dataset.speed != speed);
    });
  }
  return { init: buildSettingsUI, setSpeed }; // Initialized with MarqueeController.init(); on main.js in main()
})();

// 3. /////////////////////////////
// Afternoon surface wind images //
///////////////////////////////////
function displayAfternoonSurfaceWindImages(currentHour, sunsetHour, nextDay) { // Conditionally located afternoon surface wind images
  const isToday = currentHour < sunsetHour - 1;
  nextDay = isToday ? "" : ` ${nextDay}`;
  const displayFactors = isToday ? { day: "today", graph: 4 } : { day: "tomorrow", graph: 8 };
  const windImg = `https://graphical.weather.gov/GraphicalNDFD.php?timezone=MDT&sector=SLC&element=windspd&n=${displayFactors.graph}`;
  const gustImg = `https://graphical.weather.gov/GraphicalNDFD.php?timezone=MDT&sector=SLC&element=windgust&n=${displayFactors.graph}`;

  document.getElementById(`surface-wind-${displayFactors.day}`).innerHTML = `
    <div class="mb-4">
      <a href="https://graphical.weather.gov/sectors/slc.php#tabs" target="_blank">
        <div class="display-3 text-info">Afternoon Surface Wind Forecast${nextDay}</div>
        <div class="d-flex fs-1 justify-content-center text-info">
          <div class="col-6">Wind</div>
          <div class="col-6">Gust</div>
        </div>
        <div class="d-flex">
          <img class="rounded-4 col-6 pe-1" src="${windImg}">
          <img class="rounded-4 col-6 ps-1" src="${gustImg}">
        </div>
      </a>
    </div>`;
}

// 4. /////////////////////////////////////////
// Settings page (station list) & Misc. page //
///////////////////////////////////////////////
(function buildStationSettings() { // IIFE to build station settings toggle on/off list for the user Settings page
  const container = document.getElementById("stations-displayed");
  container.className = "display-3 py-4 text-start";
  container.innerHTML = "Display Station Charts:";

  stationList().forEach(station => {
    const row = document.createElement("div");
    row.className = "border-bottom d-flex justify-content-between py-4";
    row.innerHTML = `
      <div class="ms-5 ps-5 text-info text-start">${station.name}</div>
      <div class="form-check form-switch">
        <input class="form-check-input" type="checkbox" id="${station.id}-toggle">
      </div>`;

    container.appendChild(row);

    const toggleEl = row.querySelector(`#${station.id}-toggle`);
    let state = localStorage.getItem(station.id) || "on"; // Default is "on"
    toggleEl.checked = state === "on";

    toggleEl.addEventListener("change", () => {
      const newState = toggleEl.checked ? "on" : "off";
      localStorage.setItem(station.id, newState);
      stationSetToggle(station.id, newState);
    });
  });

  const synopticLink = document.createElement("div");
  synopticLink.innerHTML = `
    <div class="d-flex display-6 justify-content-center mt-4">
      <div class="text-secondary fw-semibold me-3">Weather station data from</div>
      <a class="text-warning" href="https://synopticdata.com/">Synoptic</a>
    </div>`;
  container.appendChild(synopticLink);
})();

function stationSetToggle(id, state) {
  localStorage.setItem(id, state);

  // visibility logic
  const stationEl = document.getElementById(`${id}-main`);
  if (stationEl) stationEl.style.display = state === "off" ? "none" : "";
}

(function buildMiscPageItems() { // IIFE to build standard DOM components for the Misc. page
  const unitsContent = `
    <div class="text-info">Units:</div>
    <div>
      <div>• Wind Speed.... mph</div>
      <div>• Altitude...... Feet</div>
      <div>• Temperature... &deg;F</div>
    </div>
    <br>
    <div class="text-info">Wind Aloft Data Model:</div>
    <div>
      <a href="https://rapidrefresh.noaa.gov/hrrr/" target="_blank">
        <div class="text-warning">HRRR GRIB2 AGL</div>
      </a>
      <div>AGL instead of pressure levels for Wasatch mountain terrain forecast</div>
    </div>`;

  const aboutContent = `
    <div>Wasatch Wind was created by Matt Hanson, a local paraglider pilot flying since 2014, to assist with weather
      conditions assessment. Wasatch Wind is generalized and not intended to influence flying decisions.</div>
    <br>
    <div class="d-flex">
      <div>Feedback? Email me:&nbsp;</div>
      <div class="fw-semibold text-warning">matthansonx@gmail.com</div>
    </div>
    <br>
    <div>Wasatch Wind is free! I maintain it as a hobby but it takes time - donations are welcome!</div>
    <br>
    <a href="https://venmo.com/u/Matt-Hansonx" target="_blank">
      <div class="d-flex justify-content-center">
        <div class="d-flex">
          <div>Venmo:&nbsp;</div>
          <div class="fw-semibold text-warning">@matt-hansonx</div>
        </div>
      </div>
      <br>
      <img height="450px" class="d-block mx-auto rounded-4" src="prod/images/venmo.jpg">
    </a>`;

  const miscSections = [
    {
      elementId: "units",
      src: unitsContent,
      title: "Units & Forecast Models"
    }, {
      elementId: "about",
      src: aboutContent,
      title: "About"
    }
  ];
  miscSections.forEach(section => { standardHtmlComponent(section) });
})();

// 5. ///////////////////////////////////////////////////////////////////////
// Display web-based and hosted images that aren't conditionally displayed //
/////////////////////////////////////////////////////////////////////////////
function displayPersistentImages(windMapTime) { // Images independent of conditional parameters (sunset, currnet hour)
  const imagesToDisplay = [
    {
      elementId: "wind-map",
      href: "https://www.weather.gov/wrh/hazards?&zoom=10&scroll_zoom=false&center=40.70,-111.80&obs=true&obs_type=weather&elements=wind,gust&fontsize=4&obs_density=3",
      src: "https://storage.googleapis.com/wasatch-wind-static/wind-map-save.png",
      title: `Wind Map @ ${windMapTime}`
    }, {
      elementId: "satellite-gif",
      href: "https://www.star.nesdis.noaa.gov/goes/sector.php?sat=G17&sector=psw",
      src: "https://cdn.star.nesdis.noaa.gov/GOES18/ABI/SECTOR/psw/13/GOES18-PSW-13-600x600.gif",
      title: "Satellite Last 4 Hours"
    }, {
      elementId: "uhgpga-flying-sites",
      href: "https://www.uhgpga.org/flying-sites",
      src: "prod/images/UHGPGAflyingsites.png",
      title: "UHGPGA Flying Sites"
    }, {
      elementId: "hike-fly",
      href: "https://www.hikeandfly.org/?lat=40.62020704520565&lng=-111.90364837646486&zoom=11",
      src: "prod/images/hikeandfly.png",
      title: "Hike & Fly Calculator"
    }, {
      elementId: "pressure-zone-chart",
      src: "prod/images/zonechart.jpg",
      title: "Zone (Ambrose Pressure Zone)"
    }, {
      elementId: "cam-east",
      href: "https://www.weather.gov/slc/cameras",
      src: "https://cameraftpapi.drivehq.com/api/Camera/GetLastCameraImage.aspx?parentID=347464441&shareID=17137573",
      title: "Daybreak looking East"
    }, {
      elementId: "cam-southeast",
      href: "https://horel.chpc.utah.edu/data/station_cameras/armstrong_cam/",
      src: "https://horel.chpc.utah.edu/data/station_cameras/armstrong_cam/armstrong_cam_current.jpg",
      title: "West Valley looking Southeast"
    }, {
      elementId: "cam-south",
      href: "https://horel.chpc.utah.edu/data/station_cameras/wbbs_cam/",
      src: "https://horel.chpc.utah.edu/data/station_cameras/wbbs_cam/wbbs_cam_current.jpg",
      title: "U of U looking South"
    }, {
      elementId: "cam-southwest",
      href: "https://www.weather.gov/slc/cameras",
      src: "https://cameraftpapi.drivehq.com/api/Camera/GetLastCameraImage.aspx?parentID=347695945&shareID=17138700",
      title: "Daybreak looking Southwest"
    }, {
      elementId: "cam-southwest2",
      href: "https://horel.chpc.utah.edu/data/station_cameras/ulssb_cam/",
      src: "https://horel.chpc.utah.edu/data/station_cameras/ulssb_cam/ulssb_cam_current.jpg",
      title: "U of U looking Southwest"
    }, {
      elementId: "cam-west",
      href: "https://www.weather.gov/slc/cameras",
      src: "https://images-webcams.windy.com/00/1367462800/current/full/1367462800.jpg",
      title: "West Valley looking West"
    }, {
      elementId: "cam-west2",
      href: "https://horel.chpc.utah.edu/data/station_cameras/wbbw_cam/",
      src: "https://horel.chpc.utah.edu/data/station_cameras/wbbw_cam/wbbw_cam_current.jpg",
      title: "U of U looking West"
    }, {
      elementId: "livetrack24",
      href: "https://www.livetrack24.com/tracks/country/us",
      src: "prod/images/livetrack24.png",
      title: "LiveTrack24"
    }, {
      elementId: "xcfind",
      href: "https://xcfind.paraglide.us/map.html?id=15",
      src: "prod/images/xcfind.png",
      title: "XCFind"
    }, {
      elementId: "learn-paragliding",
      href: "https://utahparagliding.com/",
      src: "prod/images/utahparagliding.jpg",
      title: "Learn Paragliding (My Alma Mater)"
    }
  ];
  imagesToDisplay.forEach(image => { standardHtmlComponent(image) });
}

// 6. //////////////////////////////////////////////////
// Function for creating many standard DOM components //
////////////////////////////////////////////////////////
// Input params options:
// {
//   elementId: String (required)
//   title: String (required)
//   href: String (optional: 1) url link, 2) undefined)
//   src: String (optional: 1) source text, 2) HTML subdivs, 3) web image url, 4) hosted image path, 5) undefined)
//   style: String (optional: 1) style override, 2) style override with subdiv id, 3) undefined (default style))
// }
function standardHtmlComponent({ elementId, title, href, src, style }) {
  style = style || "bg-dark border display-6 font-monospace ps-2 rounded-4 text-start";
  const isImgSrc = src?.startsWith("http") || src?.startsWith("prod");
  const [content, imgSrc] = isImgSrc ? ["", src] : [src ?? "", null];

  // Add a unique query parameter to encourage a fresh image fetch (helps cache bust on iPhones using Chrome)
  const freshImgSrc = imgSrc ? (() => {
    const url = new URL(imgSrc, document.baseURI);
    url.searchParams.set("_cb", Date.now().toString());
    return url.href;
  })() : null;

  const imgOrDiv = freshImgSrc ? `<img class="rounded-4 w-100" src="${imgSrc}">` : `<div class="${style}">${content}</div>`;
  const link = href ? { hrefLine: `<a href="${href}" target="_blank">`, closure: "</a>" } : { hrefLine: "", closure: "" };

  document.getElementById(`${elementId}`).innerHTML = `
    <div class="mb-4">
      ${link.hrefLine}
        <div class="display-3 text-info">${title}</div>
        ${imgOrDiv}
      ${link.closure}
    </div>`;
}

// 7. //////////////////////////////////////////
// Set up page navigation swipe/scroll slider //
////////////////////////////////////////////////
function buildNavSlider(initialNav, navItems) {
  const options = {
    loop: true,
    slides: { perView: 1 },
    slideChanged: (slider) => {
      navUpdate(slider.track.details.rel, navItems);
      window.scrollTo(0, 0);
    }
  };
  const slider = new KeenSlider("#slider", options);
  navUpdate(initialNav, navItems); // Necessary here to ensure initial page titles are displayed on initial load
  slider.moveToIdx(initialNav, true, { duration: 0 });
  return slider;

  function navUpdate(activeNav, navItems) { // Update nav slider/page based on time of day or user input (touch/drag swipe)
    const left = activeNav === 0 ? navItems.length - 1 : activeNav - 1;
    const right = activeNav === navItems.length - 1 ? 0 : activeNav + 1;

    document.getElementById("topnav-left").textContent = navItems[left];
    document.getElementById("topnav-active").textContent = navItems[activeNav];
    document.getElementById("topnav-right").textContent = navItems[right];
  }
}

// 8. /////////////////////////////////////////
// Wind speed color & station list utilities //
///////////////////////////////////////////////
// Returns wind speed color/s based on altitude (array returns array, single speed likewise): synoptic.js & wind-aloft.js
function windSpeedColor(speeds, altitude) {
  const isArray = Array.isArray(speeds);
  speeds = isArray ? speeds : [speeds];
  const thresholds = altitude < 8 ? [10, 15, 20] : [altitude + 4, altitude + 10, altitude + 16]; // nonlinear accelerator for alts above 8k
  const colors = speeds.map(speed => {
    if (speed <= thresholds[0]) return "#1E6A4B";
    if (speed <= thresholds[1]) return "#9A7B1F";
    if (speed <= thresholds[2]) return "#B45309";
    return "#8B1D2C";
  });
  return isArray ? colors : colors[0];
}

// Used for user settings page (main.js) and station wind charts (synoptic.js), alphabetical order by name, id matched to Synoptic station id
function stationList() {
  return [
    { name: "Alta Baldy", id: "AMB" },
    { name: "Airport 2", id: "KSVR" },
    { name: "Clayton Peak", id: "BRW" },
    { name: "Hidden Peak", id: "HDP" },
    { name: "Ogden Peak", id: "OGP" },
    { name: "Olypmus Cove", id: "UTOLY" },
    { name: "Parleys Mouth", id: "UT5" },
    { name: "Pepperwood", id: "D6120" },
    { name: "Reynolds Peak", id: "REY" },
    { name: "Southside", id: "FPS" }
  ];
}

// 9. ////////////////////////////
// Old station reading settings //
//////////////////////////////////
(() => {
  const DEFAULT_OLD_READING = Infinity;

  // DOM Setup - old reading settings
  const oldReadingSettingsDiv = document.getElementById("old-reading");
  oldReadingSettingsDiv.innerHTML = `
    <div class="border-bottom d-flex justify-content-between py-4">
      <div class="display-3 text-info">Flag Old Readings</div>
      <div class="align-items-center col-6 display-4 d-flex justify-content-between" id="old-reading-settings"></div>
    </div>`;

  const oldReadingSettingsOptions = document.getElementById("old-reading-settings");

  const options = [
    { label: "1h", value: 1 },
    { label: "2h", value: 2 },
    { label: "Off", value: Infinity }
  ];

  // Read saved value; only fall back to default if nothing is saved yet
  const saved = localStorage.getItem("oldreading");
  let currentOldReading = saved !== null ? Number(saved) : DEFAULT_OLD_READING;

  function buildSettingsUIOldReadings() {
    const baseBtnClass = "old-readings-settings border px-4 py-2 rounded-5";
    oldReadingSettingsOptions.innerHTML = options.map(s => `
      <div 
        class="${baseBtnClass} bg-dark fw-normal"
        role="button"
        tabindex="0"
        style="cursor: pointer;"
        data-option="${s.value}">
        ${s.label}
      </div>`).join("");

    oldReadingSettingsOptions.addEventListener("click", (e) => {
      const btn = e.target.closest(".old-readings-settings");
      if (!btn) return;
      setOption(Number(btn.dataset.option));
    });

    setOption(currentOldReading);
  }

  function setOption(option) {
    currentOldReading = option;
    localStorage.setItem("oldreading", option);

    oldReadingSettingsOptions.querySelectorAll(".old-readings-settings").forEach(btn => {
      const isSelected = Number(btn.dataset.option) === option;
      btn.classList.toggle("bg-success", isSelected);
      btn.classList.toggle("fw-semibold", isSelected);
      btn.classList.toggle("bg-dark", !isSelected);
      btn.classList.toggle("fw-normal", !isSelected);
    });

    updateTimestampColors(currentOldReading);
  }

  function updateTimestampColors(thresholdHours) {
    const cutoffMs = Number(thresholdHours) * 60 * 60 * 1000;
    const nowMs = Date.now();

    document.querySelectorAll('[id*="-time-"]').forEach(el => {
      const readingMs = Number(el.dataset.time);
      if (!readingMs || Number.isNaN(readingMs)) return;

      const isOld = nowMs - readingMs > cutoffMs;

      el.style.color = isOld ? "#fd9843" : "";
      el.style.fontWeight = isOld ? "bold" : "";
    });
  }

  buildSettingsUIOldReadings();
})();


































const data = {
  "windAloft": {
    "short_forecast": {
      "model": "HRRR",
      "run_time_utc": "2026-12-11T01:00:00+00:00",
      "generated_at_utc": "2026-12-11T02:35:32.275888+00:00",
      "forecast_hours": [
        0,
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        11,
        12,
        13,
        14,
        15,
        16,
        17,
        18
      ],
      "hourly_forecast": [
        {
          "forecast_hour": 2,
          "valid_time_utc": "2026-12-11T03:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 32.9,
                "direction_deg": 170
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 36.5,
                "direction_deg": 169
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 36.9,
                "direction_deg": 181
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 32.8,
                "direction_deg": 198
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 29.2,
                "direction_deg": 216
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 28.5,
                "direction_deg": 227
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 28.9,
                "direction_deg": 232
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 30.3,
                "direction_deg": 235
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 35.2,
                "direction_deg": 243
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 39.3,
                "direction_deg": 251
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 43,
                "direction_deg": 259
              },
              "surface_10m": {
                "speed_mph": 6.3,
                "direction_deg": 137
              },
              "surface_80m": {
                "speed_mph": 22.3,
                "direction_deg": 171
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 19.6,
                "direction_deg": 189
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 23.5,
                "direction_deg": 200
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 29.9,
                "direction_deg": 211
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 29.1,
                "direction_deg": 215
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 28.8,
                "direction_deg": 225
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 29.4,
                "direction_deg": 236
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 32.2,
                "direction_deg": 243
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 37.6,
                "direction_deg": 251
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 42.5,
                "direction_deg": 260
              },
              "surface_10m": {
                "speed_mph": 6.2,
                "direction_deg": 137
              },
              "surface_80m": {
                "speed_mph": 18.5,
                "direction_deg": 179
              }
            }
          }
        },
        {
          "forecast_hour": 3,
          "valid_time_utc": "2026-12-11T04:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 31.9,
                "direction_deg": 178
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 37.1,
                "direction_deg": 175
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 37.1,
                "direction_deg": 190
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 33.4,
                "direction_deg": 209
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 31.8,
                "direction_deg": 223
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 31.7,
                "direction_deg": 230
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 31.6,
                "direction_deg": 233
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 31.8,
                "direction_deg": 235
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 35.2,
                "direction_deg": 241
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 39.7,
                "direction_deg": 250
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 43.9,
                "direction_deg": 255
              },
              "surface_10m": {
                "speed_mph": 6.3,
                "direction_deg": 109
              },
              "surface_80m": {
                "speed_mph": 15.5,
                "direction_deg": 172
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 27.1,
                "direction_deg": 186
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 32.7,
                "direction_deg": 205
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 34.6,
                "direction_deg": 213
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 33.2,
                "direction_deg": 217
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 32.4,
                "direction_deg": 225
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 32.2,
                "direction_deg": 236
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 33.8,
                "direction_deg": 248
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 37.7,
                "direction_deg": 249
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 43.5,
                "direction_deg": 256
              },
              "surface_10m": {
                "speed_mph": 4.9,
                "direction_deg": 164
              },
              "surface_80m": {
                "speed_mph": 23.6,
                "direction_deg": 179
              }
            }
          }
        },
        {
          "forecast_hour": 4,
          "valid_time_utc": "2026-12-11T05:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 33.5,
                "direction_deg": 174
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 39.7,
                "direction_deg": 173
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 38.1,
                "direction_deg": 193
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 33.8,
                "direction_deg": 214
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 32.4,
                "direction_deg": 225
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 32.2,
                "direction_deg": 229
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 31.9,
                "direction_deg": 231
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 32.2,
                "direction_deg": 232
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 36.1,
                "direction_deg": 237
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 41.9,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 48.1,
                "direction_deg": 249
              },
              "surface_10m": {
                "speed_mph": 7.5,
                "direction_deg": 109
              },
              "surface_80m": {
                "speed_mph": 13.6,
                "direction_deg": 148
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 35,
                "direction_deg": 180
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 37.2,
                "direction_deg": 204
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 36.9,
                "direction_deg": 212
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 36,
                "direction_deg": 218
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 34.7,
                "direction_deg": 226
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 33.9,
                "direction_deg": 234
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 35.4,
                "direction_deg": 244
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 38.9,
                "direction_deg": 245
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 45.4,
                "direction_deg": 248
              },
              "surface_10m": {
                "speed_mph": 14.9,
                "direction_deg": 156
              },
              "surface_80m": {
                "speed_mph": 32.5,
                "direction_deg": 171
              }
            }
          }
        },
        {
          "forecast_hour": 5,
          "valid_time_utc": "2026-12-11T06:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 34.5,
                "direction_deg": 174
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 39.9,
                "direction_deg": 179
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 35.1,
                "direction_deg": 203
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 31.6,
                "direction_deg": 221
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 31.9,
                "direction_deg": 229
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 31.4,
                "direction_deg": 233
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 30.7,
                "direction_deg": 235
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 31.5,
                "direction_deg": 235
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 37,
                "direction_deg": 237
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 43.9,
                "direction_deg": 243
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 50.5,
                "direction_deg": 248
              },
              "surface_10m": {
                "speed_mph": 7.2,
                "direction_deg": 100
              },
              "surface_80m": {
                "speed_mph": 14.3,
                "direction_deg": 156
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 34.9,
                "direction_deg": 179
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 37,
                "direction_deg": 205
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 37,
                "direction_deg": 213
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 36.9,
                "direction_deg": 221
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 36,
                "direction_deg": 228
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 36.2,
                "direction_deg": 236
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 38.9,
                "direction_deg": 244
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 42.1,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 48,
                "direction_deg": 246
              },
              "surface_10m": {
                "speed_mph": 15.4,
                "direction_deg": 156
              },
              "surface_80m": {
                "speed_mph": 32.3,
                "direction_deg": 169
              }
            }
          }
        },
        {
          "forecast_hour": 6,
          "valid_time_utc": "2026-12-11T07:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 30.9,
                "direction_deg": 179
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 36,
                "direction_deg": 190
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 30.4,
                "direction_deg": 215
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 28.4,
                "direction_deg": 229
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 27.7,
                "direction_deg": 235
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 27.1,
                "direction_deg": 238
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 27.8,
                "direction_deg": 238
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 29.8,
                "direction_deg": 238
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 35.7,
                "direction_deg": 239
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 42.7,
                "direction_deg": 242
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 49.2,
                "direction_deg": 246
              },
              "surface_10m": {
                "speed_mph": 7.7,
                "direction_deg": 83
              },
              "surface_80m": {
                "speed_mph": 10,
                "direction_deg": 144
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 34.3,
                "direction_deg": 183
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 37.3,
                "direction_deg": 208
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 37.6,
                "direction_deg": 217
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 37.7,
                "direction_deg": 226
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 36.6,
                "direction_deg": 234
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 36.6,
                "direction_deg": 241
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 38.6,
                "direction_deg": 246
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 42.3,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 48.7,
                "direction_deg": 244
              },
              "surface_10m": {
                "speed_mph": 14.9,
                "direction_deg": 157
              },
              "surface_80m": {
                "speed_mph": 31.2,
                "direction_deg": 172
              }
            }
          }
        },
        {
          "forecast_hour": 7,
          "valid_time_utc": "2026-12-11T08:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 32.5,
                "direction_deg": 177
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 33.4,
                "direction_deg": 195
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 24.3,
                "direction_deg": 223
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 23.9,
                "direction_deg": 236
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 25.9,
                "direction_deg": 241
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 28.3,
                "direction_deg": 243
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 30.7,
                "direction_deg": 243
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 33.2,
                "direction_deg": 243
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 38.6,
                "direction_deg": 243
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 44.8,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 51,
                "direction_deg": 246
              },
              "surface_10m": {
                "speed_mph": 8.1,
                "direction_deg": 106
              },
              "surface_80m": {
                "speed_mph": 13.7,
                "direction_deg": 139
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 33.7,
                "direction_deg": 185
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 37.9,
                "direction_deg": 209
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 38.1,
                "direction_deg": 219
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 35.8,
                "direction_deg": 231
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 33.9,
                "direction_deg": 242
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 33,
                "direction_deg": 248
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 36.4,
                "direction_deg": 247
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 43.7,
                "direction_deg": 245
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 51,
                "direction_deg": 245
              },
              "surface_10m": {
                "speed_mph": 15.7,
                "direction_deg": 158
              },
              "surface_80m": {
                "speed_mph": 30.8,
                "direction_deg": 172
              }
            }
          }
        },
        {
          "forecast_hour": 8,
          "valid_time_utc": "2026-12-11T09:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 36.5,
                "direction_deg": 179
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 26.8,
                "direction_deg": 199
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 22.3,
                "direction_deg": 224
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 24.5,
                "direction_deg": 240
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 27,
                "direction_deg": 247
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 30.2,
                "direction_deg": 250
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 32.9,
                "direction_deg": 251
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 35.1,
                "direction_deg": 249
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 39.7,
                "direction_deg": 245
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 47.4,
                "direction_deg": 245
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 55.9,
                "direction_deg": 246
              },
              "surface_10m": {
                "speed_mph": 7.8,
                "direction_deg": 124
              },
              "surface_80m": {
                "speed_mph": 21.6,
                "direction_deg": 167
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 31.5,
                "direction_deg": 191
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 35,
                "direction_deg": 213
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 32.6,
                "direction_deg": 226
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 31,
                "direction_deg": 241
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 32,
                "direction_deg": 248
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 34.2,
                "direction_deg": 250
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 40.4,
                "direction_deg": 247
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 47.4,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 54,
                "direction_deg": 245
              },
              "surface_10m": {
                "speed_mph": 14.1,
                "direction_deg": 156
              },
              "surface_80m": {
                "speed_mph": 27.5,
                "direction_deg": 174
              }
            }
          }
        },
        {
          "forecast_hour": 9,
          "valid_time_utc": "2026-12-11T10:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 36.9,
                "direction_deg": 175
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 27,
                "direction_deg": 190
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 21.1,
                "direction_deg": 213
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 25.1,
                "direction_deg": 238
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 29.6,
                "direction_deg": 250
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 33.3,
                "direction_deg": 254
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 36.4,
                "direction_deg": 254
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 38.8,
                "direction_deg": 252
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 44.8,
                "direction_deg": 247
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 53.1,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 60.9,
                "direction_deg": 243
              },
              "surface_10m": {
                "speed_mph": 9.3,
                "direction_deg": 163
              },
              "surface_80m": {
                "speed_mph": 28,
                "direction_deg": 175
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 27.5,
                "direction_deg": 188
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 31.8,
                "direction_deg": 214
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 29.8,
                "direction_deg": 226
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 29.4,
                "direction_deg": 241
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 31.8,
                "direction_deg": 249
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 35.6,
                "direction_deg": 252
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 42.6,
                "direction_deg": 250
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 49.2,
                "direction_deg": 246
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 57.1,
                "direction_deg": 245
              },
              "surface_10m": {
                "speed_mph": 12.7,
                "direction_deg": 145
              },
              "surface_80m": {
                "speed_mph": 24.5,
                "direction_deg": 168
              }
            }
          }
        },
        {
          "forecast_hour": 10,
          "valid_time_utc": "2026-12-11T11:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 35.2,
                "direction_deg": 173
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 25,
                "direction_deg": 185
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 21.2,
                "direction_deg": 211
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 26.8,
                "direction_deg": 242
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 32.9,
                "direction_deg": 256
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 38.3,
                "direction_deg": 262
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 41.6,
                "direction_deg": 263
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 43.3,
                "direction_deg": 261
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 47.8,
                "direction_deg": 252
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 56,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 64.3,
                "direction_deg": 241
              },
              "surface_10m": {
                "speed_mph": 12.3,
                "direction_deg": 178
              },
              "surface_80m": {
                "speed_mph": 27.9,
                "direction_deg": 177
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 27.2,
                "direction_deg": 193
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 28.8,
                "direction_deg": 216
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 27.1,
                "direction_deg": 233
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 31,
                "direction_deg": 249
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 36.6,
                "direction_deg": 256
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 41,
                "direction_deg": 258
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 46.1,
                "direction_deg": 255
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 51.6,
                "direction_deg": 247
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 58.6,
                "direction_deg": 243
              },
              "surface_10m": {
                "speed_mph": 12.9,
                "direction_deg": 152
              },
              "surface_80m": {
                "speed_mph": 24.7,
                "direction_deg": 172
              }
            }
          }
        },
        {
          "forecast_hour": 11,
          "valid_time_utc": "2026-12-11T12:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 31,
                "direction_deg": 176
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 21.8,
                "direction_deg": 191
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 21.2,
                "direction_deg": 229
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 28.8,
                "direction_deg": 255
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 36.1,
                "direction_deg": 266
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 40.6,
                "direction_deg": 270
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 42.9,
                "direction_deg": 269
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 44.6,
                "direction_deg": 265
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 50.1,
                "direction_deg": 252
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 59.3,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 68,
                "direction_deg": 241
              },
              "surface_10m": {
                "speed_mph": 10.5,
                "direction_deg": 178
              },
              "surface_80m": {
                "speed_mph": 26.7,
                "direction_deg": 178
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 25.1,
                "direction_deg": 207
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 23.7,
                "direction_deg": 230
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 26.3,
                "direction_deg": 253
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 32.1,
                "direction_deg": 264
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 37.8,
                "direction_deg": 266
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 41,
                "direction_deg": 264
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 46.5,
                "direction_deg": 253
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 53.5,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 61.6,
                "direction_deg": 241
              },
              "surface_10m": {
                "speed_mph": 11.5,
                "direction_deg": 163
              },
              "surface_80m": {
                "speed_mph": 21.6,
                "direction_deg": 188
              }
            }
          }
        },
        {
          "forecast_hour": 12,
          "valid_time_utc": "2026-12-11T13:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 26.7,
                "direction_deg": 177
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 16.8,
                "direction_deg": 190
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 14.6,
                "direction_deg": 226
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 19.7,
                "direction_deg": 256
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 24.4,
                "direction_deg": 263
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 28.2,
                "direction_deg": 262
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 32.4,
                "direction_deg": 257
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 35.5,
                "direction_deg": 257
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 45,
                "direction_deg": 254
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 56.8,
                "direction_deg": 243
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 67.9,
                "direction_deg": 241
              },
              "surface_10m": {
                "speed_mph": 8,
                "direction_deg": 174
              },
              "surface_80m": {
                "speed_mph": 24.5,
                "direction_deg": 179
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 21.5,
                "direction_deg": 211
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 19.9,
                "direction_deg": 226
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 20.3,
                "direction_deg": 244
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 24.6,
                "direction_deg": 255
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 31.2,
                "direction_deg": 262
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 37,
                "direction_deg": 265
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 44.2,
                "direction_deg": 255
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 53.2,
                "direction_deg": 242
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 62.8,
                "direction_deg": 239
              },
              "surface_10m": {
                "speed_mph": 9.6,
                "direction_deg": 162
              },
              "surface_80m": {
                "speed_mph": 18.6,
                "direction_deg": 195
              }
            }
          }
        },
        {
          "forecast_hour": 13,
          "valid_time_utc": "2026-12-11T14:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 13.6,
                "direction_deg": 209
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 13.2,
                "direction_deg": 264
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 27.2,
                "direction_deg": 275
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 33.1,
                "direction_deg": 277
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 33.5,
                "direction_deg": 278
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 33.1,
                "direction_deg": 277
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 34.6,
                "direction_deg": 273
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 35.2,
                "direction_deg": 265
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 36.8,
                "direction_deg": 241
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 48.9,
                "direction_deg": 238
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 66,
                "direction_deg": 246
              },
              "surface_10m": {
                "speed_mph": 6.6,
                "direction_deg": 243
              },
              "surface_80m": {
                "speed_mph": 16.2,
                "direction_deg": 211
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 19.1,
                "direction_deg": 224
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 20.2,
                "direction_deg": 252
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 24.3,
                "direction_deg": 271
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 29.6,
                "direction_deg": 279
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 33.3,
                "direction_deg": 280
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 34.7,
                "direction_deg": 275
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 40,
                "direction_deg": 245
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 49.4,
                "direction_deg": 233
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 60.4,
                "direction_deg": 239
              },
              "surface_10m": {
                "speed_mph": 10.1,
                "direction_deg": 190
              },
              "surface_80m": {
                "speed_mph": 18.4,
                "direction_deg": 212
              }
            }
          }
        },
        {
          "forecast_hour": 14,
          "valid_time_utc": "2026-12-11T15:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 12.1,
                "direction_deg": 321
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 13.4,
                "direction_deg": 293
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 18.3,
                "direction_deg": 274
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 25.2,
                "direction_deg": 278
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 28.5,
                "direction_deg": 283
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 24.4,
                "direction_deg": 281
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 23.3,
                "direction_deg": 276
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 27.6,
                "direction_deg": 262
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 36.5,
                "direction_deg": 238
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 49.6,
                "direction_deg": 241
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 66.7,
                "direction_deg": 247
              },
              "surface_10m": {
                "speed_mph": 4.6,
                "direction_deg": 276
              },
              "surface_80m": {
                "speed_mph": 11,
                "direction_deg": 345
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 17.9,
                "direction_deg": 270
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 22.7,
                "direction_deg": 268
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 25.5,
                "direction_deg": 266
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 28.4,
                "direction_deg": 262
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 29.9,
                "direction_deg": 259
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 30.5,
                "direction_deg": 256
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 32.3,
                "direction_deg": 239
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 44.4,
                "direction_deg": 234
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 64.1,
                "direction_deg": 247
              },
              "surface_10m": {
                "speed_mph": 10.1,
                "direction_deg": 283
              },
              "surface_80m": {
                "speed_mph": 14.1,
                "direction_deg": 276
              }
            }
          }
        },
        {
          "forecast_hour": 15,
          "valid_time_utc": "2026-12-11T16:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 14.5,
                "direction_deg": 313
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 20.4,
                "direction_deg": 297
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 22.4,
                "direction_deg": 301
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 19.6,
                "direction_deg": 297
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 22.3,
                "direction_deg": 283
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 23.2,
                "direction_deg": 273
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 29.9,
                "direction_deg": 257
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 37.3,
                "direction_deg": 249
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 46,
                "direction_deg": 242
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 59.2,
                "direction_deg": 244
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 72.3,
                "direction_deg": 247
              },
              "surface_10m": {
                "speed_mph": 6.1,
                "direction_deg": 337
              },
              "surface_80m": {
                "speed_mph": 12.2,
                "direction_deg": 346
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 15.1,
                "direction_deg": 291
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 25.9,
                "direction_deg": 288
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 26.6,
                "direction_deg": 287
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 22.7,
                "direction_deg": 279
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 19.9,
                "direction_deg": 267
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 22.9,
                "direction_deg": 260
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 38.7,
                "direction_deg": 243
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 49.1,
                "direction_deg": 242
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 67.7,
                "direction_deg": 247
              },
              "surface_10m": {
                "speed_mph": 7,
                "direction_deg": 321
              },
              "surface_80m": {
                "speed_mph": 10.7,
                "direction_deg": 299
              }
            }
          }
        },
        {
          "forecast_hour": 16,
          "valid_time_utc": "2026-12-11T17:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 15.2,
                "direction_deg": 312
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 18.7,
                "direction_deg": 303
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 22.1,
                "direction_deg": 297
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 24.4,
                "direction_deg": 293
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 30.2,
                "direction_deg": 284
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 37,
                "direction_deg": 278
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 36,
                "direction_deg": 274
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 35.4,
                "direction_deg": 267
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 47.4,
                "direction_deg": 253
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 61.9,
                "direction_deg": 246
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 72.4,
                "direction_deg": 247
              },
              "surface_10m": {
                "speed_mph": 9.3,
                "direction_deg": 322
              },
              "surface_80m": {
                "speed_mph": 12,
                "direction_deg": 319
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 14.9,
                "direction_deg": 345
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 14.2,
                "direction_deg": 325
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 15.2,
                "direction_deg": 306
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 18.1,
                "direction_deg": 292
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 24,
                "direction_deg": 276
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 31.8,
                "direction_deg": 264
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 44.6,
                "direction_deg": 249
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 50,
                "direction_deg": 240
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 68.2,
                "direction_deg": 247
              },
              "surface_10m": {
                "speed_mph": 8.6,
                "direction_deg": 350
              },
              "surface_80m": {
                "speed_mph": 14,
                "direction_deg": 347
              }
            }
          }
        },
        {
          "forecast_hour": 17,
          "valid_time_utc": "2026-12-11T18:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 19,
                "direction_deg": 347
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 14.5,
                "direction_deg": 349
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 12.5,
                "direction_deg": 347
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 13.5,
                "direction_deg": 324
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 21.3,
                "direction_deg": 288
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 31.7,
                "direction_deg": 272
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 37.2,
                "direction_deg": 267
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 41,
                "direction_deg": 261
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 53.5,
                "direction_deg": 249
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 66.3,
                "direction_deg": 247
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 76.6,
                "direction_deg": 252
              },
              "surface_10m": {
                "speed_mph": 12.9,
                "direction_deg": 344
              },
              "surface_80m": {
                "speed_mph": 18.2,
                "direction_deg": 346
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 11.5,
                "direction_deg": 300
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 13.6,
                "direction_deg": 298
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 16.8,
                "direction_deg": 287
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 22.8,
                "direction_deg": 272
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 29.1,
                "direction_deg": 261
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 36.7,
                "direction_deg": 252
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 46.4,
                "direction_deg": 238
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 56.5,
                "direction_deg": 240
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 71.5,
                "direction_deg": 249
              },
              "surface_10m": {
                "speed_mph": 8.3,
                "direction_deg": 296
              },
              "surface_80m": {
                "speed_mph": 10.8,
                "direction_deg": 300
              }
            }
          }
        },
        {
          "forecast_hour": 18,
          "valid_time_utc": "2026-12-11T19:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 20.7,
                "direction_deg": 347
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 20.8,
                "direction_deg": 349
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 19.7,
                "direction_deg": 349
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 16.4,
                "direction_deg": 331
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 16.6,
                "direction_deg": 301
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 20.9,
                "direction_deg": 280
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 30.8,
                "direction_deg": 269
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 37.7,
                "direction_deg": 264
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 53.5,
                "direction_deg": 253
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 68.1,
                "direction_deg": 250
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 78.3,
                "direction_deg": 253
              },
              "surface_10m": {
                "speed_mph": 13.2,
                "direction_deg": 344
              },
              "surface_80m": {
                "speed_mph": 18.9,
                "direction_deg": 346
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 15.6,
                "direction_deg": 300
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 14.3,
                "direction_deg": 299
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 15.5,
                "direction_deg": 284
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 21.8,
                "direction_deg": 266
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 30.7,
                "direction_deg": 256
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 39.8,
                "direction_deg": 249
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 55,
                "direction_deg": 240
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 62.6,
                "direction_deg": 239
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 71.7,
                "direction_deg": 247
              },
              "surface_10m": {
                "speed_mph": 12,
                "direction_deg": 295
              },
              "surface_80m": {
                "speed_mph": 15.3,
                "direction_deg": 299
              }
            }
          }
        }
      ]
    },
    "extended_forecast": {
      "model": "HRRR",
      "run_time_utc": "2026-12-11T00:00:00+00:00",
      "anchor_run_time_utc": "2026-12-11T01:00:00+00:00",
      "generated_at_utc": "2026-12-11T02:39:16.101635+00:00",
      "coverage_start_utc": "2026-12-11T20:00:00+00:00",
      "coverage_end_utc": "2026-12-12T03:00:00+00:00",
      "coverage_valid_times_utc": [
        "2026-12-11T20:00:00+00:00",
        "2026-12-11T21:00:00+00:00",
        "2026-12-11T22:00:00+00:00",
        "2026-12-11T23:00:00+00:00",
        "2026-12-12T00:00:00+00:00",
        "2026-12-12T01:00:00+00:00",
        "2026-12-12T02:00:00+00:00",
        "2026-12-12T03:00:00+00:00"
      ],
      "forecast_hours": [
        20,
        21,
        22,
        23,
        24,
        25,
        26,
        27
      ],
      "hourly_forecast": [
        {
          "forecast_hour": 20,
          "valid_time_utc": "2026-12-11T20:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 16.9,
                "direction_deg": 328
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 16.7,
                "direction_deg": 324
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 14.8,
                "direction_deg": 316
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 13.3,
                "direction_deg": 309
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 12.3,
                "direction_deg": 300
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 12.1,
                "direction_deg": 293
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 15.2,
                "direction_deg": 277
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 31.1,
                "direction_deg": 262
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 50.7,
                "direction_deg": 262
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 66.3,
                "direction_deg": 257
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 79.1,
                "direction_deg": 253
              },
              "surface_10m": {
                "speed_mph": 11.4,
                "direction_deg": 330
              },
              "surface_80m": {
                "speed_mph": 15.6,
                "direction_deg": 330
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 14.3,
                "direction_deg": 302
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 14.6,
                "direction_deg": 302
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 15.5,
                "direction_deg": 291
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 21.4,
                "direction_deg": 275
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 33.5,
                "direction_deg": 264
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 46.5,
                "direction_deg": 257
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 61.4,
                "direction_deg": 246
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 67,
                "direction_deg": 242
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 73.8,
                "direction_deg": 248
              },
              "surface_10m": {
                "speed_mph": 10.5,
                "direction_deg": 296
              },
              "surface_80m": {
                "speed_mph": 13.5,
                "direction_deg": 300
              }
            }
          },
          "lead_hours_from_short_run": 19
        },
        {
          "forecast_hour": 21,
          "valid_time_utc": "2026-12-11T21:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 13.3,
                "direction_deg": 313
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 16.5,
                "direction_deg": 313
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 19.2,
                "direction_deg": 313
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 20.5,
                "direction_deg": 312
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 22.1,
                "direction_deg": 305
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 24.2,
                "direction_deg": 295
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 23.1,
                "direction_deg": 281
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 25.1,
                "direction_deg": 266
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 38.5,
                "direction_deg": 262
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 54.1,
                "direction_deg": 262
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 74.6,
                "direction_deg": 259
              },
              "surface_10m": {
                "speed_mph": 9.3,
                "direction_deg": 314
              },
              "surface_80m": {
                "speed_mph": 11.9,
                "direction_deg": 313
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 17.2,
                "direction_deg": 319
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 16.6,
                "direction_deg": 314
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 14,
                "direction_deg": 302
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 17.3,
                "direction_deg": 277
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 30,
                "direction_deg": 264
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 41.6,
                "direction_deg": 260
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 53.9,
                "direction_deg": 253
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 62.7,
                "direction_deg": 249
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 70.5,
                "direction_deg": 249
              },
              "surface_10m": {
                "speed_mph": 12.3,
                "direction_deg": 314
              },
              "surface_80m": {
                "speed_mph": 16.5,
                "direction_deg": 318
              }
            }
          },
          "lead_hours_from_short_run": 20
        },
        {
          "forecast_hour": 22,
          "valid_time_utc": "2026-12-11T22:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 14.6,
                "direction_deg": 301
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 16.3,
                "direction_deg": 308
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 18.1,
                "direction_deg": 314
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 19.2,
                "direction_deg": 318
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 21.1,
                "direction_deg": 317
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 26.9,
                "direction_deg": 307
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 34.5,
                "direction_deg": 294
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 38.8,
                "direction_deg": 278
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 32.5,
                "direction_deg": 261
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 48.2,
                "direction_deg": 262
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 70.3,
                "direction_deg": 261
              },
              "surface_10m": {
                "speed_mph": 10.4,
                "direction_deg": 296
              },
              "surface_80m": {
                "speed_mph": 13.4,
                "direction_deg": 298
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 15.1,
                "direction_deg": 319
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 17.9,
                "direction_deg": 317
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 21,
                "direction_deg": 307
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 23.3,
                "direction_deg": 292
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 25.4,
                "direction_deg": 276
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 29.7,
                "direction_deg": 264
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 46.5,
                "direction_deg": 257
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 60.8,
                "direction_deg": 256
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 72.8,
                "direction_deg": 257
              },
              "surface_10m": {
                "speed_mph": 11.1,
                "direction_deg": 314
              },
              "surface_80m": {
                "speed_mph": 14,
                "direction_deg": 317
              }
            }
          },
          "lead_hours_from_short_run": 21
        },
        {
          "forecast_hour": 23,
          "valid_time_utc": "2026-12-11T23:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 10.6,
                "direction_deg": 310
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 11.9,
                "direction_deg": 314
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 15.5,
                "direction_deg": 314
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 19,
                "direction_deg": 308
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 22.9,
                "direction_deg": 303
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 29.3,
                "direction_deg": 300
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 35.6,
                "direction_deg": 293
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 38,
                "direction_deg": 284
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 47.1,
                "direction_deg": 268
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 58.4,
                "direction_deg": 264
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 69.6,
                "direction_deg": 263
              },
              "surface_10m": {
                "speed_mph": 7.7,
                "direction_deg": 308
              },
              "surface_80m": {
                "speed_mph": 9.7,
                "direction_deg": 309
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 12.6,
                "direction_deg": 314
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 15.3,
                "direction_deg": 319
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 19.6,
                "direction_deg": 317
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 25.5,
                "direction_deg": 305
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 30.1,
                "direction_deg": 291
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 32.1,
                "direction_deg": 278
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 36.3,
                "direction_deg": 265
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 50.4,
                "direction_deg": 263
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 68.3,
                "direction_deg": 262
              },
              "surface_10m": {
                "speed_mph": 9.3,
                "direction_deg": 308
              },
              "surface_80m": {
                "speed_mph": 11.4,
                "direction_deg": 311
              }
            }
          },
          "lead_hours_from_short_run": 22
        },
        {
          "forecast_hour": 24,
          "valid_time_utc": "2026-12-12T00:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 8.2,
                "direction_deg": 296
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 11.8,
                "direction_deg": 306
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 18.8,
                "direction_deg": 305
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 21.3,
                "direction_deg": 304
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 21.9,
                "direction_deg": 304
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 23.5,
                "direction_deg": 304
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 27.2,
                "direction_deg": 302
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 32.1,
                "direction_deg": 296
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 42.2,
                "direction_deg": 284
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 55.1,
                "direction_deg": 274
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 68,
                "direction_deg": 269
              },
              "surface_10m": {
                "speed_mph": 5.6,
                "direction_deg": 287
              },
              "surface_80m": {
                "speed_mph": 7.2,
                "direction_deg": 291
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 8.5,
                "direction_deg": 304
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 12,
                "direction_deg": 310
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 16.5,
                "direction_deg": 310
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 21.5,
                "direction_deg": 305
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 27.7,
                "direction_deg": 299
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 34.9,
                "direction_deg": 289
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 48.1,
                "direction_deg": 274
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 57.2,
                "direction_deg": 269
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 68.7,
                "direction_deg": 267
              },
              "surface_10m": {
                "speed_mph": 5.1,
                "direction_deg": 291
              },
              "surface_80m": {
                "speed_mph": 7.2,
                "direction_deg": 299
              }
            }
          },
          "lead_hours_from_short_run": 23
        },
        {
          "forecast_hour": 25,
          "valid_time_utc": "2026-12-12T01:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 16,
                "direction_deg": 301
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 20.7,
                "direction_deg": 308
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 20.3,
                "direction_deg": 310
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 20,
                "direction_deg": 312
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 19.9,
                "direction_deg": 312
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 21.2,
                "direction_deg": 310
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 25.2,
                "direction_deg": 306
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 28,
                "direction_deg": 302
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 34.8,
                "direction_deg": 295
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 48.8,
                "direction_deg": 285
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 64.4,
                "direction_deg": 278
              },
              "surface_10m": {
                "speed_mph": 3.3,
                "direction_deg": 230
              },
              "surface_80m": {
                "speed_mph": 5.9,
                "direction_deg": 266
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 10.5,
                "direction_deg": 307
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 17.5,
                "direction_deg": 303
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 20.7,
                "direction_deg": 303
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 22.7,
                "direction_deg": 305
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 25.6,
                "direction_deg": 305
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 29.4,
                "direction_deg": 302
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 38.8,
                "direction_deg": 290
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 52.6,
                "direction_deg": 278
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 67.4,
                "direction_deg": 273
              },
              "surface_10m": {
                "speed_mph": 6,
                "direction_deg": 302
              },
              "surface_80m": {
                "speed_mph": 8,
                "direction_deg": 304
              }
            }
          },
          "lead_hours_from_short_run": 24
        },
        {
          "forecast_hour": 26,
          "valid_time_utc": "2026-12-12T02:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 19.8,
                "direction_deg": 301
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 20.8,
                "direction_deg": 302
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 20.4,
                "direction_deg": 308
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 20,
                "direction_deg": 312
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 20.5,
                "direction_deg": 314
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 21.7,
                "direction_deg": 313
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 23.9,
                "direction_deg": 310
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 25.3,
                "direction_deg": 306
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 30.1,
                "direction_deg": 305
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 41.9,
                "direction_deg": 297
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 57.4,
                "direction_deg": 288
              },
              "surface_10m": {
                "speed_mph": 5.7,
                "direction_deg": 280
              },
              "surface_80m": {
                "speed_mph": 15.6,
                "direction_deg": 297
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 17.3,
                "direction_deg": 302
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 20.2,
                "direction_deg": 305
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 21.5,
                "direction_deg": 308
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 22.1,
                "direction_deg": 310
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 22.9,
                "direction_deg": 312
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 24.8,
                "direction_deg": 311
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 33.2,
                "direction_deg": 300
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 46.4,
                "direction_deg": 288
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 61.7,
                "direction_deg": 281
              },
              "surface_10m": {
                "speed_mph": 11.1,
                "direction_deg": 295
              },
              "surface_80m": {
                "speed_mph": 15.3,
                "direction_deg": 299
              }
            }
          },
          "lead_hours_from_short_run": 25
        },
        {
          "forecast_hour": 27,
          "valid_time_utc": "2026-12-12T03:00:00+00:00",
          "locations": {
            "KSLC": {
              "5000ft_msl": {
                "altitude_ft": 5000,
                "speed_mph": 19.2,
                "direction_deg": 308
              },
              "6000ft_msl": {
                "altitude_ft": 6000,
                "speed_mph": 20,
                "direction_deg": 309
              },
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 19.8,
                "direction_deg": 315
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 19.6,
                "direction_deg": 320
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 20.2,
                "direction_deg": 319
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 21.7,
                "direction_deg": 315
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 23.5,
                "direction_deg": 313
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 24.8,
                "direction_deg": 309
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 27.9,
                "direction_deg": 304
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 36.7,
                "direction_deg": 300
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 52.6,
                "direction_deg": 290
              },
              "surface_10m": {
                "speed_mph": 4.6,
                "direction_deg": 291
              },
              "surface_80m": {
                "speed_mph": 15.7,
                "direction_deg": 306
              }
            },
            "MNTN": {
              "7000ft_msl": {
                "altitude_ft": 7000,
                "speed_mph": 17.5,
                "direction_deg": 304
              },
              "8000ft_msl": {
                "altitude_ft": 8000,
                "speed_mph": 20.2,
                "direction_deg": 306
              },
              "9000ft_msl": {
                "altitude_ft": 9000,
                "speed_mph": 21,
                "direction_deg": 309
              },
              "10000ft_msl": {
                "altitude_ft": 10000,
                "speed_mph": 21.7,
                "direction_deg": 313
              },
              "11000ft_msl": {
                "altitude_ft": 11000,
                "speed_mph": 22.5,
                "direction_deg": 314
              },
              "12000ft_msl": {
                "altitude_ft": 12000,
                "speed_mph": 24.1,
                "direction_deg": 315
              },
              "14000ft_msl": {
                "altitude_ft": 14000,
                "speed_mph": 29.9,
                "direction_deg": 309
              },
              "16000ft_msl": {
                "altitude_ft": 16000,
                "speed_mph": 40.3,
                "direction_deg": 296
              },
              "18000ft_msl": {
                "altitude_ft": 18000,
                "speed_mph": 56.9,
                "direction_deg": 286
              },
              "surface_10m": {
                "speed_mph": 10.9,
                "direction_deg": 300
              },
              "surface_80m": {
                "speed_mph": 15.2,
                "direction_deg": 302
              }
            }
          },
          "lead_hours_from_short_run": 26
        }
      ]
    },
    "refresh": {
      "short_forecast_stale": true,
      "refresh_requested": true,
      "extended_forecast_available": true
    }
  },
  "windMapScreenshotMetadata": {
    "kind": "storage#object",
    "id": "wasatch-wind-static/wind-map-save.png/1796958026956885",
    "selfLink": "https://www.googleapis.com/storage/v1/b/wasatch-wind-static/o/wind-map-save.png",
    "mediaLink": "https://storage.googleapis.com/download/storage/v1/b/wasatch-wind-static/o/wind-map-save.png?generation=1796958026956885&alt=media",
    "name": "wind-map-save.png",
    "bucket": "wasatch-wind-static",
    "generation": "1796958026956885",
    "metageneration": "2",
    "contentType": "image/png",
    "storageClass": "STANDARD",
    "size": "867145",
    "md5Hash": "O746yEWRZlEO/TLtoyI2iw==",
    "crc32c": "d693Fg==",
    "etag": "CNWA/qauypgDEAI=",
    "timeCreated": "2026-12-11T03:00:26.970Z",
    "updated": "2026-12-11T03:00:27.187Z",
    "timeStorageClassUpdated": "2026-12-11T03:00:26.970Z",
    "timeFinalized": "2026-12-11T03:00:26.970Z"
  },
  "sounding": {
    "date": "2026-12-10",
    "observations": [
      {
        "Altitude_ft": 4229,
        "Temp_c": 2.9,
        "Dewpoint_c": -1.1,
        "Wind_Direction": 137,
        "Wind_Speed_kt": 1.9
      },
      {
        "Altitude_ft": 4255,
        "Temp_c": 2.8,
        "Dewpoint_c": -1.3,
        "Wind_Direction": 161,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 4285,
        "Temp_c": 2.8,
        "Dewpoint_c": -1.5,
        "Wind_Direction": 161,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 4304,
        "Temp_c": 2.7,
        "Dewpoint_c": -1.8,
        "Wind_Direction": 161,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 4321,
        "Temp_c": 2.6,
        "Dewpoint_c": -2,
        "Wind_Direction": 162,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 4337,
        "Temp_c": 2.6,
        "Dewpoint_c": -2.2,
        "Wind_Direction": 162,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 4354,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.5,
        "Wind_Direction": 162,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 4367,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 164,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 4383,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 165,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 4400,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 4416,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 9.1
      },
      {
        "Altitude_ft": 4436,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 170,
        "Wind_Speed_kt": 9.1
      },
      {
        "Altitude_ft": 4452,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 172,
        "Wind_Speed_kt": 9.3
      },
      {
        "Altitude_ft": 4469,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 173,
        "Wind_Speed_kt": 9.3
      },
      {
        "Altitude_ft": 4485,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 174,
        "Wind_Speed_kt": 9.5
      },
      {
        "Altitude_ft": 4505,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 176,
        "Wind_Speed_kt": 9.7
      },
      {
        "Altitude_ft": 4524,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 177,
        "Wind_Speed_kt": 9.9
      },
      {
        "Altitude_ft": 4547,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 178,
        "Wind_Speed_kt": 10.1
      },
      {
        "Altitude_ft": 4570,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 179,
        "Wind_Speed_kt": 10.3
      },
      {
        "Altitude_ft": 4600,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 181,
        "Wind_Speed_kt": 10.5
      },
      {
        "Altitude_ft": 4610,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 181,
        "Wind_Speed_kt": 10.7
      },
      {
        "Altitude_ft": 4629,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 182,
        "Wind_Speed_kt": 10.9
      },
      {
        "Altitude_ft": 4649,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 183,
        "Wind_Speed_kt": 11.1
      },
      {
        "Altitude_ft": 4669,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 184,
        "Wind_Speed_kt": 11.3
      },
      {
        "Altitude_ft": 4688,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 184,
        "Wind_Speed_kt": 11.7
      },
      {
        "Altitude_ft": 4708,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 185,
        "Wind_Speed_kt": 11.9
      },
      {
        "Altitude_ft": 4724,
        "Temp_c": 2.3,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.1
      },
      {
        "Altitude_ft": 4741,
        "Temp_c": 2.3,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 12.2
      },
      {
        "Altitude_ft": 4760,
        "Temp_c": 2.3,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 12.4
      },
      {
        "Altitude_ft": 4777,
        "Temp_c": 2.3,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 12.4
      },
      {
        "Altitude_ft": 4793,
        "Temp_c": 2.3,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.4
      },
      {
        "Altitude_ft": 4813,
        "Temp_c": 2.3,
        "Dewpoint_c": -2.9,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4829,
        "Temp_c": 2.3,
        "Dewpoint_c": -2.9,
        "Wind_Direction": 185,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4843,
        "Temp_c": 2.2,
        "Dewpoint_c": -2.9,
        "Wind_Direction": 185,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4862,
        "Temp_c": 2.4,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 184,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4875,
        "Temp_c": 2.5,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 184,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4892,
        "Temp_c": 2.6,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 183,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4908,
        "Temp_c": 2.7,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 182,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4921,
        "Temp_c": 2.8,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 182,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4941,
        "Temp_c": 2.9,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 181,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 4954,
        "Temp_c": 3,
        "Dewpoint_c": -2.5,
        "Wind_Direction": 181,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 4970,
        "Temp_c": 3.1,
        "Dewpoint_c": -2.5,
        "Wind_Direction": 180,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 4987,
        "Temp_c": 3.2,
        "Dewpoint_c": -2.4,
        "Wind_Direction": 180,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 5003,
        "Temp_c": 3.3,
        "Dewpoint_c": -2.4,
        "Wind_Direction": 179,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 5020,
        "Temp_c": 3.4,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 179,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 5036,
        "Temp_c": 3.5,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 178,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 5052,
        "Temp_c": 3.6,
        "Dewpoint_c": -2.2,
        "Wind_Direction": 178,
        "Wind_Speed_kt": 13
      },
      {
        "Altitude_ft": 5069,
        "Temp_c": 3.6,
        "Dewpoint_c": -2.2,
        "Wind_Direction": 177,
        "Wind_Speed_kt": 13
      },
      {
        "Altitude_ft": 5085,
        "Temp_c": 3.7,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 176,
        "Wind_Speed_kt": 13.2
      },
      {
        "Altitude_ft": 5102,
        "Temp_c": 3.7,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 175,
        "Wind_Speed_kt": 13.2
      },
      {
        "Altitude_ft": 5115,
        "Temp_c": 3.8,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 175,
        "Wind_Speed_kt": 13.4
      },
      {
        "Altitude_ft": 5131,
        "Temp_c": 3.8,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 174,
        "Wind_Speed_kt": 13.4
      },
      {
        "Altitude_ft": 5148,
        "Temp_c": 3.8,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 173,
        "Wind_Speed_kt": 13.6
      },
      {
        "Altitude_ft": 5167,
        "Temp_c": 3.9,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 173,
        "Wind_Speed_kt": 13.6
      },
      {
        "Altitude_ft": 5184,
        "Temp_c": 3.9,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 172,
        "Wind_Speed_kt": 13.8
      },
      {
        "Altitude_ft": 5200,
        "Temp_c": 4,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 171,
        "Wind_Speed_kt": 13.8
      },
      {
        "Altitude_ft": 5217,
        "Temp_c": 4,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 171,
        "Wind_Speed_kt": 14
      },
      {
        "Altitude_ft": 5233,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 170,
        "Wind_Speed_kt": 14
      },
      {
        "Altitude_ft": 5253,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.3,
        "Wind_Direction": 170,
        "Wind_Speed_kt": 14.2
      },
      {
        "Altitude_ft": 5276,
        "Temp_c": 4.2,
        "Dewpoint_c": -2.4,
        "Wind_Direction": 169,
        "Wind_Speed_kt": 14.2
      },
      {
        "Altitude_ft": 5285,
        "Temp_c": 4.2,
        "Dewpoint_c": -2.4,
        "Wind_Direction": 169,
        "Wind_Speed_kt": 14.4
      },
      {
        "Altitude_ft": 5315,
        "Temp_c": 4.2,
        "Dewpoint_c": -2.4,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 14.6
      },
      {
        "Altitude_ft": 5335,
        "Temp_c": 4.2,
        "Dewpoint_c": -2.5,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 14.6
      },
      {
        "Altitude_ft": 5354,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.5,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 14.8
      },
      {
        "Altitude_ft": 5377,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 166,
        "Wind_Speed_kt": 14.8
      },
      {
        "Altitude_ft": 5397,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.6,
        "Wind_Direction": 166,
        "Wind_Speed_kt": 15
      },
      {
        "Altitude_ft": 5417,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.7,
        "Wind_Direction": 166,
        "Wind_Speed_kt": 15
      },
      {
        "Altitude_ft": 5440,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 166,
        "Wind_Speed_kt": 15
      },
      {
        "Altitude_ft": 5459,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.8,
        "Wind_Direction": 166,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 5482,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.9,
        "Wind_Direction": 166,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 5502,
        "Temp_c": 4.1,
        "Dewpoint_c": -2.9,
        "Wind_Direction": 166,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 5522,
        "Temp_c": 4,
        "Dewpoint_c": -3,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 5538,
        "Temp_c": 4,
        "Dewpoint_c": -3,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 5554,
        "Temp_c": 4,
        "Dewpoint_c": -3.1,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 5571,
        "Temp_c": 4,
        "Dewpoint_c": -3.1,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 5587,
        "Temp_c": 4,
        "Dewpoint_c": -3.1,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 5604,
        "Temp_c": 3.9,
        "Dewpoint_c": -3.2,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 5623,
        "Temp_c": 3.9,
        "Dewpoint_c": -3.2,
        "Wind_Direction": 167,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 5640,
        "Temp_c": 3.9,
        "Dewpoint_c": -3.3,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 5659,
        "Temp_c": 3.8,
        "Dewpoint_c": -3.3,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 5676,
        "Temp_c": 3.8,
        "Dewpoint_c": -3.3,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 5696,
        "Temp_c": 3.8,
        "Dewpoint_c": -3.4,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 5712,
        "Temp_c": 3.8,
        "Dewpoint_c": -3.4,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 5732,
        "Temp_c": 3.7,
        "Dewpoint_c": -3.4,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 5748,
        "Temp_c": 3.7,
        "Dewpoint_c": -3.5,
        "Wind_Direction": 168,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 5764,
        "Temp_c": 3.7,
        "Dewpoint_c": -3.5,
        "Wind_Direction": 169,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 5784,
        "Temp_c": 3.6,
        "Dewpoint_c": -3.5,
        "Wind_Direction": 169,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 5801,
        "Temp_c": 3.6,
        "Dewpoint_c": -3.6,
        "Wind_Direction": 169,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 5817,
        "Temp_c": 3.6,
        "Dewpoint_c": -3.6,
        "Wind_Direction": 170,
        "Wind_Speed_kt": 15.9
      },
      {
        "Altitude_ft": 5833,
        "Temp_c": 3.6,
        "Dewpoint_c": -3.6,
        "Wind_Direction": 170,
        "Wind_Speed_kt": 15.9
      },
      {
        "Altitude_ft": 5850,
        "Temp_c": 3.5,
        "Dewpoint_c": -3.6,
        "Wind_Direction": 170,
        "Wind_Speed_kt": 15.9
      },
      {
        "Altitude_ft": 5869,
        "Temp_c": 3.5,
        "Dewpoint_c": -3.6,
        "Wind_Direction": 171,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 5886,
        "Temp_c": 3.5,
        "Dewpoint_c": -3.7,
        "Wind_Direction": 171,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 5906,
        "Temp_c": 3.5,
        "Dewpoint_c": -3.7,
        "Wind_Direction": 171,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 5919,
        "Temp_c": 3.4,
        "Dewpoint_c": -3.7,
        "Wind_Direction": 172,
        "Wind_Speed_kt": 16.3
      },
      {
        "Altitude_ft": 5932,
        "Temp_c": 3.4,
        "Dewpoint_c": -3.7,
        "Wind_Direction": 172,
        "Wind_Speed_kt": 16.3
      },
      {
        "Altitude_ft": 5948,
        "Temp_c": 3.4,
        "Dewpoint_c": -3.8,
        "Wind_Direction": 172,
        "Wind_Speed_kt": 16.3
      },
      {
        "Altitude_ft": 5965,
        "Temp_c": 3.4,
        "Dewpoint_c": -3.8,
        "Wind_Direction": 173,
        "Wind_Speed_kt": 16.5
      },
      {
        "Altitude_ft": 5981,
        "Temp_c": 3.4,
        "Dewpoint_c": -3.8,
        "Wind_Direction": 173,
        "Wind_Speed_kt": 16.5
      },
      {
        "Altitude_ft": 5997,
        "Temp_c": 3.3,
        "Dewpoint_c": -3.8,
        "Wind_Direction": 173,
        "Wind_Speed_kt": 16.5
      },
      {
        "Altitude_ft": 6010,
        "Temp_c": 3.3,
        "Dewpoint_c": -3.8,
        "Wind_Direction": 173,
        "Wind_Speed_kt": 16.7
      },
      {
        "Altitude_ft": 6027,
        "Temp_c": 3.3,
        "Dewpoint_c": -3.8,
        "Wind_Direction": 174,
        "Wind_Speed_kt": 16.7
      },
      {
        "Altitude_ft": 6043,
        "Temp_c": 3.3,
        "Dewpoint_c": -3.9,
        "Wind_Direction": 174,
        "Wind_Speed_kt": 16.7
      },
      {
        "Altitude_ft": 6060,
        "Temp_c": 3.2,
        "Dewpoint_c": -3.9,
        "Wind_Direction": 174,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 6076,
        "Temp_c": 3.2,
        "Dewpoint_c": -3.9,
        "Wind_Direction": 175,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 6093,
        "Temp_c": 3.2,
        "Dewpoint_c": -3.9,
        "Wind_Direction": 175,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 6112,
        "Temp_c": 3.2,
        "Dewpoint_c": -3.9,
        "Wind_Direction": 175,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 6132,
        "Temp_c": 3.1,
        "Dewpoint_c": -3.9,
        "Wind_Direction": 176,
        "Wind_Speed_kt": 16.7
      },
      {
        "Altitude_ft": 6152,
        "Temp_c": 3.1,
        "Dewpoint_c": -4,
        "Wind_Direction": 177,
        "Wind_Speed_kt": 16.7
      },
      {
        "Altitude_ft": 6171,
        "Temp_c": 3.1,
        "Dewpoint_c": -4,
        "Wind_Direction": 177,
        "Wind_Speed_kt": 16.5
      },
      {
        "Altitude_ft": 6191,
        "Temp_c": 3.1,
        "Dewpoint_c": -4,
        "Wind_Direction": 178,
        "Wind_Speed_kt": 16.5
      },
      {
        "Altitude_ft": 6211,
        "Temp_c": 3,
        "Dewpoint_c": -4,
        "Wind_Direction": 178,
        "Wind_Speed_kt": 16.3
      },
      {
        "Altitude_ft": 6227,
        "Temp_c": 3,
        "Dewpoint_c": -4,
        "Wind_Direction": 179,
        "Wind_Speed_kt": 16.3
      },
      {
        "Altitude_ft": 6247,
        "Temp_c": 3,
        "Dewpoint_c": -4,
        "Wind_Direction": 179,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 6266,
        "Temp_c": 3,
        "Dewpoint_c": -4.1,
        "Wind_Direction": 180,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 6286,
        "Temp_c": 3,
        "Dewpoint_c": -4.1,
        "Wind_Direction": 181,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 6302,
        "Temp_c": 2.9,
        "Dewpoint_c": -4.1,
        "Wind_Direction": 181,
        "Wind_Speed_kt": 15.9
      },
      {
        "Altitude_ft": 6322,
        "Temp_c": 2.9,
        "Dewpoint_c": -4.1,
        "Wind_Direction": 182,
        "Wind_Speed_kt": 15.9
      },
      {
        "Altitude_ft": 6339,
        "Temp_c": 2.9,
        "Dewpoint_c": -4.2,
        "Wind_Direction": 182,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 6358,
        "Temp_c": 2.9,
        "Dewpoint_c": -4.2,
        "Wind_Direction": 183,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 6375,
        "Temp_c": 2.9,
        "Dewpoint_c": -4.2,
        "Wind_Direction": 184,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 6394,
        "Temp_c": 2.8,
        "Dewpoint_c": -4.3,
        "Wind_Direction": 184,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 6411,
        "Temp_c": 2.8,
        "Dewpoint_c": -4.3,
        "Wind_Direction": 185,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 6430,
        "Temp_c": 2.8,
        "Dewpoint_c": -4.3,
        "Wind_Direction": 185,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 6450,
        "Temp_c": 2.8,
        "Dewpoint_c": -4.4,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 6470,
        "Temp_c": 2.8,
        "Dewpoint_c": -4.4,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 6486,
        "Temp_c": 2.7,
        "Dewpoint_c": -4.4,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 6506,
        "Temp_c": 2.7,
        "Dewpoint_c": -4.5,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 15
      },
      {
        "Altitude_ft": 6526,
        "Temp_c": 2.7,
        "Dewpoint_c": -4.5,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 14.8
      },
      {
        "Altitude_ft": 6542,
        "Temp_c": 2.6,
        "Dewpoint_c": -4.5,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 14.8
      },
      {
        "Altitude_ft": 6562,
        "Temp_c": 2.6,
        "Dewpoint_c": -4.6,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 14.6
      },
      {
        "Altitude_ft": 6578,
        "Temp_c": 2.5,
        "Dewpoint_c": -4.6,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 14.4
      },
      {
        "Altitude_ft": 6598,
        "Temp_c": 2.5,
        "Dewpoint_c": -4.7,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 14.2
      },
      {
        "Altitude_ft": 6617,
        "Temp_c": 2.4,
        "Dewpoint_c": -4.7,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 14
      },
      {
        "Altitude_ft": 6634,
        "Temp_c": 2.4,
        "Dewpoint_c": -4.8,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 14
      },
      {
        "Altitude_ft": 6654,
        "Temp_c": 2.4,
        "Dewpoint_c": -4.8,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 13.8
      },
      {
        "Altitude_ft": 6673,
        "Temp_c": 2.3,
        "Dewpoint_c": -4.8,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 13.6
      },
      {
        "Altitude_ft": 6690,
        "Temp_c": 2.3,
        "Dewpoint_c": -4.9,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 13.4
      },
      {
        "Altitude_ft": 6709,
        "Temp_c": 2.2,
        "Dewpoint_c": -4.9,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 13.4
      },
      {
        "Altitude_ft": 6729,
        "Temp_c": 2.2,
        "Dewpoint_c": -5,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 13.2
      },
      {
        "Altitude_ft": 6745,
        "Temp_c": 2.1,
        "Dewpoint_c": -5,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 13
      },
      {
        "Altitude_ft": 6765,
        "Temp_c": 2.1,
        "Dewpoint_c": -5,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 6785,
        "Temp_c": 2,
        "Dewpoint_c": -5.1,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 6801,
        "Temp_c": 2,
        "Dewpoint_c": -5.1,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 6821,
        "Temp_c": 1.9,
        "Dewpoint_c": -5.1,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.4
      },
      {
        "Altitude_ft": 6837,
        "Temp_c": 1.9,
        "Dewpoint_c": -5.2,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.2
      },
      {
        "Altitude_ft": 6857,
        "Temp_c": 1.9,
        "Dewpoint_c": -5.2,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.1
      },
      {
        "Altitude_ft": 6873,
        "Temp_c": 1.8,
        "Dewpoint_c": -5.2,
        "Wind_Direction": 186,
        "Wind_Speed_kt": 12.1
      },
      {
        "Altitude_ft": 6890,
        "Temp_c": 1.8,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 11.9
      },
      {
        "Altitude_ft": 6913,
        "Temp_c": 1.7,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 11.7
      },
      {
        "Altitude_ft": 6932,
        "Temp_c": 1.7,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 11.5
      },
      {
        "Altitude_ft": 6952,
        "Temp_c": 1.6,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 11.3
      },
      {
        "Altitude_ft": 6972,
        "Temp_c": 1.6,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 187,
        "Wind_Speed_kt": 11.1
      },
      {
        "Altitude_ft": 6991,
        "Temp_c": 1.5,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 188,
        "Wind_Speed_kt": 11.1
      },
      {
        "Altitude_ft": 7014,
        "Temp_c": 1.5,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 188,
        "Wind_Speed_kt": 10.9
      },
      {
        "Altitude_ft": 7034,
        "Temp_c": 1.5,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 188,
        "Wind_Speed_kt": 10.7
      },
      {
        "Altitude_ft": 7054,
        "Temp_c": 1.4,
        "Dewpoint_c": -5.6,
        "Wind_Direction": 188,
        "Wind_Speed_kt": 10.5
      },
      {
        "Altitude_ft": 7077,
        "Temp_c": 1.4,
        "Dewpoint_c": -5.6,
        "Wind_Direction": 189,
        "Wind_Speed_kt": 10.3
      },
      {
        "Altitude_ft": 7096,
        "Temp_c": 1.3,
        "Dewpoint_c": -5.6,
        "Wind_Direction": 189,
        "Wind_Speed_kt": 10.3
      },
      {
        "Altitude_ft": 7119,
        "Temp_c": 1.3,
        "Dewpoint_c": -5.6,
        "Wind_Direction": 189,
        "Wind_Speed_kt": 10.1
      },
      {
        "Altitude_ft": 7139,
        "Temp_c": 1.2,
        "Dewpoint_c": -5.7,
        "Wind_Direction": 189,
        "Wind_Speed_kt": 9.9
      },
      {
        "Altitude_ft": 7159,
        "Temp_c": 1.2,
        "Dewpoint_c": -5.7,
        "Wind_Direction": 190,
        "Wind_Speed_kt": 9.7
      },
      {
        "Altitude_ft": 7178,
        "Temp_c": 1.1,
        "Dewpoint_c": -5.7,
        "Wind_Direction": 190,
        "Wind_Speed_kt": 9.5
      },
      {
        "Altitude_ft": 7198,
        "Temp_c": 1.1,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 190,
        "Wind_Speed_kt": 9.5
      },
      {
        "Altitude_ft": 7221,
        "Temp_c": 1,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 190,
        "Wind_Speed_kt": 9.3
      },
      {
        "Altitude_ft": 7241,
        "Temp_c": 1,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 191,
        "Wind_Speed_kt": 9.1
      },
      {
        "Altitude_ft": 7257,
        "Temp_c": 0.9,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 191,
        "Wind_Speed_kt": 9.1
      },
      {
        "Altitude_ft": 7274,
        "Temp_c": 0.9,
        "Dewpoint_c": -5.9,
        "Wind_Direction": 191,
        "Wind_Speed_kt": 9.1
      },
      {
        "Altitude_ft": 7293,
        "Temp_c": 0.8,
        "Dewpoint_c": -5.9,
        "Wind_Direction": 191,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 7310,
        "Temp_c": 0.8,
        "Dewpoint_c": -5.9,
        "Wind_Direction": 191,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 7326,
        "Temp_c": 0.7,
        "Dewpoint_c": -5.9,
        "Wind_Direction": 191,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 7343,
        "Temp_c": 0.7,
        "Dewpoint_c": -6,
        "Wind_Direction": 192,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 7359,
        "Temp_c": 0.6,
        "Dewpoint_c": -6,
        "Wind_Direction": 192,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 7379,
        "Temp_c": 0.6,
        "Dewpoint_c": -6,
        "Wind_Direction": 192,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 7398,
        "Temp_c": 0.5,
        "Dewpoint_c": -6,
        "Wind_Direction": 192,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 7418,
        "Temp_c": 0.5,
        "Dewpoint_c": -6.1,
        "Wind_Direction": 192,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 7434,
        "Temp_c": 0.4,
        "Dewpoint_c": -6.1,
        "Wind_Direction": 193,
        "Wind_Speed_kt": 8.6
      },
      {
        "Altitude_ft": 7454,
        "Temp_c": 0.4,
        "Dewpoint_c": -6.1,
        "Wind_Direction": 193,
        "Wind_Speed_kt": 8.6
      },
      {
        "Altitude_ft": 7470,
        "Temp_c": 0.3,
        "Dewpoint_c": -6.1,
        "Wind_Direction": 193,
        "Wind_Speed_kt": 8.6
      },
      {
        "Altitude_ft": 7487,
        "Temp_c": 0.3,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 193,
        "Wind_Speed_kt": 8.4
      },
      {
        "Altitude_ft": 7503,
        "Temp_c": 0.2,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 193,
        "Wind_Speed_kt": 8.4
      },
      {
        "Altitude_ft": 7520,
        "Temp_c": 0.2,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 193,
        "Wind_Speed_kt": 8.4
      },
      {
        "Altitude_ft": 7536,
        "Temp_c": 0.2,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 194,
        "Wind_Speed_kt": 8.4
      },
      {
        "Altitude_ft": 7552,
        "Temp_c": 0.1,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 194,
        "Wind_Speed_kt": 8.2
      },
      {
        "Altitude_ft": 7569,
        "Temp_c": 0.1,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 194,
        "Wind_Speed_kt": 8.2
      },
      {
        "Altitude_ft": 7585,
        "Temp_c": 0,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 194,
        "Wind_Speed_kt": 8.2
      },
      {
        "Altitude_ft": 7602,
        "Temp_c": 0,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 195,
        "Wind_Speed_kt": 8
      },
      {
        "Altitude_ft": 7618,
        "Temp_c": 0,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 196,
        "Wind_Speed_kt": 8
      },
      {
        "Altitude_ft": 7635,
        "Temp_c": -0.1,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 198,
        "Wind_Speed_kt": 8
      },
      {
        "Altitude_ft": 7654,
        "Temp_c": -0.1,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 199,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 7674,
        "Temp_c": -0.1,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 200,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 7690,
        "Temp_c": -0.2,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 201,
        "Wind_Speed_kt": 7.6
      },
      {
        "Altitude_ft": 7710,
        "Temp_c": -0.2,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 202,
        "Wind_Speed_kt": 7.6
      },
      {
        "Altitude_ft": 7730,
        "Temp_c": -0.3,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 204,
        "Wind_Speed_kt": 7.4
      },
      {
        "Altitude_ft": 7746,
        "Temp_c": -0.3,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 205,
        "Wind_Speed_kt": 7.4
      },
      {
        "Altitude_ft": 7762,
        "Temp_c": -0.3,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 206,
        "Wind_Speed_kt": 7.4
      },
      {
        "Altitude_ft": 7782,
        "Temp_c": -0.4,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 208,
        "Wind_Speed_kt": 7.2
      },
      {
        "Altitude_ft": 7799,
        "Temp_c": -0.4,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 209,
        "Wind_Speed_kt": 7.2
      },
      {
        "Altitude_ft": 7815,
        "Temp_c": -0.5,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 211,
        "Wind_Speed_kt": 7
      },
      {
        "Altitude_ft": 7831,
        "Temp_c": -0.5,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 212,
        "Wind_Speed_kt": 7
      },
      {
        "Altitude_ft": 7848,
        "Temp_c": -0.5,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 214,
        "Wind_Speed_kt": 6.8
      },
      {
        "Altitude_ft": 7864,
        "Temp_c": -0.6,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 215,
        "Wind_Speed_kt": 6.8
      },
      {
        "Altitude_ft": 7881,
        "Temp_c": -0.6,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 217,
        "Wind_Speed_kt": 6.6
      },
      {
        "Altitude_ft": 7897,
        "Temp_c": -0.7,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 219,
        "Wind_Speed_kt": 6.6
      },
      {
        "Altitude_ft": 7917,
        "Temp_c": -0.7,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 220,
        "Wind_Speed_kt": 6.4
      },
      {
        "Altitude_ft": 7933,
        "Temp_c": -0.7,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 222,
        "Wind_Speed_kt": 6.4
      },
      {
        "Altitude_ft": 7949,
        "Temp_c": -0.8,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 224,
        "Wind_Speed_kt": 6.6
      },
      {
        "Altitude_ft": 7969,
        "Temp_c": -0.8,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 226,
        "Wind_Speed_kt": 6.6
      },
      {
        "Altitude_ft": 7989,
        "Temp_c": -0.9,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 228,
        "Wind_Speed_kt": 6.6
      },
      {
        "Altitude_ft": 8009,
        "Temp_c": -0.9,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 230,
        "Wind_Speed_kt": 6.8
      },
      {
        "Altitude_ft": 8028,
        "Temp_c": -0.9,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 232,
        "Wind_Speed_kt": 6.8
      },
      {
        "Altitude_ft": 8045,
        "Temp_c": -1,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 234,
        "Wind_Speed_kt": 6.8
      },
      {
        "Altitude_ft": 8058,
        "Temp_c": -1,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 236,
        "Wind_Speed_kt": 7
      },
      {
        "Altitude_ft": 8074,
        "Temp_c": -1,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 238,
        "Wind_Speed_kt": 7
      },
      {
        "Altitude_ft": 8087,
        "Temp_c": -1.1,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 240,
        "Wind_Speed_kt": 7
      },
      {
        "Altitude_ft": 8104,
        "Temp_c": -1.1,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 242,
        "Wind_Speed_kt": 7.2
      },
      {
        "Altitude_ft": 8117,
        "Temp_c": -1.1,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 244,
        "Wind_Speed_kt": 7.2
      },
      {
        "Altitude_ft": 8133,
        "Temp_c": -1.2,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 246,
        "Wind_Speed_kt": 7.2
      },
      {
        "Altitude_ft": 8150,
        "Temp_c": -1.2,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 248,
        "Wind_Speed_kt": 7.4
      },
      {
        "Altitude_ft": 8163,
        "Temp_c": -1.2,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 250,
        "Wind_Speed_kt": 7.4
      },
      {
        "Altitude_ft": 8179,
        "Temp_c": -1.3,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 251,
        "Wind_Speed_kt": 7.6
      },
      {
        "Altitude_ft": 8196,
        "Temp_c": -1.3,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 253,
        "Wind_Speed_kt": 7.6
      },
      {
        "Altitude_ft": 8212,
        "Temp_c": -1.3,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 254,
        "Wind_Speed_kt": 7.6
      },
      {
        "Altitude_ft": 8228,
        "Temp_c": -1.4,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 256,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8245,
        "Temp_c": -1.4,
        "Dewpoint_c": -7,
        "Wind_Direction": 258,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8261,
        "Temp_c": -1.5,
        "Dewpoint_c": -7,
        "Wind_Direction": 259,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8278,
        "Temp_c": -1.5,
        "Dewpoint_c": -7,
        "Wind_Direction": 260,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8291,
        "Temp_c": -1.5,
        "Dewpoint_c": -7,
        "Wind_Direction": 260,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8307,
        "Temp_c": -1.6,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 261,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8320,
        "Temp_c": -1.6,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 262,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8337,
        "Temp_c": -1.6,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 262,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8353,
        "Temp_c": -1.7,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 263,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8366,
        "Temp_c": -1.7,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 264,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8383,
        "Temp_c": -1.7,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 264,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8409,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 265,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8422,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 266,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8442,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 266,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8461,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 267,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8481,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 268,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8501,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 268,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8517,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 269,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8537,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 270,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8556,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 270,
        "Wind_Speed_kt": 7.8
      },
      {
        "Altitude_ft": 8573,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 271,
        "Wind_Speed_kt": 8
      },
      {
        "Altitude_ft": 8593,
        "Temp_c": -1.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 272,
        "Wind_Speed_kt": 8
      },
      {
        "Altitude_ft": 8612,
        "Temp_c": -1.8,
        "Dewpoint_c": -7,
        "Wind_Direction": 272,
        "Wind_Speed_kt": 8
      },
      {
        "Altitude_ft": 8632,
        "Temp_c": -1.8,
        "Dewpoint_c": -7,
        "Wind_Direction": 274,
        "Wind_Speed_kt": 8
      },
      {
        "Altitude_ft": 8652,
        "Temp_c": -1.8,
        "Dewpoint_c": -7,
        "Wind_Direction": 275,
        "Wind_Speed_kt": 8.2
      },
      {
        "Altitude_ft": 8671,
        "Temp_c": -1.8,
        "Dewpoint_c": -7,
        "Wind_Direction": 276,
        "Wind_Speed_kt": 8.2
      },
      {
        "Altitude_ft": 8691,
        "Temp_c": -1.8,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 277,
        "Wind_Speed_kt": 8.4
      },
      {
        "Altitude_ft": 8711,
        "Temp_c": -1.8,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 279,
        "Wind_Speed_kt": 8.6
      },
      {
        "Altitude_ft": 8727,
        "Temp_c": -1.9,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 280,
        "Wind_Speed_kt": 8.6
      },
      {
        "Altitude_ft": 8743,
        "Temp_c": -1.9,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 281,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 8763,
        "Temp_c": -1.9,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 282,
        "Wind_Speed_kt": 8.7
      },
      {
        "Altitude_ft": 8780,
        "Temp_c": -1.9,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 283,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 8796,
        "Temp_c": -2,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 284,
        "Wind_Speed_kt": 8.9
      },
      {
        "Altitude_ft": 8816,
        "Temp_c": -2,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 285,
        "Wind_Speed_kt": 9.1
      },
      {
        "Altitude_ft": 8832,
        "Temp_c": -2,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 286,
        "Wind_Speed_kt": 9.3
      },
      {
        "Altitude_ft": 8852,
        "Temp_c": -2,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 287,
        "Wind_Speed_kt": 9.3
      },
      {
        "Altitude_ft": 8871,
        "Temp_c": -2,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 288,
        "Wind_Speed_kt": 9.5
      },
      {
        "Altitude_ft": 8888,
        "Temp_c": -2.1,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 289,
        "Wind_Speed_kt": 9.5
      },
      {
        "Altitude_ft": 8907,
        "Temp_c": -2.1,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 290,
        "Wind_Speed_kt": 9.5
      },
      {
        "Altitude_ft": 8927,
        "Temp_c": -2.1,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 291,
        "Wind_Speed_kt": 9.7
      },
      {
        "Altitude_ft": 8947,
        "Temp_c": -2.2,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 292,
        "Wind_Speed_kt": 9.9
      },
      {
        "Altitude_ft": 8970,
        "Temp_c": -2.2,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 10.1
      },
      {
        "Altitude_ft": 8990,
        "Temp_c": -2.3,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 10.1
      },
      {
        "Altitude_ft": 9009,
        "Temp_c": -2.3,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 10.3
      },
      {
        "Altitude_ft": 9029,
        "Temp_c": -2.4,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 10.3
      },
      {
        "Altitude_ft": 9049,
        "Temp_c": -2.4,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 10.3
      },
      {
        "Altitude_ft": 9068,
        "Temp_c": -2.5,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 10.5
      },
      {
        "Altitude_ft": 9088,
        "Temp_c": -2.5,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 10.7
      },
      {
        "Altitude_ft": 9108,
        "Temp_c": -2.5,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 10.7
      },
      {
        "Altitude_ft": 9127,
        "Temp_c": -2.6,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 10.9
      },
      {
        "Altitude_ft": 9144,
        "Temp_c": -2.6,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 303,
        "Wind_Speed_kt": 10.9
      },
      {
        "Altitude_ft": 9160,
        "Temp_c": -2.7,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 304,
        "Wind_Speed_kt": 11.1
      },
      {
        "Altitude_ft": 9177,
        "Temp_c": -2.7,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 305,
        "Wind_Speed_kt": 11.1
      },
      {
        "Altitude_ft": 9193,
        "Temp_c": -2.8,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 306,
        "Wind_Speed_kt": 11.3
      },
      {
        "Altitude_ft": 9209,
        "Temp_c": -2.8,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 307,
        "Wind_Speed_kt": 11.3
      },
      {
        "Altitude_ft": 9229,
        "Temp_c": -2.9,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 11.5
      },
      {
        "Altitude_ft": 9249,
        "Temp_c": -2.9,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 11.5
      },
      {
        "Altitude_ft": 9268,
        "Temp_c": -2.9,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 11.7
      },
      {
        "Altitude_ft": 9285,
        "Temp_c": -3,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 11.7
      },
      {
        "Altitude_ft": 9304,
        "Temp_c": -3,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 11.9
      },
      {
        "Altitude_ft": 9324,
        "Temp_c": -3.1,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 11.9
      },
      {
        "Altitude_ft": 9341,
        "Temp_c": -3.1,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 12.1
      },
      {
        "Altitude_ft": 9354,
        "Temp_c": -3.1,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.2
      },
      {
        "Altitude_ft": 9370,
        "Temp_c": -3.2,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.2
      },
      {
        "Altitude_ft": 9393,
        "Temp_c": -3.2,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.2
      },
      {
        "Altitude_ft": 9400,
        "Temp_c": -3.3,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.2
      },
      {
        "Altitude_ft": 9416,
        "Temp_c": -3.3,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.4
      },
      {
        "Altitude_ft": 9432,
        "Temp_c": -3.3,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.4
      },
      {
        "Altitude_ft": 9446,
        "Temp_c": -3.4,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.4
      },
      {
        "Altitude_ft": 9462,
        "Temp_c": -3.4,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 9475,
        "Temp_c": -3.5,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 9491,
        "Temp_c": -3.5,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 9511,
        "Temp_c": -3.5,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.6
      },
      {
        "Altitude_ft": 9531,
        "Temp_c": -3.6,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 9551,
        "Temp_c": -3.6,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 9570,
        "Temp_c": -3.7,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 12.8
      },
      {
        "Altitude_ft": 9590,
        "Temp_c": -3.7,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13
      },
      {
        "Altitude_ft": 9610,
        "Temp_c": -3.7,
        "Dewpoint_c": -7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13
      },
      {
        "Altitude_ft": 9633,
        "Temp_c": -3.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13
      },
      {
        "Altitude_ft": 9652,
        "Temp_c": -3.8,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.2
      },
      {
        "Altitude_ft": 9672,
        "Temp_c": -3.9,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.2
      },
      {
        "Altitude_ft": 9695,
        "Temp_c": -3.9,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.2
      },
      {
        "Altitude_ft": 9715,
        "Temp_c": -3.9,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.2
      },
      {
        "Altitude_ft": 9734,
        "Temp_c": -4,
        "Dewpoint_c": -7.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.4
      },
      {
        "Altitude_ft": 9751,
        "Temp_c": -4,
        "Dewpoint_c": -7.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.4
      },
      {
        "Altitude_ft": 9767,
        "Temp_c": -4.1,
        "Dewpoint_c": -7.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.6
      },
      {
        "Altitude_ft": 9787,
        "Temp_c": -4.1,
        "Dewpoint_c": -7.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.6
      },
      {
        "Altitude_ft": 9803,
        "Temp_c": -4.1,
        "Dewpoint_c": -7.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.8
      },
      {
        "Altitude_ft": 9820,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 13.8
      },
      {
        "Altitude_ft": 9833,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 14
      },
      {
        "Altitude_ft": 9849,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 14
      },
      {
        "Altitude_ft": 9862,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 14.2
      },
      {
        "Altitude_ft": 9875,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.5,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.2
      },
      {
        "Altitude_ft": 9892,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.4,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.2
      },
      {
        "Altitude_ft": 9905,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.3,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.4
      },
      {
        "Altitude_ft": 9921,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.4
      },
      {
        "Altitude_ft": 9941,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.6
      },
      {
        "Altitude_ft": 9957,
        "Temp_c": -4.3,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.6
      },
      {
        "Altitude_ft": 9974,
        "Temp_c": -4.3,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.8
      },
      {
        "Altitude_ft": 9990,
        "Temp_c": -4.3,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 14.8
      },
      {
        "Altitude_ft": 10007,
        "Temp_c": -4.3,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15
      },
      {
        "Altitude_ft": 10026,
        "Temp_c": -4.3,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15
      },
      {
        "Altitude_ft": 10043,
        "Temp_c": -4.3,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 10062,
        "Temp_c": -4.3,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15.2
      },
      {
        "Altitude_ft": 10082,
        "Temp_c": -4.2,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 10098,
        "Temp_c": -4.2,
        "Dewpoint_c": -6.1,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15.4
      },
      {
        "Altitude_ft": 10115,
        "Temp_c": -4.2,
        "Dewpoint_c": -6,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15.6
      },
      {
        "Altitude_ft": 10131,
        "Temp_c": -4.2,
        "Dewpoint_c": -6,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 10148,
        "Temp_c": -4.1,
        "Dewpoint_c": -5.9,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 15.7
      },
      {
        "Altitude_ft": 10167,
        "Temp_c": -4.1,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 15.9
      },
      {
        "Altitude_ft": 10184,
        "Temp_c": -4.1,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 10200,
        "Temp_c": -4,
        "Dewpoint_c": -5.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.1
      },
      {
        "Altitude_ft": 10217,
        "Temp_c": -4,
        "Dewpoint_c": -5.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.3
      },
      {
        "Altitude_ft": 10230,
        "Temp_c": -4,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.3
      },
      {
        "Altitude_ft": 10246,
        "Temp_c": -3.9,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.5
      },
      {
        "Altitude_ft": 10262,
        "Temp_c": -3.9,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.7
      },
      {
        "Altitude_ft": 10279,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.7
      },
      {
        "Altitude_ft": 10299,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 10318,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.2,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10335,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.2,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10354,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.2,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10371,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.2,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10390,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10410,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10430,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10449,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10466,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10486,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10505,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10522,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10538,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.4,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10554,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10574,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10587,
        "Temp_c": -3.7,
        "Dewpoint_c": -5.5,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10604,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.6,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10620,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.6,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10636,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.7,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10656,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10673,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.8,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10692,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 10712,
        "Temp_c": -3.8,
        "Dewpoint_c": -5.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 10732,
        "Temp_c": -3.8,
        "Dewpoint_c": -6,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 10755,
        "Temp_c": -3.9,
        "Dewpoint_c": -6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 10774,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.1,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 16.9
      },
      {
        "Altitude_ft": 10797,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.1,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10817,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10830,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.2,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 17.1
      },
      {
        "Altitude_ft": 10860,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10879,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10902,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.3,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10922,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.3
      },
      {
        "Altitude_ft": 10942,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10958,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.4,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10978,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.5
      },
      {
        "Altitude_ft": 10997,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.7
      },
      {
        "Altitude_ft": 11017,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.7
      },
      {
        "Altitude_ft": 11037,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.5,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.7
      },
      {
        "Altitude_ft": 11053,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.9
      },
      {
        "Altitude_ft": 11073,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.9
      },
      {
        "Altitude_ft": 11093,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.6,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.9
      },
      {
        "Altitude_ft": 11109,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 17.9
      },
      {
        "Altitude_ft": 11129,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.7,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.1
      },
      {
        "Altitude_ft": 11145,
        "Temp_c": -3.8,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.1
      },
      {
        "Altitude_ft": 11161,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.8,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.1
      },
      {
        "Altitude_ft": 11181,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.3
      },
      {
        "Altitude_ft": 11198,
        "Temp_c": -3.9,
        "Dewpoint_c": -6.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.3
      },
      {
        "Altitude_ft": 11214,
        "Temp_c": -3.9,
        "Dewpoint_c": -7,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.3
      },
      {
        "Altitude_ft": 11234,
        "Temp_c": -4,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.5
      },
      {
        "Altitude_ft": 11253,
        "Temp_c": -4,
        "Dewpoint_c": -7.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.5
      },
      {
        "Altitude_ft": 11273,
        "Temp_c": -4,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 18.5
      },
      {
        "Altitude_ft": 11293,
        "Temp_c": -4.1,
        "Dewpoint_c": -7.2,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.5
      },
      {
        "Altitude_ft": 11312,
        "Temp_c": -4.1,
        "Dewpoint_c": -7.3,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.7
      },
      {
        "Altitude_ft": 11329,
        "Temp_c": -4.1,
        "Dewpoint_c": -7.3,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.7
      },
      {
        "Altitude_ft": 11345,
        "Temp_c": -4.1,
        "Dewpoint_c": -7.4,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.7
      },
      {
        "Altitude_ft": 11362,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.4,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.9
      },
      {
        "Altitude_ft": 11378,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.5,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.9
      },
      {
        "Altitude_ft": 11394,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.9
      },
      {
        "Altitude_ft": 11411,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 18.9
      },
      {
        "Altitude_ft": 11427,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.7,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 19
      },
      {
        "Altitude_ft": 11447,
        "Temp_c": -4.2,
        "Dewpoint_c": -7.7,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 19
      },
      {
        "Altitude_ft": 11463,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.8,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19
      },
      {
        "Altitude_ft": 11480,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.8,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.2
      },
      {
        "Altitude_ft": 11499,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.9,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.2
      },
      {
        "Altitude_ft": 11516,
        "Temp_c": -4.3,
        "Dewpoint_c": -7.9,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.2
      },
      {
        "Altitude_ft": 11532,
        "Temp_c": -4.3,
        "Dewpoint_c": -8,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.4
      },
      {
        "Altitude_ft": 11549,
        "Temp_c": -4.4,
        "Dewpoint_c": -8.1,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.4
      },
      {
        "Altitude_ft": 11565,
        "Temp_c": -4.4,
        "Dewpoint_c": -8.1,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.6
      },
      {
        "Altitude_ft": 11581,
        "Temp_c": -4.4,
        "Dewpoint_c": -8.1,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.6
      },
      {
        "Altitude_ft": 11598,
        "Temp_c": -4.4,
        "Dewpoint_c": -8.2,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.8
      },
      {
        "Altitude_ft": 11614,
        "Temp_c": -4.5,
        "Dewpoint_c": -8.2,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 19.8
      },
      {
        "Altitude_ft": 11634,
        "Temp_c": -4.5,
        "Dewpoint_c": -8.3,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 20
      },
      {
        "Altitude_ft": 11654,
        "Temp_c": -4.5,
        "Dewpoint_c": -8.3,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20
      },
      {
        "Altitude_ft": 11670,
        "Temp_c": -4.6,
        "Dewpoint_c": -8.4,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.2
      },
      {
        "Altitude_ft": 11690,
        "Temp_c": -4.6,
        "Dewpoint_c": -8.4,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.2
      },
      {
        "Altitude_ft": 11709,
        "Temp_c": -4.6,
        "Dewpoint_c": -8.5,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.4
      },
      {
        "Altitude_ft": 11726,
        "Temp_c": -4.6,
        "Dewpoint_c": -8.5,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.4
      },
      {
        "Altitude_ft": 11742,
        "Temp_c": -4.7,
        "Dewpoint_c": -8.6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.4
      },
      {
        "Altitude_ft": 11759,
        "Temp_c": -4.7,
        "Dewpoint_c": -8.6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.6
      },
      {
        "Altitude_ft": 11775,
        "Temp_c": -4.7,
        "Dewpoint_c": -8.7,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.6
      },
      {
        "Altitude_ft": 11791,
        "Temp_c": -4.8,
        "Dewpoint_c": -8.7,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.8
      },
      {
        "Altitude_ft": 11808,
        "Temp_c": -4.8,
        "Dewpoint_c": -8.8,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 20.8
      },
      {
        "Altitude_ft": 11824,
        "Temp_c": -4.8,
        "Dewpoint_c": -8.8,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 21
      },
      {
        "Altitude_ft": 11841,
        "Temp_c": -4.8,
        "Dewpoint_c": -8.9,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 21
      },
      {
        "Altitude_ft": 11857,
        "Temp_c": -4.8,
        "Dewpoint_c": -8.9,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 21.2
      },
      {
        "Altitude_ft": 11877,
        "Temp_c": -4.8,
        "Dewpoint_c": -9,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 21.2
      },
      {
        "Altitude_ft": 11893,
        "Temp_c": -4.9,
        "Dewpoint_c": -9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 21.2
      },
      {
        "Altitude_ft": 11909,
        "Temp_c": -4.9,
        "Dewpoint_c": -9.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 21.4
      },
      {
        "Altitude_ft": 11926,
        "Temp_c": -4.9,
        "Dewpoint_c": -9.2,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 21.4
      },
      {
        "Altitude_ft": 11946,
        "Temp_c": -4.9,
        "Dewpoint_c": -9.2,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 21.6
      },
      {
        "Altitude_ft": 11965,
        "Temp_c": -4.9,
        "Dewpoint_c": -9.3,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 21.6
      },
      {
        "Altitude_ft": 11985,
        "Temp_c": -5,
        "Dewpoint_c": -9.3,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 21.6
      },
      {
        "Altitude_ft": 12001,
        "Temp_c": -5,
        "Dewpoint_c": -9.4,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 21.8
      },
      {
        "Altitude_ft": 12021,
        "Temp_c": -5,
        "Dewpoint_c": -9.4,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 21.8
      },
      {
        "Altitude_ft": 12041,
        "Temp_c": -5,
        "Dewpoint_c": -9.5,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 21.8
      },
      {
        "Altitude_ft": 12060,
        "Temp_c": -5,
        "Dewpoint_c": -9.5,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 22
      },
      {
        "Altitude_ft": 12077,
        "Temp_c": -5.1,
        "Dewpoint_c": -9.6,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 22
      },
      {
        "Altitude_ft": 12096,
        "Temp_c": -5.1,
        "Dewpoint_c": -9.7,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 22.2
      },
      {
        "Altitude_ft": 12113,
        "Temp_c": -5.1,
        "Dewpoint_c": -9.8,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 22.2
      },
      {
        "Altitude_ft": 12133,
        "Temp_c": -5.1,
        "Dewpoint_c": -9.9,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 22.2
      },
      {
        "Altitude_ft": 12152,
        "Temp_c": -5.1,
        "Dewpoint_c": -10,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 22.4
      },
      {
        "Altitude_ft": 12169,
        "Temp_c": -5.2,
        "Dewpoint_c": -10.1,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 22.4
      },
      {
        "Altitude_ft": 12188,
        "Temp_c": -5.2,
        "Dewpoint_c": -10.2,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 22.5
      },
      {
        "Altitude_ft": 12205,
        "Temp_c": -5.2,
        "Dewpoint_c": -10.2,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 22.5
      },
      {
        "Altitude_ft": 12224,
        "Temp_c": -5.2,
        "Dewpoint_c": -10.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 22.5
      },
      {
        "Altitude_ft": 12241,
        "Temp_c": -5.3,
        "Dewpoint_c": -10.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 22.5
      },
      {
        "Altitude_ft": 12260,
        "Temp_c": -5.3,
        "Dewpoint_c": -10.5,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 22.7
      },
      {
        "Altitude_ft": 12277,
        "Temp_c": -5.3,
        "Dewpoint_c": -10.6,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 22.7
      },
      {
        "Altitude_ft": 12293,
        "Temp_c": -5.3,
        "Dewpoint_c": -10.7,
        "Wind_Direction": 316,
        "Wind_Speed_kt": 22.7
      },
      {
        "Altitude_ft": 12310,
        "Temp_c": -5.4,
        "Dewpoint_c": -10.8,
        "Wind_Direction": 316,
        "Wind_Speed_kt": 22.7
      },
      {
        "Altitude_ft": 12329,
        "Temp_c": -5.4,
        "Dewpoint_c": -10.8,
        "Wind_Direction": 316,
        "Wind_Speed_kt": 22.7
      },
      {
        "Altitude_ft": 12346,
        "Temp_c": -5.5,
        "Dewpoint_c": -10.9,
        "Wind_Direction": 317,
        "Wind_Speed_kt": 22.7
      },
      {
        "Altitude_ft": 12362,
        "Temp_c": -5.5,
        "Dewpoint_c": -11,
        "Wind_Direction": 317,
        "Wind_Speed_kt": 22.9
      },
      {
        "Altitude_ft": 12379,
        "Temp_c": -5.5,
        "Dewpoint_c": -11.1,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 22.9
      },
      {
        "Altitude_ft": 12392,
        "Temp_c": -5.6,
        "Dewpoint_c": -11.1,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 22.9
      },
      {
        "Altitude_ft": 12408,
        "Temp_c": -5.6,
        "Dewpoint_c": -11.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 22.9
      },
      {
        "Altitude_ft": 12425,
        "Temp_c": -5.6,
        "Dewpoint_c": -11.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 22.9
      },
      {
        "Altitude_ft": 12441,
        "Temp_c": -5.7,
        "Dewpoint_c": -11.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 23.1
      },
      {
        "Altitude_ft": 12461,
        "Temp_c": -5.7,
        "Dewpoint_c": -11.4,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 23.1
      },
      {
        "Altitude_ft": 12477,
        "Temp_c": -5.7,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 23.1
      },
      {
        "Altitude_ft": 12493,
        "Temp_c": -5.8,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 23.1
      },
      {
        "Altitude_ft": 12513,
        "Temp_c": -5.8,
        "Dewpoint_c": -11.7,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12530,
        "Temp_c": -5.9,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 322,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12549,
        "Temp_c": -5.9,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 322,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12566,
        "Temp_c": -5.9,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 322,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12585,
        "Temp_c": -6,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 322,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12602,
        "Temp_c": -6,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 323,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12621,
        "Temp_c": -6,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 323,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12638,
        "Temp_c": -6.1,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 323,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12651,
        "Temp_c": -6.1,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 324,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12667,
        "Temp_c": -6.2,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 324,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12680,
        "Temp_c": -6.2,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 324,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12697,
        "Temp_c": -6.2,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 324,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12710,
        "Temp_c": -6.3,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 325,
        "Wind_Speed_kt": 23.3
      },
      {
        "Altitude_ft": 12733,
        "Temp_c": -6.3,
        "Dewpoint_c": -11.4,
        "Wind_Direction": 325,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12740,
        "Temp_c": -6.3,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 325,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12753,
        "Temp_c": -6.4,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 325,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12769,
        "Temp_c": -6.4,
        "Dewpoint_c": -11.5,
        "Wind_Direction": 326,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12782,
        "Temp_c": -6.4,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 326,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12799,
        "Temp_c": -6.5,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 326,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12815,
        "Temp_c": -6.5,
        "Dewpoint_c": -11.6,
        "Wind_Direction": 327,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12831,
        "Temp_c": -6.6,
        "Dewpoint_c": -11.7,
        "Wind_Direction": 327,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12851,
        "Temp_c": -6.6,
        "Dewpoint_c": -11.7,
        "Wind_Direction": 327,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12867,
        "Temp_c": -6.6,
        "Dewpoint_c": -11.7,
        "Wind_Direction": 327,
        "Wind_Speed_kt": 23.5
      },
      {
        "Altitude_ft": 12884,
        "Temp_c": -6.7,
        "Dewpoint_c": -11.8,
        "Wind_Direction": 327,
        "Wind_Speed_kt": 23.7
      },
      {
        "Altitude_ft": 12904,
        "Temp_c": -6.7,
        "Dewpoint_c": -11.8,
        "Wind_Direction": 327,
        "Wind_Speed_kt": 23.7
      },
      {
        "Altitude_ft": 12920,
        "Temp_c": -6.7,
        "Dewpoint_c": -11.8,
        "Wind_Direction": 326,
        "Wind_Speed_kt": 23.9
      },
      {
        "Altitude_ft": 12936,
        "Temp_c": -6.8,
        "Dewpoint_c": -11.9,
        "Wind_Direction": 326,
        "Wind_Speed_kt": 24.1
      },
      {
        "Altitude_ft": 12953,
        "Temp_c": -6.8,
        "Dewpoint_c": -11.9,
        "Wind_Direction": 325,
        "Wind_Speed_kt": 24.1
      },
      {
        "Altitude_ft": 12972,
        "Temp_c": -6.8,
        "Dewpoint_c": -12,
        "Wind_Direction": 325,
        "Wind_Speed_kt": 24.3
      },
      {
        "Altitude_ft": 12989,
        "Temp_c": -6.9,
        "Dewpoint_c": -12.1,
        "Wind_Direction": 325,
        "Wind_Speed_kt": 24.3
      },
      {
        "Altitude_ft": 13005,
        "Temp_c": -6.9,
        "Dewpoint_c": -12.2,
        "Wind_Direction": 324,
        "Wind_Speed_kt": 24.5
      },
      {
        "Altitude_ft": 13025,
        "Temp_c": -6.9,
        "Dewpoint_c": -12.2,
        "Wind_Direction": 324,
        "Wind_Speed_kt": 24.7
      },
      {
        "Altitude_ft": 13041,
        "Temp_c": -7,
        "Dewpoint_c": -12.3,
        "Wind_Direction": 323,
        "Wind_Speed_kt": 24.7
      },
      {
        "Altitude_ft": 13058,
        "Temp_c": -7,
        "Dewpoint_c": -12.4,
        "Wind_Direction": 323,
        "Wind_Speed_kt": 24.9
      },
      {
        "Altitude_ft": 13077,
        "Temp_c": -7,
        "Dewpoint_c": -12.5,
        "Wind_Direction": 323,
        "Wind_Speed_kt": 25.1
      },
      {
        "Altitude_ft": 13094,
        "Temp_c": -7.1,
        "Dewpoint_c": -12.6,
        "Wind_Direction": 322,
        "Wind_Speed_kt": 25.1
      },
      {
        "Altitude_ft": 13114,
        "Temp_c": -7.1,
        "Dewpoint_c": -12.6,
        "Wind_Direction": 322,
        "Wind_Speed_kt": 25.3
      },
      {
        "Altitude_ft": 13133,
        "Temp_c": -7.1,
        "Dewpoint_c": -12.7,
        "Wind_Direction": 322,
        "Wind_Speed_kt": 25.5
      },
      {
        "Altitude_ft": 13153,
        "Temp_c": -7.1,
        "Dewpoint_c": -12.8,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 25.7
      },
      {
        "Altitude_ft": 13173,
        "Temp_c": -7.2,
        "Dewpoint_c": -12.9,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 25.7
      },
      {
        "Altitude_ft": 13199,
        "Temp_c": -7.2,
        "Dewpoint_c": -13,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13212,
        "Temp_c": -7.2,
        "Dewpoint_c": -13,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13228,
        "Temp_c": -7.3,
        "Dewpoint_c": -13,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13248,
        "Temp_c": -7.3,
        "Dewpoint_c": -13,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13268,
        "Temp_c": -7.3,
        "Dewpoint_c": -13.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13287,
        "Temp_c": -7.3,
        "Dewpoint_c": -13.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13304,
        "Temp_c": -7.4,
        "Dewpoint_c": -13.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13317,
        "Temp_c": -7.4,
        "Dewpoint_c": -13.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13330,
        "Temp_c": -7.4,
        "Dewpoint_c": -13.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13343,
        "Temp_c": -7.5,
        "Dewpoint_c": -13.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13360,
        "Temp_c": -7.5,
        "Dewpoint_c": -13.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13373,
        "Temp_c": -7.5,
        "Dewpoint_c": -13.2,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13386,
        "Temp_c": -7.5,
        "Dewpoint_c": -13.2,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13402,
        "Temp_c": -7.6,
        "Dewpoint_c": -13.3,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13419,
        "Temp_c": -7.6,
        "Dewpoint_c": -13.3,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13435,
        "Temp_c": -7.6,
        "Dewpoint_c": -13.4,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13448,
        "Temp_c": -7.6,
        "Dewpoint_c": -13.4,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13465,
        "Temp_c": -7.7,
        "Dewpoint_c": -13.5,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13481,
        "Temp_c": -7.7,
        "Dewpoint_c": -13.6,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13497,
        "Temp_c": -7.7,
        "Dewpoint_c": -13.6,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13514,
        "Temp_c": -7.7,
        "Dewpoint_c": -13.7,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13530,
        "Temp_c": -7.8,
        "Dewpoint_c": -13.8,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13547,
        "Temp_c": -7.8,
        "Dewpoint_c": -13.8,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13563,
        "Temp_c": -7.8,
        "Dewpoint_c": -13.9,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13579,
        "Temp_c": -7.8,
        "Dewpoint_c": -14,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13599,
        "Temp_c": -7.8,
        "Dewpoint_c": -14,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13615,
        "Temp_c": -7.9,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13635,
        "Temp_c": -7.9,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13648,
        "Temp_c": -7.9,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 321,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13668,
        "Temp_c": -7.9,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13684,
        "Temp_c": -7.9,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13701,
        "Temp_c": -8,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13717,
        "Temp_c": -8,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13734,
        "Temp_c": -8,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13750,
        "Temp_c": -8,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13780,
        "Temp_c": -8,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13789,
        "Temp_c": -8.1,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13809,
        "Temp_c": -8.1,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13829,
        "Temp_c": -8.1,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13848,
        "Temp_c": -8.1,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13865,
        "Temp_c": -8.1,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13885,
        "Temp_c": -8.2,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13901,
        "Temp_c": -8.2,
        "Dewpoint_c": -14.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 25.7
      },
      {
        "Altitude_ft": 13921,
        "Temp_c": -8.3,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 13937,
        "Temp_c": -8.3,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13953,
        "Temp_c": -8.3,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 13973,
        "Temp_c": -8.4,
        "Dewpoint_c": -14.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 13990,
        "Temp_c": -8.4,
        "Dewpoint_c": -14.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 14006,
        "Temp_c": -8.5,
        "Dewpoint_c": -14.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 14026,
        "Temp_c": -8.5,
        "Dewpoint_c": -14.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 14042,
        "Temp_c": -8.6,
        "Dewpoint_c": -14.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 26.8
      },
      {
        "Altitude_ft": 14062,
        "Temp_c": -8.6,
        "Dewpoint_c": -14.4,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27
      },
      {
        "Altitude_ft": 14078,
        "Temp_c": -8.6,
        "Dewpoint_c": -14.4,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27
      },
      {
        "Altitude_ft": 14098,
        "Temp_c": -8.7,
        "Dewpoint_c": -14.4,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27.2
      },
      {
        "Altitude_ft": 14114,
        "Temp_c": -8.7,
        "Dewpoint_c": -14.4,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27.4
      },
      {
        "Altitude_ft": 14134,
        "Temp_c": -8.8,
        "Dewpoint_c": -14.5,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27.4
      },
      {
        "Altitude_ft": 14154,
        "Temp_c": -8.8,
        "Dewpoint_c": -14.5,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27.6
      },
      {
        "Altitude_ft": 14170,
        "Temp_c": -8.8,
        "Dewpoint_c": -14.5,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27.8
      },
      {
        "Altitude_ft": 14190,
        "Temp_c": -8.9,
        "Dewpoint_c": -14.6,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 27.8
      },
      {
        "Altitude_ft": 14206,
        "Temp_c": -8.9,
        "Dewpoint_c": -14.6,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 14222,
        "Temp_c": -8.9,
        "Dewpoint_c": -14.6,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 14242,
        "Temp_c": -9,
        "Dewpoint_c": -14.6,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 14259,
        "Temp_c": -9,
        "Dewpoint_c": -14.7,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 14278,
        "Temp_c": -9,
        "Dewpoint_c": -14.7,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 14298,
        "Temp_c": -9.1,
        "Dewpoint_c": -14.7,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 14318,
        "Temp_c": -9.1,
        "Dewpoint_c": -14.8,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 14337,
        "Temp_c": -9.1,
        "Dewpoint_c": -14.8,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14357,
        "Temp_c": -9.2,
        "Dewpoint_c": -14.8,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14377,
        "Temp_c": -9.2,
        "Dewpoint_c": -14.8,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14393,
        "Temp_c": -9.2,
        "Dewpoint_c": -14.8,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14409,
        "Temp_c": -9.2,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14429,
        "Temp_c": -9.3,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14446,
        "Temp_c": -9.3,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14465,
        "Temp_c": -9.3,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 14482,
        "Temp_c": -9.3,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14498,
        "Temp_c": -9.4,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14511,
        "Temp_c": -9.4,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14528,
        "Temp_c": -9.4,
        "Dewpoint_c": -14.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14544,
        "Temp_c": -9.4,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14560,
        "Temp_c": -9.4,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14577,
        "Temp_c": -9.5,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14590,
        "Temp_c": -9.5,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 14603,
        "Temp_c": -9.5,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14619,
        "Temp_c": -9.5,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14633,
        "Temp_c": -9.5,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14646,
        "Temp_c": -9.6,
        "Dewpoint_c": -15,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14662,
        "Temp_c": -9.6,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14675,
        "Temp_c": -9.6,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14688,
        "Temp_c": -9.6,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14701,
        "Temp_c": -9.6,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14715,
        "Temp_c": -9.6,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14731,
        "Temp_c": -9.7,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14747,
        "Temp_c": -9.7,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14764,
        "Temp_c": -9.7,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14770,
        "Temp_c": -9.7,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14797,
        "Temp_c": -9.8,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14813,
        "Temp_c": -9.8,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14833,
        "Temp_c": -9.8,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14849,
        "Temp_c": -9.8,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14869,
        "Temp_c": -9.8,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14885,
        "Temp_c": -9.8,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14905,
        "Temp_c": -9.9,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14925,
        "Temp_c": -9.9,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 14941,
        "Temp_c": -9.9,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.2
      },
      {
        "Altitude_ft": 14961,
        "Temp_c": -9.9,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.2
      },
      {
        "Altitude_ft": 14977,
        "Temp_c": -9.9,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.4
      },
      {
        "Altitude_ft": 14997,
        "Temp_c": -10,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.4
      },
      {
        "Altitude_ft": 15013,
        "Temp_c": -10,
        "Dewpoint_c": -15.5,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.5
      },
      {
        "Altitude_ft": 15030,
        "Temp_c": -10,
        "Dewpoint_c": -15,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.5
      },
      {
        "Altitude_ft": 15046,
        "Temp_c": -10,
        "Dewpoint_c": -15,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.7
      },
      {
        "Altitude_ft": 15062,
        "Temp_c": -10.1,
        "Dewpoint_c": -15,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.7
      },
      {
        "Altitude_ft": 15082,
        "Temp_c": -10.1,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.9
      },
      {
        "Altitude_ft": 15098,
        "Temp_c": -10.1,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 29.9
      },
      {
        "Altitude_ft": 15115,
        "Temp_c": -10.1,
        "Dewpoint_c": -15.1,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 30.1
      },
      {
        "Altitude_ft": 15138,
        "Temp_c": -10.1,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 30.1
      },
      {
        "Altitude_ft": 15157,
        "Temp_c": -10.2,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 30.3
      },
      {
        "Altitude_ft": 15180,
        "Temp_c": -10.2,
        "Dewpoint_c": -15.2,
        "Wind_Direction": 320,
        "Wind_Speed_kt": 30.3
      },
      {
        "Altitude_ft": 15200,
        "Temp_c": -10.2,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 30.5
      },
      {
        "Altitude_ft": 15220,
        "Temp_c": -10.2,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 30.5
      },
      {
        "Altitude_ft": 15240,
        "Temp_c": -10.3,
        "Dewpoint_c": -15.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 30.7
      },
      {
        "Altitude_ft": 15269,
        "Temp_c": -10.3,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 30.7
      },
      {
        "Altitude_ft": 15282,
        "Temp_c": -10.3,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 30.9
      },
      {
        "Altitude_ft": 15302,
        "Temp_c": -10.4,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 30.9
      },
      {
        "Altitude_ft": 15322,
        "Temp_c": -10.4,
        "Dewpoint_c": -15.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.1
      },
      {
        "Altitude_ft": 15338,
        "Temp_c": -10.4,
        "Dewpoint_c": -15.5,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.1
      },
      {
        "Altitude_ft": 15354,
        "Temp_c": -10.5,
        "Dewpoint_c": -15.5,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.3
      },
      {
        "Altitude_ft": 15371,
        "Temp_c": -10.5,
        "Dewpoint_c": -15.5,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.3
      },
      {
        "Altitude_ft": 15390,
        "Temp_c": -10.5,
        "Dewpoint_c": -15.6,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.5
      },
      {
        "Altitude_ft": 15407,
        "Temp_c": -10.6,
        "Dewpoint_c": -15.6,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.5
      },
      {
        "Altitude_ft": 15423,
        "Temp_c": -10.6,
        "Dewpoint_c": -15.6,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.7
      },
      {
        "Altitude_ft": 15443,
        "Temp_c": -10.7,
        "Dewpoint_c": -15.6,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.7
      },
      {
        "Altitude_ft": 15463,
        "Temp_c": -10.7,
        "Dewpoint_c": -15.7,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.9
      },
      {
        "Altitude_ft": 15482,
        "Temp_c": -10.7,
        "Dewpoint_c": -15.7,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 31.9
      },
      {
        "Altitude_ft": 15502,
        "Temp_c": -10.8,
        "Dewpoint_c": -15.7,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.1
      },
      {
        "Altitude_ft": 15522,
        "Temp_c": -10.8,
        "Dewpoint_c": -15.8,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.3
      },
      {
        "Altitude_ft": 15541,
        "Temp_c": -10.8,
        "Dewpoint_c": -15.8,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.3
      },
      {
        "Altitude_ft": 15561,
        "Temp_c": -10.9,
        "Dewpoint_c": -15.8,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.5
      },
      {
        "Altitude_ft": 15577,
        "Temp_c": -10.9,
        "Dewpoint_c": -15.8,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.5
      },
      {
        "Altitude_ft": 15597,
        "Temp_c": -10.9,
        "Dewpoint_c": -15.9,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.7
      },
      {
        "Altitude_ft": 15614,
        "Temp_c": -11,
        "Dewpoint_c": -15.9,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.7
      },
      {
        "Altitude_ft": 15633,
        "Temp_c": -11,
        "Dewpoint_c": -16,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15650,
        "Temp_c": -11,
        "Dewpoint_c": -16,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15663,
        "Temp_c": -11.1,
        "Dewpoint_c": -16,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 15679,
        "Temp_c": -11.1,
        "Dewpoint_c": -16.1,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 15692,
        "Temp_c": -11.1,
        "Dewpoint_c": -16.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 15705,
        "Temp_c": -11.2,
        "Dewpoint_c": -16.1,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 15722,
        "Temp_c": -11.2,
        "Dewpoint_c": -16.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 15738,
        "Temp_c": -11.2,
        "Dewpoint_c": -16.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 15755,
        "Temp_c": -11.3,
        "Dewpoint_c": -16.2,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15771,
        "Temp_c": -11.3,
        "Dewpoint_c": -16.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15787,
        "Temp_c": -11.3,
        "Dewpoint_c": -16.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15804,
        "Temp_c": -11.3,
        "Dewpoint_c": -16.3,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15820,
        "Temp_c": -11.3,
        "Dewpoint_c": -16.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15837,
        "Temp_c": -11.3,
        "Dewpoint_c": -16.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15856,
        "Temp_c": -11.3,
        "Dewpoint_c": -16.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15873,
        "Temp_c": -11.4,
        "Dewpoint_c": -16.4,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15889,
        "Temp_c": -11.4,
        "Dewpoint_c": -16.5,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15906,
        "Temp_c": -11.4,
        "Dewpoint_c": -16.5,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15922,
        "Temp_c": -11.4,
        "Dewpoint_c": -16.5,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15938,
        "Temp_c": -11.4,
        "Dewpoint_c": -16.6,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15958,
        "Temp_c": -11.4,
        "Dewpoint_c": -16.6,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15974,
        "Temp_c": -11.5,
        "Dewpoint_c": -16.6,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 15991,
        "Temp_c": -11.5,
        "Dewpoint_c": -16.7,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16010,
        "Temp_c": -11.5,
        "Dewpoint_c": -16.7,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16030,
        "Temp_c": -11.5,
        "Dewpoint_c": -16.8,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16050,
        "Temp_c": -11.5,
        "Dewpoint_c": -16.8,
        "Wind_Direction": 319,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16070,
        "Temp_c": -11.5,
        "Dewpoint_c": -16.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16089,
        "Temp_c": -11.5,
        "Dewpoint_c": -16.9,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16109,
        "Temp_c": -11.5,
        "Dewpoint_c": -17,
        "Wind_Direction": 318,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16125,
        "Temp_c": -11.6,
        "Dewpoint_c": -17,
        "Wind_Direction": 317,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 16142,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.1,
        "Wind_Direction": 317,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 16158,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.1,
        "Wind_Direction": 317,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 16175,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.2,
        "Wind_Direction": 316,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 16191,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.2,
        "Wind_Direction": 316,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 16207,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.3,
        "Wind_Direction": 316,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 16220,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.3,
        "Wind_Direction": 316,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 16234,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.3,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 33.2
      },
      {
        "Altitude_ft": 16247,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.3,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 33.2
      },
      {
        "Altitude_ft": 16260,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.4,
        "Wind_Direction": 315,
        "Wind_Speed_kt": 33.2
      },
      {
        "Altitude_ft": 16273,
        "Temp_c": -11.6,
        "Dewpoint_c": -17.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.2
      },
      {
        "Altitude_ft": 16286,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.2
      },
      {
        "Altitude_ft": 16299,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.4
      },
      {
        "Altitude_ft": 16312,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.4
      },
      {
        "Altitude_ft": 16322,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.4
      },
      {
        "Altitude_ft": 16335,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.4
      },
      {
        "Altitude_ft": 16348,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.4
      },
      {
        "Altitude_ft": 16362,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.6
      },
      {
        "Altitude_ft": 16375,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.6
      },
      {
        "Altitude_ft": 16388,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.6
      },
      {
        "Altitude_ft": 16401,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.6
      },
      {
        "Altitude_ft": 16411,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.8
      },
      {
        "Altitude_ft": 16424,
        "Temp_c": -11.7,
        "Dewpoint_c": -17.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.8
      },
      {
        "Altitude_ft": 16440,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.8
      },
      {
        "Altitude_ft": 16453,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 33.8
      },
      {
        "Altitude_ft": 16467,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34
      },
      {
        "Altitude_ft": 16480,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34
      },
      {
        "Altitude_ft": 16496,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34
      },
      {
        "Altitude_ft": 16509,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34
      },
      {
        "Altitude_ft": 16522,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.2
      },
      {
        "Altitude_ft": 16539,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.2
      },
      {
        "Altitude_ft": 16552,
        "Temp_c": -11.8,
        "Dewpoint_c": -17.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.2
      },
      {
        "Altitude_ft": 16568,
        "Temp_c": -11.9,
        "Dewpoint_c": -17.8,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.2
      },
      {
        "Altitude_ft": 16581,
        "Temp_c": -11.9,
        "Dewpoint_c": -17.9,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.2
      },
      {
        "Altitude_ft": 16601,
        "Temp_c": -11.9,
        "Dewpoint_c": -17.9,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.4
      },
      {
        "Altitude_ft": 16621,
        "Temp_c": -11.9,
        "Dewpoint_c": -18,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.6
      },
      {
        "Altitude_ft": 16640,
        "Temp_c": -12,
        "Dewpoint_c": -18,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 34.8
      },
      {
        "Altitude_ft": 16657,
        "Temp_c": -12,
        "Dewpoint_c": -18,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 35
      },
      {
        "Altitude_ft": 16677,
        "Temp_c": -12,
        "Dewpoint_c": -18.1,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 35
      },
      {
        "Altitude_ft": 16696,
        "Temp_c": -12.1,
        "Dewpoint_c": -18.1,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 35.2
      },
      {
        "Altitude_ft": 16713,
        "Temp_c": -12.1,
        "Dewpoint_c": -18.1,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 35.4
      },
      {
        "Altitude_ft": 16732,
        "Temp_c": -12.1,
        "Dewpoint_c": -18.2,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 35.6
      },
      {
        "Altitude_ft": 16752,
        "Temp_c": -12.2,
        "Dewpoint_c": -18.2,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 35.6
      },
      {
        "Altitude_ft": 16768,
        "Temp_c": -12.2,
        "Dewpoint_c": -18.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 35.8
      },
      {
        "Altitude_ft": 16788,
        "Temp_c": -12.2,
        "Dewpoint_c": -18.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36
      },
      {
        "Altitude_ft": 16804,
        "Temp_c": -12.3,
        "Dewpoint_c": -18.3,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36.2
      },
      {
        "Altitude_ft": 16821,
        "Temp_c": -12.3,
        "Dewpoint_c": -18.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36.2
      },
      {
        "Altitude_ft": 16834,
        "Temp_c": -12.3,
        "Dewpoint_c": -18.4,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36.3
      },
      {
        "Altitude_ft": 16850,
        "Temp_c": -12.3,
        "Dewpoint_c": -18.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36.5
      },
      {
        "Altitude_ft": 16867,
        "Temp_c": -12.4,
        "Dewpoint_c": -18.5,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36.7
      },
      {
        "Altitude_ft": 16880,
        "Temp_c": -12.4,
        "Dewpoint_c": -18.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36.7
      },
      {
        "Altitude_ft": 16893,
        "Temp_c": -12.4,
        "Dewpoint_c": -18.6,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 36.9
      },
      {
        "Altitude_ft": 16906,
        "Temp_c": -12.5,
        "Dewpoint_c": -18.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 37.1
      },
      {
        "Altitude_ft": 16919,
        "Temp_c": -12.5,
        "Dewpoint_c": -18.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 37.3
      },
      {
        "Altitude_ft": 16932,
        "Temp_c": -12.5,
        "Dewpoint_c": -18.7,
        "Wind_Direction": 314,
        "Wind_Speed_kt": 37.1
      },
      {
        "Altitude_ft": 16946,
        "Temp_c": -12.5,
        "Dewpoint_c": -18.8,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 36.9
      },
      {
        "Altitude_ft": 16959,
        "Temp_c": -12.6,
        "Dewpoint_c": -18.8,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 36.7
      },
      {
        "Altitude_ft": 16972,
        "Temp_c": -12.6,
        "Dewpoint_c": -18.9,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 36.7
      },
      {
        "Altitude_ft": 16985,
        "Temp_c": -12.6,
        "Dewpoint_c": -18.9,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 36.5
      },
      {
        "Altitude_ft": 16998,
        "Temp_c": -12.7,
        "Dewpoint_c": -19,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 36.3
      },
      {
        "Altitude_ft": 17011,
        "Temp_c": -12.7,
        "Dewpoint_c": -19,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 36.2
      },
      {
        "Altitude_ft": 17024,
        "Temp_c": -12.7,
        "Dewpoint_c": -19.1,
        "Wind_Direction": 313,
        "Wind_Speed_kt": 36
      },
      {
        "Altitude_ft": 17037,
        "Temp_c": -12.7,
        "Dewpoint_c": -19.1,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 36
      },
      {
        "Altitude_ft": 17051,
        "Temp_c": -12.7,
        "Dewpoint_c": -19.2,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 35.8
      },
      {
        "Altitude_ft": 17067,
        "Temp_c": -12.8,
        "Dewpoint_c": -19.2,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 35.6
      },
      {
        "Altitude_ft": 17080,
        "Temp_c": -12.8,
        "Dewpoint_c": -19.3,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 35.4
      },
      {
        "Altitude_ft": 17093,
        "Temp_c": -12.8,
        "Dewpoint_c": -19.3,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 35.2
      },
      {
        "Altitude_ft": 17106,
        "Temp_c": -12.8,
        "Dewpoint_c": -19.4,
        "Wind_Direction": 312,
        "Wind_Speed_kt": 35.2
      },
      {
        "Altitude_ft": 17123,
        "Temp_c": -12.8,
        "Dewpoint_c": -19.4,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 35
      },
      {
        "Altitude_ft": 17136,
        "Temp_c": -12.9,
        "Dewpoint_c": -19.5,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 34.8
      },
      {
        "Altitude_ft": 17149,
        "Temp_c": -12.9,
        "Dewpoint_c": -19.6,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 34.6
      },
      {
        "Altitude_ft": 17165,
        "Temp_c": -12.9,
        "Dewpoint_c": -19.6,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 34.4
      },
      {
        "Altitude_ft": 17178,
        "Temp_c": -12.9,
        "Dewpoint_c": -19.7,
        "Wind_Direction": 311,
        "Wind_Speed_kt": 34.4
      },
      {
        "Altitude_ft": 17192,
        "Temp_c": -13,
        "Dewpoint_c": -19.7,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 34.2
      },
      {
        "Altitude_ft": 17205,
        "Temp_c": -13,
        "Dewpoint_c": -19.7,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 34
      },
      {
        "Altitude_ft": 17218,
        "Temp_c": -13,
        "Dewpoint_c": -19.8,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 34
      },
      {
        "Altitude_ft": 17231,
        "Temp_c": -13,
        "Dewpoint_c": -19.8,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33.8
      },
      {
        "Altitude_ft": 17244,
        "Temp_c": -13,
        "Dewpoint_c": -19.8,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33.6
      },
      {
        "Altitude_ft": 17260,
        "Temp_c": -13.1,
        "Dewpoint_c": -19.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33.6
      },
      {
        "Altitude_ft": 17270,
        "Temp_c": -13.1,
        "Dewpoint_c": -19.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33.4
      },
      {
        "Altitude_ft": 17283,
        "Temp_c": -13.1,
        "Dewpoint_c": -19.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33.4
      },
      {
        "Altitude_ft": 17297,
        "Temp_c": -13.1,
        "Dewpoint_c": -20,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33.2
      },
      {
        "Altitude_ft": 17306,
        "Temp_c": -13.1,
        "Dewpoint_c": -20,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 17320,
        "Temp_c": -13.2,
        "Dewpoint_c": -20,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 33
      },
      {
        "Altitude_ft": 17333,
        "Temp_c": -13.2,
        "Dewpoint_c": -20.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 32.9
      },
      {
        "Altitude_ft": 17346,
        "Temp_c": -13.2,
        "Dewpoint_c": -20.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 32.7
      },
      {
        "Altitude_ft": 17359,
        "Temp_c": -13.2,
        "Dewpoint_c": -20.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 32.7
      },
      {
        "Altitude_ft": 17375,
        "Temp_c": -13.3,
        "Dewpoint_c": -20.2,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 32.5
      },
      {
        "Altitude_ft": 17388,
        "Temp_c": -13.3,
        "Dewpoint_c": -20.2,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 32.5
      },
      {
        "Altitude_ft": 17402,
        "Temp_c": -13.3,
        "Dewpoint_c": -20.2,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 32.3
      },
      {
        "Altitude_ft": 17415,
        "Temp_c": -13.3,
        "Dewpoint_c": -20.3,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 32.1
      },
      {
        "Altitude_ft": 17428,
        "Temp_c": -13.3,
        "Dewpoint_c": -20.3,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 32.1
      },
      {
        "Altitude_ft": 17444,
        "Temp_c": -13.4,
        "Dewpoint_c": -20.3,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 31.9
      },
      {
        "Altitude_ft": 17457,
        "Temp_c": -13.4,
        "Dewpoint_c": -20.4,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 31.9
      },
      {
        "Altitude_ft": 17470,
        "Temp_c": -13.4,
        "Dewpoint_c": -20.4,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 31.7
      },
      {
        "Altitude_ft": 17487,
        "Temp_c": -13.4,
        "Dewpoint_c": -20.4,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 31.5
      },
      {
        "Altitude_ft": 17503,
        "Temp_c": -13.5,
        "Dewpoint_c": -20.5,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 31.3
      },
      {
        "Altitude_ft": 17523,
        "Temp_c": -13.5,
        "Dewpoint_c": -20.5,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 31.1
      },
      {
        "Altitude_ft": 17539,
        "Temp_c": -13.5,
        "Dewpoint_c": -20.5,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 30.9
      },
      {
        "Altitude_ft": 17559,
        "Temp_c": -13.5,
        "Dewpoint_c": -20.6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 30.7
      },
      {
        "Altitude_ft": 17575,
        "Temp_c": -13.5,
        "Dewpoint_c": -20.6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 30.5
      },
      {
        "Altitude_ft": 17595,
        "Temp_c": -13.6,
        "Dewpoint_c": -20.7,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 30.3
      },
      {
        "Altitude_ft": 17608,
        "Temp_c": -13.6,
        "Dewpoint_c": -20.8,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 30.1
      },
      {
        "Altitude_ft": 17625,
        "Temp_c": -13.6,
        "Dewpoint_c": -20.8,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 29.9
      },
      {
        "Altitude_ft": 17641,
        "Temp_c": -13.6,
        "Dewpoint_c": -20.9,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 29.7
      },
      {
        "Altitude_ft": 17657,
        "Temp_c": -13.6,
        "Dewpoint_c": -21,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 29.7
      },
      {
        "Altitude_ft": 17674,
        "Temp_c": -13.6,
        "Dewpoint_c": -21,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 29.5
      },
      {
        "Altitude_ft": 17684,
        "Temp_c": -13.6,
        "Dewpoint_c": -21.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 29.4
      },
      {
        "Altitude_ft": 17697,
        "Temp_c": -13.6,
        "Dewpoint_c": -21.1,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 29.2
      },
      {
        "Altitude_ft": 17710,
        "Temp_c": -13.6,
        "Dewpoint_c": -21.2,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 29
      },
      {
        "Altitude_ft": 17723,
        "Temp_c": -13.6,
        "Dewpoint_c": -21.3,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 28.8
      },
      {
        "Altitude_ft": 17736,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.3,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 28.6
      },
      {
        "Altitude_ft": 17753,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.4,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 17762,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.5,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17776,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.5,
        "Wind_Direction": 310,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17789,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.6,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17802,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.7,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17818,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.8,
        "Wind_Direction": 309,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17831,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.8,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17844,
        "Temp_c": -13.7,
        "Dewpoint_c": -21.9,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17858,
        "Temp_c": -13.7,
        "Dewpoint_c": -22,
        "Wind_Direction": 308,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17871,
        "Temp_c": -13.7,
        "Dewpoint_c": -22.1,
        "Wind_Direction": 307,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17884,
        "Temp_c": -13.7,
        "Dewpoint_c": -22.1,
        "Wind_Direction": 307,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17900,
        "Temp_c": -13.7,
        "Dewpoint_c": -22.2,
        "Wind_Direction": 307,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17917,
        "Temp_c": -13.7,
        "Dewpoint_c": -22.3,
        "Wind_Direction": 306,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17933,
        "Temp_c": -13.7,
        "Dewpoint_c": -22.4,
        "Wind_Direction": 306,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17946,
        "Temp_c": -13.7,
        "Dewpoint_c": -22.4,
        "Wind_Direction": 305,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17963,
        "Temp_c": -13.7,
        "Dewpoint_c": -22.5,
        "Wind_Direction": 305,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17979,
        "Temp_c": -13.8,
        "Dewpoint_c": -22.5,
        "Wind_Direction": 305,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 17995,
        "Temp_c": -13.8,
        "Dewpoint_c": -22.5,
        "Wind_Direction": 304,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18009,
        "Temp_c": -13.8,
        "Dewpoint_c": -22.6,
        "Wind_Direction": 304,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18025,
        "Temp_c": -13.8,
        "Dewpoint_c": -22.6,
        "Wind_Direction": 304,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18041,
        "Temp_c": -13.8,
        "Dewpoint_c": -22.7,
        "Wind_Direction": 303,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18054,
        "Temp_c": -13.9,
        "Dewpoint_c": -22.7,
        "Wind_Direction": 303,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18071,
        "Temp_c": -13.9,
        "Dewpoint_c": -22.8,
        "Wind_Direction": 303,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18084,
        "Temp_c": -13.9,
        "Dewpoint_c": -22.8,
        "Wind_Direction": 303,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18100,
        "Temp_c": -13.9,
        "Dewpoint_c": -22.9,
        "Wind_Direction": 303,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18114,
        "Temp_c": -13.9,
        "Dewpoint_c": -22.9,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.4
      },
      {
        "Altitude_ft": 18127,
        "Temp_c": -14,
        "Dewpoint_c": -23,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18143,
        "Temp_c": -14,
        "Dewpoint_c": -23,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18156,
        "Temp_c": -14,
        "Dewpoint_c": -23,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18173,
        "Temp_c": -14,
        "Dewpoint_c": -23.1,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18186,
        "Temp_c": -14.1,
        "Dewpoint_c": -23.1,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18202,
        "Temp_c": -14.1,
        "Dewpoint_c": -23.2,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18215,
        "Temp_c": -14.2,
        "Dewpoint_c": -23.2,
        "Wind_Direction": 302,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18232,
        "Temp_c": -14.2,
        "Dewpoint_c": -23.3,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18245,
        "Temp_c": -14.2,
        "Dewpoint_c": -23.3,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18261,
        "Temp_c": -14.3,
        "Dewpoint_c": -23.3,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18274,
        "Temp_c": -14.3,
        "Dewpoint_c": -23.4,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18291,
        "Temp_c": -14.3,
        "Dewpoint_c": -23.4,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18304,
        "Temp_c": -14.4,
        "Dewpoint_c": -23.5,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28.2
      },
      {
        "Altitude_ft": 18317,
        "Temp_c": -14.4,
        "Dewpoint_c": -23.5,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 18333,
        "Temp_c": -14.4,
        "Dewpoint_c": -23.6,
        "Wind_Direction": 301,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 18346,
        "Temp_c": -14.5,
        "Dewpoint_c": -23.6,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 18360,
        "Temp_c": -14.5,
        "Dewpoint_c": -23.6,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 18373,
        "Temp_c": -14.5,
        "Dewpoint_c": -23.7,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 18386,
        "Temp_c": -14.5,
        "Dewpoint_c": -23.7,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 18399,
        "Temp_c": -14.6,
        "Dewpoint_c": -23.8,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 28
      },
      {
        "Altitude_ft": 18412,
        "Temp_c": -14.6,
        "Dewpoint_c": -23.8,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 27.8
      },
      {
        "Altitude_ft": 18425,
        "Temp_c": -14.6,
        "Dewpoint_c": -23.9,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 27.8
      },
      {
        "Altitude_ft": 18442,
        "Temp_c": -14.7,
        "Dewpoint_c": -23.9,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 27.8
      },
      {
        "Altitude_ft": 18455,
        "Temp_c": -14.7,
        "Dewpoint_c": -23.9,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 27.8
      },
      {
        "Altitude_ft": 18468,
        "Temp_c": -14.7,
        "Dewpoint_c": -24,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 27.8
      },
      {
        "Altitude_ft": 18481,
        "Temp_c": -14.8,
        "Dewpoint_c": -24,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 27.6
      },
      {
        "Altitude_ft": 18494,
        "Temp_c": -14.8,
        "Dewpoint_c": -24.1,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.6
      },
      {
        "Altitude_ft": 18507,
        "Temp_c": -14.8,
        "Dewpoint_c": -24.1,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.6
      },
      {
        "Altitude_ft": 18520,
        "Temp_c": -14.8,
        "Dewpoint_c": -24.2,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.6
      },
      {
        "Altitude_ft": 18533,
        "Temp_c": -14.9,
        "Dewpoint_c": -24.2,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.6
      },
      {
        "Altitude_ft": 18547,
        "Temp_c": -14.9,
        "Dewpoint_c": -24.2,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.6
      },
      {
        "Altitude_ft": 18560,
        "Temp_c": -14.9,
        "Dewpoint_c": -24.3,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.4
      },
      {
        "Altitude_ft": 18573,
        "Temp_c": -15,
        "Dewpoint_c": -24.3,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.4
      },
      {
        "Altitude_ft": 18586,
        "Temp_c": -15,
        "Dewpoint_c": -24.3,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.4
      },
      {
        "Altitude_ft": 18599,
        "Temp_c": -15,
        "Dewpoint_c": -24.4,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.4
      },
      {
        "Altitude_ft": 18612,
        "Temp_c": -15,
        "Dewpoint_c": -24.4,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.4
      },
      {
        "Altitude_ft": 18625,
        "Temp_c": -15.1,
        "Dewpoint_c": -24.4,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.2
      },
      {
        "Altitude_ft": 18638,
        "Temp_c": -15.1,
        "Dewpoint_c": -24.5,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27.2
      },
      {
        "Altitude_ft": 18652,
        "Temp_c": -15.1,
        "Dewpoint_c": -24.5,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 27
      },
      {
        "Altitude_ft": 18665,
        "Temp_c": -15.2,
        "Dewpoint_c": -24.6,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 27
      },
      {
        "Altitude_ft": 18678,
        "Temp_c": -15.2,
        "Dewpoint_c": -24.6,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 27
      },
      {
        "Altitude_ft": 18691,
        "Temp_c": -15.2,
        "Dewpoint_c": -24.6,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.8
      },
      {
        "Altitude_ft": 18704,
        "Temp_c": -15.3,
        "Dewpoint_c": -24.7,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.8
      },
      {
        "Altitude_ft": 18717,
        "Temp_c": -15.3,
        "Dewpoint_c": -24.7,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 18730,
        "Temp_c": -15.3,
        "Dewpoint_c": -24.7,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 18747,
        "Temp_c": -15.4,
        "Dewpoint_c": -24.8,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 18760,
        "Temp_c": -15.4,
        "Dewpoint_c": -24.8,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 18773,
        "Temp_c": -15.5,
        "Dewpoint_c": -24.8,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 18789,
        "Temp_c": -15.5,
        "Dewpoint_c": -24.8,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 18802,
        "Temp_c": -15.5,
        "Dewpoint_c": -24.9,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 18816,
        "Temp_c": -15.6,
        "Dewpoint_c": -24.9,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 18832,
        "Temp_c": -15.6,
        "Dewpoint_c": -24.9,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 18845,
        "Temp_c": -15.6,
        "Dewpoint_c": -25,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 18858,
        "Temp_c": -15.7,
        "Dewpoint_c": -25,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18871,
        "Temp_c": -15.7,
        "Dewpoint_c": -25,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18885,
        "Temp_c": -15.8,
        "Dewpoint_c": -25.1,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18898,
        "Temp_c": -15.8,
        "Dewpoint_c": -25.1,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18911,
        "Temp_c": -15.8,
        "Dewpoint_c": -25.1,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18917,
        "Temp_c": -15.8,
        "Dewpoint_c": -25.2,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18937,
        "Temp_c": -15.9,
        "Dewpoint_c": -25.2,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18950,
        "Temp_c": -15.9,
        "Dewpoint_c": -25.2,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18967,
        "Temp_c": -16,
        "Dewpoint_c": -25.3,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18983,
        "Temp_c": -16,
        "Dewpoint_c": -25.3,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 18999,
        "Temp_c": -16,
        "Dewpoint_c": -25.3,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19016,
        "Temp_c": -16.1,
        "Dewpoint_c": -25.4,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19032,
        "Temp_c": -16.1,
        "Dewpoint_c": -25.4,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19049,
        "Temp_c": -16.1,
        "Dewpoint_c": -25.4,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19062,
        "Temp_c": -16.2,
        "Dewpoint_c": -25.5,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19078,
        "Temp_c": -16.2,
        "Dewpoint_c": -25.5,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19094,
        "Temp_c": -16.3,
        "Dewpoint_c": -25.5,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19111,
        "Temp_c": -16.3,
        "Dewpoint_c": -25.6,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19124,
        "Temp_c": -16.3,
        "Dewpoint_c": -25.6,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19137,
        "Temp_c": -16.4,
        "Dewpoint_c": -25.6,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19150,
        "Temp_c": -16.4,
        "Dewpoint_c": -25.6,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19163,
        "Temp_c": -16.4,
        "Dewpoint_c": -25.7,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19177,
        "Temp_c": -16.5,
        "Dewpoint_c": -25.7,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 25.9
      },
      {
        "Altitude_ft": 19190,
        "Temp_c": -16.5,
        "Dewpoint_c": -25.7,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19203,
        "Temp_c": -16.5,
        "Dewpoint_c": -25.8,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19216,
        "Temp_c": -16.6,
        "Dewpoint_c": -25.8,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19232,
        "Temp_c": -16.6,
        "Dewpoint_c": -25.8,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19245,
        "Temp_c": -16.6,
        "Dewpoint_c": -25.9,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19262,
        "Temp_c": -16.7,
        "Dewpoint_c": -25.9,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19275,
        "Temp_c": -16.7,
        "Dewpoint_c": -25.9,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19295,
        "Temp_c": -16.8,
        "Dewpoint_c": -25.9,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19311,
        "Temp_c": -16.8,
        "Dewpoint_c": -26,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19327,
        "Temp_c": -16.8,
        "Dewpoint_c": -26,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19347,
        "Temp_c": -16.8,
        "Dewpoint_c": -26,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19364,
        "Temp_c": -16.9,
        "Dewpoint_c": -26.1,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19380,
        "Temp_c": -16.9,
        "Dewpoint_c": -26.1,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19400,
        "Temp_c": -16.9,
        "Dewpoint_c": -26.1,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19419,
        "Temp_c": -17,
        "Dewpoint_c": -26.2,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19439,
        "Temp_c": -17,
        "Dewpoint_c": -26.2,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19455,
        "Temp_c": -17,
        "Dewpoint_c": -26.2,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19472,
        "Temp_c": -17.1,
        "Dewpoint_c": -26.3,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19488,
        "Temp_c": -17.1,
        "Dewpoint_c": -26.3,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19501,
        "Temp_c": -17.1,
        "Dewpoint_c": -26.3,
        "Wind_Direction": 293,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19518,
        "Temp_c": -17.2,
        "Dewpoint_c": -26.4,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19534,
        "Temp_c": -17.2,
        "Dewpoint_c": -26.4,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19547,
        "Temp_c": -17.2,
        "Dewpoint_c": -26.5,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19560,
        "Temp_c": -17.3,
        "Dewpoint_c": -26.5,
        "Wind_Direction": 294,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19577,
        "Temp_c": -17.3,
        "Dewpoint_c": -26.5,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19590,
        "Temp_c": -17.3,
        "Dewpoint_c": -26.6,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 26.6
      },
      {
        "Altitude_ft": 19603,
        "Temp_c": -17.3,
        "Dewpoint_c": -26.6,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19616,
        "Temp_c": -17.4,
        "Dewpoint_c": -26.7,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19629,
        "Temp_c": -17.4,
        "Dewpoint_c": -26.7,
        "Wind_Direction": 295,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19642,
        "Temp_c": -17.4,
        "Dewpoint_c": -26.7,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19656,
        "Temp_c": -17.5,
        "Dewpoint_c": -26.8,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19669,
        "Temp_c": -17.5,
        "Dewpoint_c": -26.8,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19682,
        "Temp_c": -17.5,
        "Dewpoint_c": -26.9,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19695,
        "Temp_c": -17.6,
        "Dewpoint_c": -26.9,
        "Wind_Direction": 296,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19705,
        "Temp_c": -17.6,
        "Dewpoint_c": -26.9,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19718,
        "Temp_c": -17.6,
        "Dewpoint_c": -26.9,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19731,
        "Temp_c": -17.6,
        "Dewpoint_c": -27,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19744,
        "Temp_c": -17.7,
        "Dewpoint_c": -27,
        "Wind_Direction": 297,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19757,
        "Temp_c": -17.7,
        "Dewpoint_c": -27,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19770,
        "Temp_c": -17.7,
        "Dewpoint_c": -27.1,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19780,
        "Temp_c": -17.8,
        "Dewpoint_c": -27.1,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19793,
        "Temp_c": -17.8,
        "Dewpoint_c": -27.1,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19806,
        "Temp_c": -17.8,
        "Dewpoint_c": -27.2,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19820,
        "Temp_c": -17.9,
        "Dewpoint_c": -27.2,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.4
      },
      {
        "Altitude_ft": 19833,
        "Temp_c": -17.9,
        "Dewpoint_c": -27.2,
        "Wind_Direction": 298,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19846,
        "Temp_c": -17.9,
        "Dewpoint_c": -27.3,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19859,
        "Temp_c": -18,
        "Dewpoint_c": -27.3,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19872,
        "Temp_c": -18,
        "Dewpoint_c": -27.4,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19885,
        "Temp_c": -18,
        "Dewpoint_c": -27.4,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19898,
        "Temp_c": -18.1,
        "Dewpoint_c": -27.5,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19911,
        "Temp_c": -18.1,
        "Dewpoint_c": -27.6,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19925,
        "Temp_c": -18.1,
        "Dewpoint_c": -27.6,
        "Wind_Direction": 299,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19938,
        "Temp_c": -18.2,
        "Dewpoint_c": -27.7,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 26.2
      },
      {
        "Altitude_ft": 19951,
        "Temp_c": -18.2,
        "Dewpoint_c": -27.7,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19964,
        "Temp_c": -18.2,
        "Dewpoint_c": -27.8,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19977,
        "Temp_c": -18.3,
        "Dewpoint_c": -27.9,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 19990,
        "Temp_c": -18.3,
        "Dewpoint_c": -27.9,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 26
      },
      {
        "Altitude_ft": 20003,
        "Temp_c": -18.3,
        "Dewpoint_c": -28,
        "Wind_Direction": 300,
        "Wind_Speed_kt": 26
      }
    ]
  },
  "generalForecast": {
    "@context": [
      "https://geojson.org/geojson-ld/geojson-context.jsonld",
      {
        "@version": "1.1",
        "wx": "https://api.weather.gov/ontology#",
        "geo": "http://www.opengis.net/ont/geosparql#",
        "unit": "http://codes.wmo.int/common/unit/",
        "@vocab": "https://api.weather.gov/ontology#"
      }
    ],
    "type": "Feature",
    "geometry": {
      "type": "Polygon",
      "coordinates": [
        [
          [
            -111.9704,
            40.7335
          ],
          [
            -111.974,
            40.7552
          ],
          [
            -112.0027,
            40.7525
          ],
          [
            -111.9991,
            40.7307
          ],
          [
            -111.9704,
            40.7335
          ]
        ]
      ]
    },
    "properties": {
      "units": "us",
      "forecastGenerator": "BaselineForecastGenerator",
      "generatedAt": "2026-12-11T01:38:47+00:00",
      "updateTime": "2026-12-10T18:41:12+00:00",
      "validTimes": "2026-12-10T12:00:00+00:00/P7DT13H",
      "elevation": {
        "unitCode": "wmoUnit:m",
        "value": 1278.9408
      },
      "periods": [
        {
          "number": 1,
          "name": "Tonight",
          "startTime": "2026-12-10T18:00:00-07:00",
          "endTime": "2026-12-11T06:00:00-07:00",
          "isDaytime": false,
          "temperature": 34,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 6
          },
          "windSpeed": "3 to 9 mph",
          "windDirection": "SSE",
          "icon": "https://api.weather.gov/icons/land/night/few?size=medium",
          "shortForecast": "Mostly Clear",
          "detailedForecast": "Mostly clear, with a low around 34. South southeast wind 3 to 9 mph."
        },
        {
          "number": 2,
          "name": "Friday",
          "startTime": "2026-12-11T06:00:00-07:00",
          "endTime": "2026-12-11T18:00:00-07:00",
          "isDaytime": true,
          "temperature": 41,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 48
          },
          "windSpeed": "3 to 12 mph",
          "windDirection": "NW",
          "icon": "https://api.weather.gov/icons/land/day/snow,50?size=medium",
          "shortForecast": "Chance Light Snow",
          "detailedForecast": "A chance of snow after 11am. Partly sunny. High near 41, with temperatures falling to around 35 in the afternoon. Northwest wind 3 to 12 mph. Chance of precipitation is 50%. New snow accumulation of less than half an inch possible."
        },
        {
          "number": 3,
          "name": "Friday Night",
          "startTime": "2026-12-11T18:00:00-07:00",
          "endTime": "2026-12-12T06:00:00-07:00",
          "isDaytime": false,
          "temperature": 26,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 69
          },
          "windSpeed": "2 to 7 mph",
          "windDirection": "W",
          "icon": "https://api.weather.gov/icons/land/night/snow,30/snow,70?size=medium",
          "shortForecast": "Light Snow Likely",
          "detailedForecast": "Snow likely. Mostly cloudy, with a low around 26. West wind 2 to 7 mph. Chance of precipitation is 70%. New snow accumulation of 1 to 3 inches possible."
        },
        {
          "number": 4,
          "name": "Saturday",
          "startTime": "2026-12-12T06:00:00-07:00",
          "endTime": "2026-12-12T18:00:00-07:00",
          "isDaytime": true,
          "temperature": 32,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 69
          },
          "windSpeed": "2 to 8 mph",
          "windDirection": "W",
          "icon": "https://api.weather.gov/icons/land/day/snow,70?size=medium",
          "shortForecast": "Light Snow Likely",
          "detailedForecast": "Snow likely. Mostly cloudy, with a high near 32. West wind 2 to 8 mph. Chance of precipitation is 70%. New snow accumulation of 1 to 3 inches possible."
        },
        {
          "number": 5,
          "name": "Saturday Night",
          "startTime": "2026-12-12T18:00:00-07:00",
          "endTime": "2026-12-13T06:00:00-07:00",
          "isDaytime": false,
          "temperature": 17,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 37
          },
          "windSpeed": "5 mph",
          "windDirection": "NE",
          "icon": "https://api.weather.gov/icons/land/night/snow,40/snow,20?size=medium",
          "shortForecast": "Chance Light Snow",
          "detailedForecast": "A chance of snow before 5am. Mostly cloudy, with a low around 17. Northeast wind around 5 mph. Chance of precipitation is 40%. New snow accumulation of less than half an inch possible."
        },
        {
          "number": 6,
          "name": "Sunday",
          "startTime": "2026-12-13T06:00:00-07:00",
          "endTime": "2026-12-13T18:00:00-07:00",
          "isDaytime": true,
          "temperature": 32,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 18
          },
          "windSpeed": "5 mph",
          "windDirection": "SE",
          "icon": "https://api.weather.gov/icons/land/day/bkn/snow,20?size=medium",
          "shortForecast": "Partly Sunny then Slight Chance Light Snow",
          "detailedForecast": "A slight chance of snow after 5pm. Partly sunny, with a high near 32. Chance of precipitation is 20%."
        },
        {
          "number": 7,
          "name": "Sunday Night",
          "startTime": "2026-12-13T18:00:00-07:00",
          "endTime": "2026-12-14T06:00:00-07:00",
          "isDaytime": false,
          "temperature": 25,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 32
          },
          "windSpeed": "5 mph",
          "windDirection": "SE",
          "icon": "https://api.weather.gov/icons/land/night/snow,30?size=medium",
          "shortForecast": "Chance Light Snow",
          "detailedForecast": "A chance of snow. Mostly cloudy, with a low around 25."
        },
        {
          "number": 8,
          "name": "Monday",
          "startTime": "2026-12-14T06:00:00-07:00",
          "endTime": "2026-12-14T18:00:00-07:00",
          "isDaytime": true,
          "temperature": 38,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 32
          },
          "windSpeed": "5 mph",
          "windDirection": "SSE",
          "icon": "https://api.weather.gov/icons/land/day/snow,30/snow,20?size=medium",
          "shortForecast": "Chance Light Snow",
          "detailedForecast": "A chance of snow. Mostly cloudy, with a high near 38."
        },
        {
          "number": 9,
          "name": "Monday Night",
          "startTime": "2026-12-14T18:00:00-07:00",
          "endTime": "2026-12-15T06:00:00-07:00",
          "isDaytime": false,
          "temperature": 29,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 18
          },
          "windSpeed": "6 mph",
          "windDirection": "SSE",
          "icon": "https://api.weather.gov/icons/land/night/snow,20/bkn?size=medium",
          "shortForecast": "Slight Chance Light Snow then Mostly Cloudy",
          "detailedForecast": "A slight chance of snow before 11pm. Mostly cloudy, with a low around 29."
        },
        {
          "number": 10,
          "name": "Tuesday",
          "startTime": "2026-12-15T06:00:00-07:00",
          "endTime": "2026-12-15T18:00:00-07:00",
          "isDaytime": true,
          "temperature": 41,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 11
          },
          "windSpeed": "5 mph",
          "windDirection": "SE",
          "icon": "https://api.weather.gov/icons/land/day/sct?size=medium",
          "shortForecast": "Mostly Sunny",
          "detailedForecast": "Mostly sunny, with a high near 41."
        },
        {
          "number": 11,
          "name": "Tuesday Night",
          "startTime": "2026-12-15T18:00:00-07:00",
          "endTime": "2026-12-16T06:00:00-07:00",
          "isDaytime": false,
          "temperature": 26,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 5
          },
          "windSpeed": "3 mph",
          "windDirection": "ESE",
          "icon": "https://api.weather.gov/icons/land/night/sct?size=medium",
          "shortForecast": "Partly Cloudy",
          "detailedForecast": "Partly cloudy, with a low around 26."
        },
        {
          "number": 12,
          "name": "Wednesday",
          "startTime": "2026-12-16T06:00:00-07:00",
          "endTime": "2026-12-16T18:00:00-07:00",
          "isDaytime": true,
          "temperature": 40,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 0
          },
          "windSpeed": "2 mph",
          "windDirection": "SE",
          "icon": "https://api.weather.gov/icons/land/day/sct?size=medium",
          "shortForecast": "Mostly Sunny",
          "detailedForecast": "Mostly sunny, with a high near 40."
        },
        {
          "number": 13,
          "name": "Wednesday Night",
          "startTime": "2026-12-16T18:00:00-07:00",
          "endTime": "2026-12-17T06:00:00-07:00",
          "isDaytime": false,
          "temperature": 27,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 18
          },
          "windSpeed": "2 mph",
          "windDirection": "SE",
          "icon": "https://api.weather.gov/icons/land/night/sct/snow,20?size=medium",
          "shortForecast": "Partly Cloudy then Slight Chance Light Snow",
          "detailedForecast": "A slight chance of snow after 5am. Partly cloudy, with a low around 27."
        },
        {
          "number": 14,
          "name": "Thursday",
          "startTime": "2026-12-17T06:00:00-07:00",
          "endTime": "2026-12-17T18:00:00-07:00",
          "isDaytime": true,
          "temperature": 39,
          "temperatureUnit": "F",
          "temperatureTrend": null,
          "probabilityOfPrecipitation": {
            "unitCode": "wmoUnit:percent",
            "value": 21
          },
          "windSpeed": "3 mph",
          "windDirection": "WSW",
          "icon": "https://api.weather.gov/icons/land/day/snow,20?size=medium",
          "shortForecast": "Slight Chance Light Snow",
          "detailedForecast": "A slight chance of snow before 2pm, then a slight chance of rain and snow. Partly sunny, with a high near 39."
        }
      ]
    }
  },
  "timeSeries": {
    "STATION": [
      {
        "ID": "53",
        "STID": "KSLC",
        "NAME": "Salt Lake City, Salt Lake City International Airport",
        "ELEVATION": "4226.0",
        "LATITUDE": "40.77069",
        "LONGITUDE": "-111.96503",
        "STATUS": "ACTIVE",
        "MNET_ID": "1",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "4235.6",
        "PERIOD_OF_RECORD": {
          "start": "1997-01-01T00:00:00Z",
          "end": "2026-12-11T03:35:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "altimeter": {
            "altimeter_set_1": {}
          },
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T19:50:00-0700",
            "2026-12-10T19:54:00-0700",
            "2026-12-10T19:55:00-0700",
            "2026-12-10T20:00:00-0700",
            "2026-12-10T20:05:00-0700",
            "2026-12-10T20:10:00-0700",
            "2026-12-10T20:15:00-0700",
            "2026-12-10T20:20:00-0700",
            "2026-12-10T20:25:00-0700",
            "2026-12-10T20:30:00-0700",
            "2026-12-10T20:35:00-0700",
            "2026-12-10T20:40:00-0700",
            "2026-12-10T20:40:00-0700"
          ],
          "altimeter_set_1": [
            30.08,
            30.08,
            30.08,
            30.08,
            30.08,
            30.08,
            30.08,
            30.08,
            30.08,
            30.07,
            30.07,
            30.07
          ],
          "air_temp_set_1": [
            44.6,
            42.98,
            44.6,
            44.6,
            44.6,
            44.6,
            42.8,
            44.6,
            42.8,
            39.2,
            37.4,
            37.4
          ],
          "wind_speed_set_1": [
            5.75,
            4.6,
            4.6,
            3.45,
            5.75,
            4.6,
            4.6,
            3.45,
            3.45,
            5.75,
            4.6,
            3.45,
            3.45
          ],
          "wind_direction_set_1": [
            150,
            160,
            150,
            160,
            150,
            130,
            130,
            120,
            60,
            350,
            310,
            350,
            350
          ],
          "wind_gust_set_1": [
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "54",
        "STID": "KSVR",
        "NAME": "South Valley Regional Airport",
        "ELEVATION": "4596.0",
        "LATITUDE": "40.61960",
        "LONGITUDE": "-111.99016",
        "STATUS": "ACTIVE",
        "MNET_ID": "1",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "4603.0",
        "PERIOD_OF_RECORD": {
          "start": "1997-01-01T00:00:00Z",
          "end": "2026-12-11T03:35:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "altimeter": {
            "altimeter_set_1": {}
          },
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T16:55:00-0700",
            "2026-12-10T17:15:00-0700",
            "2026-12-10T17:35:00-0700",
            "2026-12-10T17:55:00-0700",
            "2026-12-10T18:15:00-0700",
            "2026-12-10T18:35:00-0700",
            "2026-12-10T18:55:00-0700",
            "2026-12-10T19:15:00-0700",
            "2026-12-10T19:35:00-0700",
            "2026-12-10T19:55:00-0700",
            "2026-12-10T20:15:00-0700",
            "2026-12-10T20:35:00-0700",
            "2026-12-10T20:35:00-0700"
          ],
          "altimeter_set_1": [
            30.19,
            30.18,
            30.17,
            30.16,
            30.13,
            30.13,
            30.11,
            30.1,
            30.09,
            30.09,
            30.08,
            30.08
          ],
          "air_temp_set_1": [
            44.6,
            44.6,
            41,
            42.8,
            44.6,
            44.6,
            44.6,
            42.8,
            44.6,
            42.8,
            42.8,
            42.8
          ],
          "wind_speed_set_1": [
            12.66,
            12.66,
            8.06,
            10.36,
            21.86,
            16.11,
            20.71,
            21.86,
            23.02,
            21.86,
            16.11,
            14.96,
            14.96
          ],
          "wind_direction_set_1": [
            180,
            190,
            190,
            180,
            200,
            200,
            190,
            190,
            180,
            180,
            190,
            180,
            180
          ],
          "wind_gust_set_1": [
            null,
            null,
            null,
            null,
            null,
            null,
            25.32,
            25.32,
            27.62,
            null,
            24.17,
            null,
            null
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "477",
        "STID": "UT5",
        "NAME": "MOUTH PARLEYS",
        "ELEVATION": "4853.0",
        "LATITUDE": "40.7122",
        "LONGITUDE": "-111.8019",
        "STATUS": "ACTIVE",
        "MNET_ID": "4",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "4868.8",
        "PERIOD_OF_RECORD": {
          "start": "1997-03-27T00:00:00Z",
          "end": "2026-12-10T21:10:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T12:20:00-0700",
            "2026-12-10T12:30:00-0700",
            "2026-12-10T12:40:00-0700",
            "2026-12-10T12:50:00-0700",
            "2026-12-10T13:00:00-0700",
            "2026-12-10T13:10:00-0700",
            "2026-12-10T13:20:00-0700",
            "2026-12-10T13:30:00-0700",
            "2026-12-10T13:40:00-0700",
            "2026-12-10T13:50:00-0700",
            "2026-12-10T14:00:00-0700",
            "2026-12-10T14:10:00-0700",
            "2026-12-10T14:10:00-0700"
          ],
          "air_temp_set_1": [
            45.37,
            45.91,
            46.69,
            47.13,
            46.72,
            47.25,
            47.51,
            48.12,
            47.71,
            48.39,
            48.95,
            48.95
          ],
          "wind_speed_set_1": [
            3.79,
            1.07,
            1.27,
            2.2,
            4.26,
            5.72,
            3.5,
            3.03,
            4.33,
            3.76,
            4.04,
            2.67,
            2.67
          ],
          "wind_direction_set_1": [
            235.3,
            203.3,
            188.9,
            212.6,
            237.7,
            253.3,
            249.9,
            198.2,
            256.6,
            190.5,
            240.5,
            254.4,
            254.4
          ],
          "wind_gust_set_1": [
            5.48,
            5.91,
            5.04,
            5.48,
            6.13,
            7.24,
            5.7,
            5.91,
            7.24,
            5.91,
            6.13,
            5.91,
            5.91
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "528",
        "STID": "AMB",
        "NAME": "ALTA - MT BALDY",
        "ELEVATION": "11066.0",
        "LATITUDE": "40.5677",
        "LONGITUDE": "-111.6374",
        "STATUS": "ACTIVE",
        "MNET_ID": "6",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "10964.6",
        "PERIOD_OF_RECORD": {
          "start": "1998-11-21T00:00:00Z",
          "end": "2026-12-11T03:00:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T15:00:00-0700",
            "2026-12-10T16:00:00-0700",
            "2026-12-10T17:00:00-0700",
            "2026-12-10T18:00:00-0700",
            "2026-12-10T19:00:00-0700",
            "2026-12-10T20:00:00-0700",
            "2026-12-10T20:00:00-0700"
          ],
          "air_temp_set_1": [
            25.9,
            24.4,
            23.9,
            22.9,
            23.6,
            25.1
          ],
          "wind_speed_set_1": [
            10.7,
            12.5,
            17,
            12,
            20.4,
            37,
            37
          ],
          "wind_direction_set_1": [
            241.8,
            224.8,
            224.1,
            211,
            196.4,
            209.9,
            209.9
          ],
          "wind_gust_set_1": [
            18,
            21.09,
            28.6,
            32.1,
            43.8,
            48.19,
            48.19
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "534",
        "STID": "OGP",
        "NAME": "SNOWBASIN - MOUNT OGDEN",
        "ELEVATION": "9570.0",
        "LATITUDE": "41.200",
        "LONGITUDE": "-111.881",
        "STATUS": "ACTIVE",
        "MNET_ID": "8",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "9340.6",
        "PERIOD_OF_RECORD": {
          "start": "1997-01-01T00:00:00Z",
          "end": "2026-12-11T03:30:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T18:00:00-0700",
            "2026-12-10T18:15:00-0700",
            "2026-12-10T18:30:00-0700",
            "2026-12-10T18:45:00-0700",
            "2026-12-10T19:00:00-0700",
            "2026-12-10T19:15:00-0700",
            "2026-12-10T19:30:00-0700",
            "2026-12-10T19:45:00-0700",
            "2026-12-10T20:00:00-0700",
            "2026-12-10T20:15:00-0700",
            "2026-12-10T20:30:00-0700",
            "2026-12-10T20:45:00-0700",
            "2026-12-10T20:45:00-0700"
          ],
          "air_temp_set_1": [
            27.81,
            28.36,
            28.48,
            28.97,
            28.97,
            28.72,
            28.36,
            28.36,
            28.54,
            28.23,
            28.11,
            28.36
          ],
          "wind_speed_set_1": [
            32.67,
            33.94,
            34.36,
            33.75,
            33.93,
            35.96,
            37.88,
            39.92,
            41.35,
            40.99,
            42.36,
            41.01,
            41.01
          ],
          "wind_direction_set_1": [
            203.8,
            201.7,
            200.8,
            204.6,
            200.3,
            202.3,
            199.4,
            196.5,
            197.5,
            197.8,
            198.2,
            201,
            201
          ],
          "wind_gust_set_1": [
            36.3,
            38.49,
            37.79,
            36.19,
            38,
            39.5,
            42.09,
            45.4,
            46.79,
            47.6,
            46.4,
            45.4,
            45.4
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "538",
        "STID": "HDP",
        "NAME": "Hidden Peak",
        "ELEVATION": "11000.0",
        "LATITUDE": "40.56106",
        "LONGITUDE": "-111.64522",
        "STATUS": "ACTIVE",
        "MNET_ID": "86",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "10971.1",
        "PERIOD_OF_RECORD": {
          "start": "1997-01-01T00:00:00Z",
          "end": "2026-12-11T03:30:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T17:45:00-0700",
            "2026-12-10T18:00:00-0700",
            "2026-12-10T18:15:00-0700",
            "2026-12-10T18:30:00-0700",
            "2026-12-10T18:45:00-0700",
            "2026-12-10T19:00:00-0700",
            "2026-12-10T19:15:00-0700",
            "2026-12-10T19:30:00-0700",
            "2026-12-10T19:45:00-0700",
            "2026-12-10T20:00:00-0700",
            "2026-12-10T20:15:00-0700",
            "2026-12-10T20:30:00-0700",
            "2026-12-10T20:30:00-0700"
          ],
          "air_temp_set_1": [
            25,
            26,
            27,
            28,
            29,
            29,
            29,
            30,
            29,
            29,
            28,
            29
          ],
          "wind_speed_set_1": [
            3,
            7,
            19,
            34.99,
            36,
            41.99,
            47,
            55,
            54,
            47,
            45,
            54,
            54
          ],
          "wind_direction_set_1": [
            202.5,
            202.5,
            225,
            225,
            225,
            225,
            225,
            225,
            247.5,
            247.5,
            225,
            225,
            225
          ],
          "wind_gust_set_1": [
            17,
            18,
            49,
            59,
            50.99,
            58,
            65,
            68.99,
            70.99,
            66,
            66,
            68.99,
            68.99
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "2524",
        "STID": "FPS",
        "NAME": "Flight Park South",
        "ELEVATION": "5202.0",
        "LATITUDE": "40.45689",
        "LONGITUDE": "-111.90483",
        "STATUS": "ACTIVE",
        "MNET_ID": "153",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "5154.2",
        "PERIOD_OF_RECORD": {
          "start": "2010-11-23T00:00:00Z",
          "end": "2026-12-11T03:40:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          },
          "altimeter": {
            "altimeter_set_1d": {
              "derived_from": [
                "pressure_set_1"
              ]
            }
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T19:50:00-0700",
            "2026-12-10T19:55:00-0700",
            "2026-12-10T20:00:00-0700",
            "2026-12-10T20:05:00-0700",
            "2026-12-10T20:10:00-0700",
            "2026-12-10T20:15:00-0700",
            "2026-12-10T20:20:00-0700",
            "2026-12-10T20:25:00-0700",
            "2026-12-10T20:30:00-0700",
            "2026-12-10T20:35:00-0700",
            "2026-12-10T20:40:00-0700",
            "2026-12-10T20:45:00-0700",
            "2026-12-10T20:45:00-0700"
          ],
          "air_temp_set_1": [
            36.78,
            36.71,
            36.65,
            36.9,
            37.07,
            37.68,
            39.18,
            41.07,
            41.76,
            42.18,
            42.68,
            42.86
          ],
          "wind_speed_set_1": [
            24.38,
            23.27,
            23.17,
            22.95,
            23.43,
            23.49,
            23.36,
            23.48,
            24.77,
            25.59,
            27.76,
            26.62,
            26.62
          ],
          "wind_direction_set_1": [
            179.41,
            177.43,
            178.44,
            179.52,
            177.36,
            167.24,
            160.13,
            158.47,
            154.74,
            157.28,
            153.92,
            154.49,
            154.49
          ],
          "wind_gust_set_1": [
            25.68,
            24.55,
            24.55,
            25.25,
            25.95,
            26.56,
            27.14,
            26.96,
            26.96,
            31.04,
            32.08,
            29.15,
            29.15
          ],
          "altimeter_set_1d": [
            30.2,
            30.2,
            30.2,
            30.2,
            30.19,
            30.19,
            30.19,
            30.19,
            30.19,
            30.18,
            30.18,
            30.18
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "22477",
        "STID": "BRW",
        "NAME": "BRIGHTON GREAT WESTERN",
        "ELEVATION": "10565.0",
        "LATITUDE": "40.59230",
        "LONGITUDE": "-111.56160",
        "STATUS": "ACTIVE",
        "MNET_ID": "6",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "10436.4",
        "PERIOD_OF_RECORD": {
          "start": "2007-12-18T00:00:00Z",
          "end": "2026-12-11T03:00:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T17:15:00-0700",
            "2026-12-10T17:30:00-0700",
            "2026-12-10T17:45:00-0700",
            "2026-12-10T18:00:00-0700",
            "2026-12-10T18:15:00-0700",
            "2026-12-10T18:30:00-0700",
            "2026-12-10T18:45:00-0700",
            "2026-12-10T19:00:00-0700",
            "2026-12-10T19:15:00-0700",
            "2026-12-10T19:30:00-0700",
            "2026-12-10T19:45:00-0700",
            "2026-12-10T20:00:00-0700",
            "2026-12-10T20:00:00-0700"
          ],
          "air_temp_set_1": [
            29.83,
            29.76,
            30.17,
            29.5,
            28.61,
            27.9,
            27.92,
            28.16,
            27.77,
            28.23,
            28.11,
            27.92
          ],
          "wind_speed_set_1": [
            16.17,
            15.6,
            19.49,
            20,
            19.87,
            18.1,
            16.94,
            18.5,
            16.48,
            21.21,
            17.86,
            21.64,
            21.64
          ],
          "wind_direction_set_1": [
            210.6,
            206.3,
            208.7,
            210.8,
            205,
            207.5,
            194,
            193.9,
            196.8,
            200.7,
            208.5,
            189.7,
            189.7
          ],
          "wind_gust_set_1": [
            25.34,
            23.47,
            25.63,
            27.5,
            28.84,
            26.38,
            28.69,
            28.09,
            28.39,
            29.29,
            29.66,
            32.27,
            32.27
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "29319",
        "STID": "D6120",
        "NAME": "DW6120 Sandy",
        "ELEVATION": "5152.89",
        "LATITUDE": "40.55200",
        "LONGITUDE": "-111.80333",
        "STATUS": "ACTIVE",
        "MNET_ID": "65",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "5160.8",
        "PERIOD_OF_RECORD": {
          "start": "2010-11-03T00:00:00Z",
          "end": "2026-12-11T03:30:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "altimeter": {
            "altimeter_set_1": {}
          },
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T18:00:00-0700",
            "2026-12-10T18:15:00-0700",
            "2026-12-10T18:30:00-0700",
            "2026-12-10T18:45:00-0700",
            "2026-12-10T19:00:00-0700",
            "2026-12-10T19:15:00-0700",
            "2026-12-10T19:30:00-0700",
            "2026-12-10T19:45:00-0700",
            "2026-12-10T20:00:00-0700",
            "2026-12-10T20:15:00-0700",
            "2026-12-10T20:30:00-0700",
            "2026-12-10T20:45:00-0700",
            "2026-12-10T20:45:00-0700"
          ],
          "altimeter_set_1": [
            30.34,
            30.34,
            30.32,
            30.31,
            30.31,
            30.29,
            30.28,
            30.28,
            30.27,
            30.25,
            30.25,
            30.24
          ],
          "air_temp_set_1": [
            42,
            41,
            41,
            41,
            41,
            40,
            40,
            45,
            44,
            50,
            46,
            55
          ],
          "wind_speed_set_1": [
            5,
            2,
            3,
            3,
            1,
            3,
            5,
            3,
            5,
            15,
            2,
            22,
            22
          ],
          "wind_direction_set_1": [
            103,
            223,
            214,
            30,
            286,
            351,
            222,
            229,
            94,
            257,
            306,
            115,
            115
          ],
          "wind_gust_set_1": [
            7,
            10,
            5,
            11,
            8,
            6,
            8,
            18,
            23,
            37,
            16,
            38,
            38
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "44023",
        "STID": "REY",
        "NAME": "Reynolds Peak",
        "ELEVATION": "9400.0",
        "LATITUDE": "40.662117",
        "LONGITUDE": "-111.646764",
        "STATUS": "ACTIVE",
        "MNET_ID": "6",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "9360.2",
        "PERIOD_OF_RECORD": {
          "start": "2014-11-23T09:23:00Z",
          "end": "2026-12-10T21:00:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {},
            "wind_speed_set_2": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {},
            "wind_direction_set_2": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T12:10:00-0700",
            "2026-12-10T12:20:00-0700",
            "2026-12-10T12:30:00-0700",
            "2026-12-10T12:40:00-0700",
            "2026-12-10T12:50:00-0700",
            "2026-12-10T13:00:00-0700",
            "2026-12-10T13:10:00-0700",
            "2026-12-10T13:20:00-0700",
            "2026-12-10T13:30:00-0700",
            "2026-12-10T13:40:00-0700",
            "2026-12-10T13:50:00-0700",
            "2026-12-10T14:00:00-0700",
            "2026-12-10T14:00:00-0700"
          ],
          "air_temp_set_1": [
            34.02,
            34.21,
            34.28,
            34.25,
            34.19,
            34.64,
            34.82,
            35.09,
            35.4,
            35.38,
            35.28,
            35.33
          ],
          "wind_speed_set_1": [
            9.16,
            9.72,
            8.27,
            9.75,
            9.85,
            11.3,
            10.77,
            9.19,
            8.35,
            9.27,
            8.56,
            8.78,
            8.78
          ],
          "wind_direction_set_1": [
            214.7,
            213.8,
            192,
            205.7,
            194,
            198.4,
            194.3,
            196.1,
            188.1,
            195.7,
            194.9,
            199.9,
            199.9
          ],
          "wind_gust_set_1": [
            12.42,
            14.16,
            13.16,
            14.77,
            15.4,
            16.15,
            16.39,
            13.53,
            14.77,
            12.92,
            13.04,
            11.92,
            11.92
          ],
          "wind_speed_set_2": [
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null
          ],
          "wind_direction_set_2": [
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      },
      {
        "ID": "63736",
        "STID": "UTOLY",
        "NAME": "I-215 at Olympus Cove",
        "ELEVATION": "4972.0",
        "LATITUDE": "40.6826",
        "LONGITUDE": "-111.7973",
        "STATUS": "ACTIVE",
        "MNET_ID": "4",
        "STATE": "UT",
        "COUNTRY": "US",
        "TIMEZONE": "America/Denver",
        "ELEV_DEM": "4973.8",
        "PERIOD_OF_RECORD": {
          "start": "2017-11-30T05:25:00Z",
          "end": "2026-12-10T21:10:00Z"
        },
        "UNITS": {
          "position": "ft",
          "elevation": "ft"
        },
        "SENSOR_VARIABLES": {
          "air_temp": {
            "air_temp_set_1": {}
          },
          "wind_speed": {
            "wind_speed_set_1": {}
          },
          "wind_direction": {
            "wind_direction_set_1": {}
          },
          "wind_gust": {
            "wind_gust_set_1": {}
          }
        },
        "OBSERVATIONS": {
          "date_time": [
            "2026-12-10T12:20:00-0700",
            "2026-12-10T12:30:00-0700",
            "2026-12-10T12:40:00-0700",
            "2026-12-10T12:50:00-0700",
            "2026-12-10T13:00:00-0700",
            "2026-12-10T13:10:00-0700",
            "2026-12-10T13:20:00-0700",
            "2026-12-10T13:30:00-0700",
            "2026-12-10T13:40:00-0700",
            "2026-12-10T13:50:00-0700",
            "2026-12-10T14:00:00-0700",
            "2026-12-10T14:10:00-0700",
            "2026-12-10T14:10:00-0700"
          ],
          "air_temp_set_1": [
            48.2,
            47.91,
            48.31,
            47.55,
            47.81,
            48.74,
            49.95,
            50.16,
            50.35,
            50.2,
            50.64,
            51.11
          ],
          "wind_speed_set_1": [
            0.78,
            1.02,
            0.03,
            2.53,
            1.43,
            1.28,
            1.62,
            1.34,
            1.12,
            2.6,
            1.93,
            1.16,
            1.16
          ],
          "wind_direction_set_1": [
            280.2,
            275.7,
            169.4,
            226.6,
            212.8,
            338.6,
            155.7,
            139.6,
            83.6,
            297.2,
            319,
            149.6,
            149.6
          ],
          "wind_gust_set_1": [
            2.19,
            3.73,
            3.29,
            4.38,
            3.95,
            3.95,
            3.51,
            2.85,
            4.6,
            5.48,
            5.04,
            3.51,
            3.51
          ]
        },
        "QC_FLAGGED": false,
        "RESTRICTED": false,
        "RESTRICTED_METADATA": false
      }
    ],
    "SUMMARY": {
      "NUMBER_OF_OBJECTS": 11,
      "RESPONSE_CODE": 1,
      "RESPONSE_MESSAGE": "OK",
      "METADATA_QUERY_TIME": "20.9 ms",
      "METADATA_PARSE_TIME": "0.3 ms",
      "TOTAL_METADATA_TIME": "21.2 ms",
      "DATA_QUERY_TIME": "7.3 ms",
      "QC_QUERY_TIME": "0.0 ms",
      "DATA_PARSE_TIME": "9.2 ms",
      "TOTAL_DATA_TIME": "16.5 ms",
      "TOTAL_TIME": "37.7 ms",
      "VERSION": "2.41.0"
    },
    "QC_SUMMARY": {
      "QC_CHECKS_APPLIED": [
        "sl_range_check"
      ],
      "TOTAL_OBSERVATIONS_FLAGGED": 0,
      "PERCENT_OF_TOTAL_OBSERVATIONS_FLAGGED": 0
    },
    "UNITS": {
      "position": "ft",
      "elevation": "ft",
      "altimeter": "INHG",
      "air_temp": "Fahrenheit",
      "wind_speed": "Miles/hour",
      "wind_direction": "Degrees",
      "wind_gust": "Miles/hour"
    }
  },
  "sunsetTime": {
    "date": "2026-12-10",
    "tzid": "America/Denver",
    "utc_offset": "-07:00",
    "lat": 40.77069,
    "lng": -111.96503,
    "sunrise": "2026-12-10T07:41:14-07:00",
    "sunset": "2026-12-10T17:00:13-07:00",
    "solar_noon": "2026-12-10T12:20:48-07:00",
    "day_length": 33539,
    "sun_status": "normal",
    "civil_twilight_begin": "2026-12-10T07:10:23-07:00",
    "civil_twilight_end": "2026-12-10T17:31:03-07:00",
    "nautical_twilight_begin": "2026-12-10T06:36:01-07:00",
    "nautical_twilight_end": "2026-12-10T18:05:25-07:00",
    "astronomical_twilight_begin": "2026-12-10T06:02:45-07:00",
    "astronomical_twilight_end": "2026-12-10T18:38:41-07:00",
    "dawn": "2026-12-10T07:10:23-07:00",
    "dusk": "2026-12-10T17:31:03-07:00",
    "first_light": "2026-12-10T06:02:45-07:00",
    "last_light": "2026-12-10T18:38:41-07:00",
    "golden_hour": {
      "morning": {
        "begin": "2026-12-10T07:22:10-07:00",
        "end": "2026-12-10T08:24:42-07:00"
      },
      "evening": {
        "begin": "2026-12-10T16:16:45-07:00",
        "end": "2026-12-10T17:19:17-07:00"
      }
    },
    "blue_hour": {
      "morning": {
        "begin": "2026-12-10T07:10:23-07:00",
        "end": "2026-12-10T07:22:10-07:00"
      },
      "evening": {
        "begin": "2026-12-10T17:19:17-07:00",
        "end": "2026-12-10T17:31:03-07:00"
      }
    },
    "solar_position": {
      "sunrise_azimuth": 120.15,
      "sunset_azimuth": 239.8,
      "solar_noon_azimuth": 180,
      "solar_noon_altitude": 26.27
    },
    "moonrise": "2026-12-10T09:23:51-07:00",
    "moonset": "2026-12-10T18:15:47-07:00",
    "moon_phase": "New Moon",
    "moon_illumination": 2.84
  },
  "areaForecast": {
    "@context": {
      "@version": "1.1",
      "@vocab": "https://api.weather.gov/ontology#"
    },
    "@id": "https://api.weather.gov/products/0f4cf760-8ec1-498c-84d3-ce81852adae5",
    "id": "0f4cf760-8ec1-498c-84d3-ce81852adae5",
    "wmoCollectiveId": "FXUS65",
    "issuingOffice": "KSLC",
    "issuanceTime": "2026-12-11T00:44:00+00:00",
    "productCode": "AFD",
    "productName": "Area Forecast Discussion",
    "productText": "\n000\nFXUS65 KSLC 110044\nAFDSLC\n\nArea Forecast Discussion\nNational Weather Service Salt Lake City UT\n544 PM MST Thu Dec 10 2026\n\n.KEY MESSAGES, Issued 148 PM MST Thu Dec 10 2026...\n\n\n- Confidence continues to increase regarding an impactful winter \nsystem Friday-Saturday across northern Utah.\n\n- Valley snowfall is expected Friday afternoon, potentially \nimpacting the Friday evening commute.\n\n- A lake effect snow band is expected to develop off the Great Salt \nLake Friday evening, with Davis county seeing impacts first. This \nband will shift south to Salt Lake County overnight potentially \nyielding impactful snowfall accumulations. \n\n- Another storm is expected Sunday, though some uncertainty \nsurrounding moisture quality has led to some model spread at this \ntime. \n\n\n&&\n\n.DISCUSSION, Issued 148 PM MST Thu Dec 10 2026...\n Currently, a large mid-level trough remains \nsituated across much of the eastern CONUS with flow across the\nGreat Basin slowly becoming westerly as a trough nudges into the\nPacific NW. This will serve to tighten the pressure gradient\nnotably this afternoon, with gusty winds out of the southwest\nbeginning to develop this afternoon and continually increasing\nthrough the evening tonight.\n\nAhead of the trough, 700mb temperatures will begin to cool \nsubstantially through Friday morning into the afternoon hours. Just \nbefore noon on Friday, guidance indicates 700mb temperatures ranging \nfrom -7C to -9C, placing snow levels just above or below nearly all \nvalley floors across northern UT ahead of an approaching cold front. \nGuidance has tapered off regarding the snow squall threat compared \nto yesterday, partially owing to displacement of favorable upper jet \ndynamics as the front approaches the Wasatch Front. As such, \nfrontolysis is expected to occur shortly after traversing the Great \nSalt Lake, with a weaker band of snow showers approaching. Some \nareas may still see heavier snowfall rates, though it appears less \npotent compared to prior forecast cycles. \n\nFollowing the passage of the cold front, northwest flow will stream \ninto northern Utah with a convergence zone setting up over the Great \nSalt Lake into the Wasatch Front. Confidence regarding this band \nsetting up over Salt Lake county has increased, though southern \nportions of Davis county will see the lake effect band develop \nfirst before it shifts south. A brief lull for a few hours is \nexpected in the post- frontal environment, with the band likely \ndeveloping in the mid- to-late evening hours. Hi-res guidance has \nbeen consistently modeling a lake effect snow band that looks to \npersist into Saturday afternoon/early evening, with some hefty \ntotals materializing along this feature. However, high uncertainty\nremains regarding the location of this feature, where/if it will \nmove, and how long it will remain in one place. This is a \ndifficult forecast as, for example, one location may see snowfall \n90th percentile snowfall totals in Salt Lake county and 10th \npercentile snowfall totals in Davis county. These locations will \nbe ironed out in future forecast once more hi-res data comes in. \nCurrently, snowfall totals for Salt Lake county ranges from 3-6\" \nwith east benches potentially seeing amounts as high as 8-10\". \n\nAdvisory level accumulations are possible across our northern \nmountains, though primarily the Cottonwoods as most of the snowfall \naccumulations look to develop as a result of the lake effect band \nversus synoptically driven. Current amounts across the Cottonwoods \nlook to range from 5-9\" with locally higher amounts in excess of 12\" \nacross the Upper Cottonwoods. \n\nAnother system looks to impact northern UT and southwest WY on \nSunday, though moisture quality is forecast to remain weaker \nyielding less snowfall accumulations. There is a 30-40% chance of \nreaching and perhaps exceeding advisory criteria in the Cottonwoods \nand Bear River Mountains, and will be worth watching in future \nforecasts. \n\n\n&&\n\n.AVIATION...\nKSLC...Southerly winds will persist into Friday morning before a \ncold front brings gusty northwest winds after 16-17z. Precipitation \nwill lag behind the front by 1-2 hours, and may begin as rain, but \nis expected to quickly transition to snow. VFR conditions will \nprevail until dropping to MVFR to IFR after 17-18z Friday. The snow \nwill largely taper off after 00z, with conditions improving to VFR \nbut CIGS likely remaining below 7kft. There is a potential for lake-\neffect snow showers to develop Friday evening, with a less than 20% \nchance of impacting the SLC terminal. \n\nREST OF UTAH AND SOUTHWEST WYOMING...Expect a cold front to bring \ngusty northwest winds to the far northern terminals including KLGU \naround 14-15Z Friday, crossing the Wasatch Front and southwest \nWyoming between 15-19Z. This front will have a band of snow that \nwill lag the cold front by 1-2 hours and which will bring 1-3 hours \nof IFR conditions before become more showery. With the front \nweakening over central Utah, southern Utah terminals will maintain \nVFR conditions throughout the TAF period.\n\n&&\n\n.SLC WATCHES/WARNINGS/ADVISORIES...\nUT...None.\nWY...None.\n&&\n\n$$\n\nPUBLIC...Worster\nAVIATION...Cheng\n\nFor more information from NOAA's National Weather Service visit...\nhttp://weather.gov/saltlakecity\n"
  },
  "soaringForecast": {
    "@context": {
      "@version": "1.1",
      "@vocab": "https://api.weather.gov/ontology#"
    },
    "@id": "https://api.weather.gov/products/082c76a3-ad91-47d1-a70c-99ad0993c2e3",
    "id": "082c76a3-ad91-47d1-a70c-99ad0993c2e3",
    "wmoCollectiveId": "UXUS97",
    "issuingOffice": "KSLC",
    "issuanceTime": "2026-12-10T12:24:00+00:00",
    "productCode": "SRG",
    "productName": "Soaring Guidance",
    "productText": "\n000\nUXUS97 KSLC 101224\nSRGSLC\n\nSoaring Forecast\nNational Weather Service Salt Lake City, Utah\n524 AM MST Thursday, December 10, 2026\n\nThis forecast is for Thursday, December 10, 2026:\n\nIf the trigger temperature of 55.5 F/13.0 C is reached...then\n   Thermal Soaring Index....................... Poor\n   Maximum rate of lift........................ 78 ft/min (0.4 m/s)\n   Maximum height of thermals.................. 6279 ft MSL (1394 ft AGL)\n\nForecast maximum temperature................... 48.0 F/9.3 C\nTime of trigger temperature.................... None\nTime of overdevelopment........................ None\nMiddle/high clouds during soaring window....... None\nSurface winds during soaring window............ 20 mph or less\nHeight of the -3 thermal index................. 5343 ft MSL (457 ft AGL)\nThermal soaring outlook for Friday 12/11....... Poor\n\nWave Soaring Index............................. Not available\n\nRemarks... \n\nSunrise/Sunset.................... 07:41:21 / 17:00:09 MST\nTotal possible sunshine........... 9 hr 18 min 48 sec (558 min 48 sec)\nAltitude of sun at 12:20:45 MST... 26.09 degrees\n\nUpper air data from rawinsonde observation taken on 12/10/2026 at 0500 MST\n\nFreezing level.................. 9402 ft MSL (4517 ft AGL)\nConvective condensation level... 14571 ft MSL (9686 ft AGL)\nLifted condensation level....... 11879 ft MSL (6993 ft AGL)\nLifted index.................... +8.7\nK index......................... +7.1\n\nHeight  Temperature  Wind  Wind Spd  Lapse Rate  ConvectionT  Thermal  Lift Rate\nft MSL  deg C deg F   Dir   kt  m/s  C/km F/kft  deg C deg F   Index    fpm  m/s\n--------------------------------------------------------------------------------\n 26000  -37.4 -35.3   245   80   41   8.2   4.5   27.6  81.8    14.7      M    M\n 24000  -32.5 -26.5   245   75   39   8.2   4.5   26.5  79.7    14.1      M    M\n 22000  -28.1 -18.6   240   70   36   5.9   3.2   23.7  74.7    12.2      M    M\n 20000  -24.5 -12.1   240   65   34   6.2   3.4   21.1  70.8    10.3      M    M\n 18000  -20.8  -5.4   240   59   31   6.7   3.7   18.7  65.7     8.4      M    M\n 16000  -16.8   1.8   245   50   26   7.7   4.2   16.7  62.0     6.8      M    M\n 14000  -11.6  11.1   245   41   21   8.9   4.9   15.9  60.7     6.2      M    M\n 12000   -6.2  20.8   250   34   17   8.8   4.9   15.5  59.9     5.9      M    M\n 10000   -1.3  29.7   245   24   13   8.0   4.4   14.5  58.1     5.0      M    M\n  9000    0.7  33.3   240   20   10   6.9   3.8   13.6  56.5     4.2      M    M\n  8000    2.3  36.1   220   18    9   7.2   4.0   12.3  54.1     2.9      M    M\n  7000    3.7  38.7   195   19   10   5.1   2.8   10.8  51.4     1.4      M    M\n  6000    4.6  40.3   185   18    9  -1.1  -0.6    8.8  47.8    -0.6     76  0.4\n  5000    2.6  36.7   200    4    2   3.5   1.9    3.1  37.6    -6.3    100  0.5\n\n * * * * * * Numerical weather prediction model forecast data valid * * * * * * \n\n           12/10/2026 at 0800 MST          |       12/10/2026 at 1100 MST        \n                                           |\nCAPE...     0.0    LI...       +4.1        | CAPE...     0.0    LI...       +4.0\nCINH...     0.0    K Index... +14.6        | CINH...    -0.3    K Index... +12.4\n                                           |\nHeight Temperature  Wnd WndSpd  Lapse Rate | Temperature  Wnd WndSpd  Lapse Rate\nft MSL deg C deg F  Dir kt m/s  C/km F/kft | deg C deg F  Dir kt m/s  C/km F/kft\n--------------------------------------------------------------------------------\n 26000 -34.2 -29.6  285  32 16   7.6   4.2 | -33.7 -28.7  290  32 16   7.6   4.2\n 24000 -29.6 -21.3  285  30 16   7.6   4.2 | -29.2 -20.6  285  31 16   7.6   4.1\n 22000 -25.1 -13.2  285  30 15   7.6   4.2 | -24.7 -12.5  280  30 15   7.6   4.2\n 20000 -20.1  -4.2  290  28 14   7.3   4.0 | -20.4  -4.7  280  27 14   7.0   3.9\n 18000 -15.7   3.7  300  25 13   7.5   4.1 | -16.2   2.8  280  24 12   7.3   4.0\n 16000 -11.6  11.1  305  23 12   6.5   3.5 | -11.8  10.8  280  21 11   7.2   4.0\n 14000  -7.9  17.8  305  18  9   5.9   3.2 |  -7.3  18.9  275  17  9   6.4   3.5\n 12000  -4.5  23.9  300  13  7   5.7   3.1 |  -3.7  25.3  260  13  7   5.8   3.2\n 10000  -1.4  29.5  275   8  4   4.1   2.3 |  -0.6  30.9  230  10  5   4.0   2.2\n  9000  -0.3  31.5  255   5  3   2.9   1.6 |   0.5  32.9  215   9  5   3.9   2.1\n  8000   0.7  33.3  210   4  2   2.6   1.4 |   1.6  34.9  205   9  4   3.3   1.8\n  7000   1.8  35.2  175   5  3   2.4   1.3 |   2.8  37.0  190   9  4   2.3   1.2\n  6000   2.7  36.9  160   7  4   1.2   0.7 |   3.6  38.5  180   8  4   3.6   2.0\n  5000   2.7  36.9  150   8  4 -19.5 -10.7 |   5.2  41.4  165   6  3  10.4   5.7\n\n           12/10/2026 at 1400 MST          |       12/10/2026 at 1700 MST        \n                                           |\nCAPE...     0.0    LI...       +3.9        | CAPE...     0.0    LI...       +4.2\nCINH...    -0.2    K Index... +10.5        | CINH...     0.0    K Index...  +7.7\n                                           |\nHeight Temperature  Wnd WndSpd  Lapse Rate | Temperature  Wnd WndSpd  Lapse Rate\nft MSL deg C deg F  Dir kt m/s  C/km F/kft | deg C deg F  Dir kt m/s  C/km F/kft\n--------------------------------------------------------------------------------\n 26000 -33.5 -28.3  275  36 19   7.9   4.3 | -33.5 -28.3  260  45 23   8.0   4.4\n 24000 -28.8 -19.8  270  37 19   7.4   4.0 | -28.7 -19.7  260  44 23   7.4   4.0\n 22000 -24.5 -12.1  270  34 18   7.2   4.0 | -24.5 -12.1  260  41 21   7.1   3.9\n 20000 -20.4  -4.7  265  31 16   6.5   3.6 | -20.5  -4.9  260  37 19   6.5   3.6\n 18000 -16.0   3.2  265  27 14   6.9   3.8 | -16.1   3.0  255  33 17   6.9   3.8\n 16000 -11.7  10.9  260  25 13   7.3   4.0 | -11.7  10.9  250  31 16   7.5   4.1\n 14000  -7.4  18.7  260  23 12   7.2   3.9 |  -7.2  19.0  250  28 14   7.5   4.1\n 12000  -3.2  26.2  245  19 10   6.7   3.7 |  -2.9  26.8  240  24 12   7.0   3.8\n 10000   0.2  32.4  225  16  8   4.2   2.3 |   0.8  33.4  225  21 11   4.7   2.6\n  9000   1.5  34.7  210  14  7   3.7   2.1 |   2.4  36.3  210  20 10   4.5   2.5\n  8000   2.6  36.7  195  13  7   3.9   2.2 |   3.8  38.8  200  19 10   4.2   2.3\n  7000   3.7  38.7  185  12  6   2.6   1.4 |   5.2  41.4  190  18  9   2.1   1.2\n  6000   4.8  40.6  170  10  5   4.1   2.3 |   6.2  43.2  180  15  8   1.9   1.0\n  5000   6.8  44.2  160   7  4   7.2   3.9 |   7.3  45.1  165  10  5  -2.9  -1.6\n________________________________________________________________________________\n\nThis product is issued once per day by approximately 0600 MST/0700 MDT \n(1300 UTC). This product is not continuously monitored nor updated after\nthe initial issuance. \n\nThe information contained herein is based on the 1200 UTC rawinsonde observation\nat the Salt Lake City, Utah International Airport and/or numerical weather \nprediction model data representative of the airport. These data may not be\nrepresentative of other areas along the Wasatch Front. Erroneous data such as\nthese should not be used.\n\nThe content and format of this report as well as the issuance times are subject\nto change without prior notice.\n\n042025\n"
  }
}