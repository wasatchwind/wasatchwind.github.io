"use strict";

function main(data) {
  MarqueeController.init();

  const now = new Date();
  const currentHour = now.getHours();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const tomorrowDay = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(tomorrow);

  // Determine sunset hour & default navigation landing page
  const sunset = !data.sunsetTime?.error && data.sunsetTime?.sunset ? new Date(data.sunsetTime.sunset) : null;
  const sunsetHour = sunset ? sunset.getHours() : 18; // Fallback to 6pm default if sunset API fetch fails
  const isAfterSunset = currentHour >= sunsetHour;
  const displayedSunset = sunset
    ? new Date(sunset.getTime() + 30000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s*[AP]M$/i, "")
    : "--";
  const navItems = ["Today", `${tomorrowDay}+`, "Settings", "Misc.", "GPS", "Cams", "Now"];
  const landingTab = currentHour < 14 ? "Today" : isAfterSunset ? `${tomorrowDay}+` : "Now";
  const pageIdx = navItems.indexOf(landingTab);

  // Navigation slider
  const slider = buildNavSlider(pageIdx, navItems);
  const sliderClickControls = { left: () => slider.prev(), right: () => slider.next() };
  document.getElementById("topnav").addEventListener("click", (e) => {
    const button = e.target.closest(".clickable");
    if (!button) return;
    sliderClickControls[button.dataset.direction]?.();
  });

  // nws.js
  const fallbackHiTemp = data.generalForecast?.properties?.periods?.[0]?.temperature ?? "--";
  const { srgHiTemp, srgSoundingData } = !data.soaringForecast?.error ? processSoaringForecastPage(data.soaringForecast.productText) : {};
  const hiTemp = srgHiTemp ?? fallbackHiTemp;
  if (!data.generalForecast?.error) processGeneralForecast(data.generalForecast.properties.periods);
  if (!data.areaForecast?.error) processAreaForecastPageAndHourlyChart(data.areaForecast.productText, isAfterSunset);

  if (!data.windAloft?.error) processWindAloft(data.windAloft);                                                            // wind-aloft.js
  if (!data.timeSeries?.error) processTimeseries(data.timeSeries.STATION);                                                   // timeseries.js
  if (!data.windMapScreenshotMetadata?.error) displayPersistentImages(new Date(data.windMapScreenshotMetadata.timeCreated) // utils.js
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase());
  if (currentHour > 6) {
    displayAfternoonSurfaceWindImages(currentHour, sunsetHour, tomorrowDay);                                               // utils.js
    if (!data.sounding?.error) processSounding(srgSoundingData, data.sounding, hiTemp);                                    // sounding.js
  }

  // Populate marquee info & reveal main app pages
  document.getElementById("sunset").textContent = displayedSunset;
  document.getElementById("hi-temp").textContent = hiTemp;
  document.getElementById("spinner").style.display = "none";

  const pageIds = ["today-page", "tomorrow-page", "settings-page", "misc.-page", "gps-page", "cams-page", "now-page"];
  pageIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = "block";
  });
}