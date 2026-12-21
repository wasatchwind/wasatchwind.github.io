"use strict";

//////////////////////////////////////////////////////////////////////
// Process 2 charts: KSLC Radiosonde and NWS Soaring Guidance (SRG) //
//////////////////////////////////////////////////////////////////////
function processSounding(srgSoundingData, kslcSoundingData, hiTemp) {
  if (srgSoundingData.observations.length === 0) return;
  const negative3El = document.getElementById("negative3");
  const topOfLiftEl = document.getElementById("top-of-lift");
  const modelLapseEl = document.getElementById("model-lapse");

  ////////////////////////////////
  // Process SRG sounding chart //
  ////////////////////////////////

  const srgLiftParams = srgSoundingData.srgLiftParams;
  const srgObservations = srgSoundingData.observations;
  let temp5k, temp20k;
  for (let i = 0; i < srgObservations.length; i++) { // One pass of array
    const d = srgObservations[i];
    if (d.Altitude_k_ft === 5) temp5k = d.Lapse_Temp_f;
    else if (d.Altitude_k_ft === 20) temp20k = d.Lapse_Temp_f;
    if (temp5k && temp20k) break;
  }
  const srgLapse = Math.round((temp20k - temp5k) / 15 * 100) / 100; // Calculate SRG lapse °F/1k' (x2-x1)/(y2-y1) and round to hundredths
  negative3El.textContent = srgLiftParams.negative3AltFt.toLocaleString(); // Marquee -3 Index
  topOfLiftEl.textContent = srgLiftParams.topOfLiftAltFt.toLocaleString(); // Marquee Top of Lift
  modelLapseEl.textContent = `Model Lapse Rate ${srgLapse}° F / 1,000 ft`; // SRG sounding footer

  buildSoundingChart("#srg-sounding-chart", srgObservations, hiTemp, srgLiftParams);

  ////////////////////////////////////////////
  // Process KSLC radiosonde sounding chart //
  ////////////////////////////////////////////

  // Process KSLC Radiosonde sounding chart if data datestamp (format yyyy-mm-dd) matches today
  const formattedDate = new Date().toLocaleDateString("fr-CA", { year: "numeric", month: "2-digit", day: "2-digit" }); // fr-CA format yyyy-mm-dd
  if (kslcSoundingData["date"] !== formattedDate) return;

  // Build DOM for KSLC sounding chart
  document.getElementById("kslc-sounding").innerHTML = `
    <div class="mb-4">
      <div class="display-3 text-info">KSLC Radiosonde ${new Date().toLocaleString("en-US", { month: "short", day: "numeric" })}</div>
      <div class="fs-1 text-info">Typically avaialable after 6am or 12pm daily</div>
      <div class="bg-dark border rounded-4">
        <a href="https://weather.rap.ucar.edu/upper/displayUpper.php?img=KSLC.png&endDate=-1&endTime=-1&duration=0" target="_blank">
          <div class="w-100" id="kslc-sounding-chart"></div>
          <div class="display-6 fw-semibold mb-4 text-info">DALR: Dry Adiabatic Lapse Rate -5.4° F / 1,000 ft</div>
        </a>
        <div class="border-top border-2 display-4 my-4">Visualize Other Thermal Temps:</div>
        <div class="collapse display-6 fw-semibold text-danger" id="out-of-range"></div>
        <div class="d-flex display-3 fw-semibold justify-content-around py-3 border-bottom">
          <div class="text-secondary" id="d3-clear">Reset</div>
            <input 
              class="bg-dark border border-2 border-warning rounded-4 text-center text-warning" 
              style="font-size: 1.5rem; width: 120px;"
              type="number" 
              inputmode="numeric" 
              pattern="[0-9]*" 
              enterkeyhint="done"
              min="0" 
              max="109" 
              placeholder="&deg; F" 
              id="user-temp">
          <div class="text-secondary" id="d3-update">Enter</div>
        </div>
      </div>
    </div>`;

  kslcSoundingData = kslcSoundingData.observations;

  const surfaceAltFt = 4229;
  const kslcSoundingLiftParams = getKslcSoundingLiftParams(kslcSoundingData, hiTemp);
  const negative3 = kslcSoundingLiftParams.negative3AltFt && kslcSoundingLiftParams.negative3AltFt > 4226
    ? Math.round(kslcSoundingLiftParams.negative3AltFt).toLocaleString()
    : "Ø";
  const tol = kslcSoundingLiftParams.negative3AltFt && !kslcSoundingLiftParams.topOfLiftAltFt ? ">20k" : "Ø";
  const topOfLift = kslcSoundingLiftParams.topOfLiftAltFt < surfaceAltFt ? tol : Math.round(kslcSoundingLiftParams.topOfLiftAltFt).toLocaleString();

  // KSLC sounding overwrites SRG sounding Marquee data for -3 Index and Top of Lift
  negative3El.textContent = negative3;
  topOfLiftEl.textContent = topOfLift;

  // Convert altitude to chart format (4,229 => 4.229) and adds new keys for temp conversion of air temp and dewpoint
  kslcSoundingData = kslcSoundingData.map(d => ({
    ...d,
    Altitude_k_ft: d.Altitude_ft / 1000,
    Air_Temp_f: celsiusToF(d.Temp_c),
    Dewpoint_f: celsiusToF(d.Dewpoint_c)
  }));

  // "chart" stores returned functions that allow KSLC sounding chart updates and reset from user input
  const chart = buildSoundingChart("#kslc-sounding-chart", kslcSoundingData, hiTemp, kslcSoundingLiftParams);

  // Listeners for KSLC sounding chart user input
  const userTempInputEl = document.getElementById("user-temp");
  const clearBtnEl = document.getElementById("d3-clear");
  const updateBtnEl = document.getElementById("d3-update");
  const kslcChartContainer = document.getElementById("kslc-sounding");

  function setButtonState(el, isActive) {
    el.classList.toggle("text-warning", isActive);
    el.classList.toggle("text-secondary", !isActive);
    el.classList.toggle("clickable", isActive);
  }

  function submitTemp() {
    if (userTempInputEl.value.trim() === "") return;

    chart.update(Number(userTempInputEl.value));
    setButtonState(updateBtnEl, false);

    // Dismiss mobile keypad
    userTempInputEl.blur();

    // Wait briefly for iOS keyboard close animation, then scroll chart cleanly into view
    setTimeout(() => {
      kslcChartContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 150);
  }

  userTempInputEl.addEventListener("input", () => {
    setButtonState(updateBtnEl, userTempInputEl.value.trim() !== "");
  });

  // Allow submitting directly via the mobile keyboard's "Done" / "Go" key
  userTempInputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitTemp();
    }
  });

  clearBtnEl.addEventListener("click", () => {
    chart.reset();
    userTempInputEl.blur();
    setButtonState(clearBtnEl, false);
    setButtonState(updateBtnEl, false);
  });

  updateBtnEl.addEventListener("click", submitTemp);

}

// Function to convert Celsius to Fahrenheit
function celsiusToF(temp) { return Math.round((temp * 9 / 5 + 32) * 10) / 10 }

//////////////////////////////////////////////////////////////////////////////////////////////////////////
// Get KSLC sounding chart lift params before building the chart - Also used for user input lift params //
//////////////////////////////////////////////////////////////////////////////////////////////////////////
function getKslcSoundingLiftParams(data, tempF) {
  let index = 1, foundTopOfLift = false;
  const surfaceAltFt = 4229;
  const tempC = (tempF - 32) * 5 / 9; // Convert input tempF to °C since source data is °C and Thermal Index is °C
  const params = { negative3AltFt: null, negative3TempF: null, topOfLiftAltFt: null, topOfLiftTempF: null };
  const lapseDegC = -3 // 3 °C / 1,000 ft === -5.4 °F / 1,000 ft
  const dalrSlope = 1000 / lapseDegC; // Slope = (y2 - y1)/(x2 - x1) e.g. (6000-5000)/(0-3) = -333.333 using 1k ft & °C
  const dalrYIntercept = surfaceAltFt - dalrSlope * tempC; // y=mx+b => b=y-mx

  // Helper function for when interpolation between data points is necessary
  function interpolate(x1, y1, x2, y2) {
    const slope = (y1 - y2) / (x1 - x2);
    const yIntercept = y1 - slope * x1; // y=mx+b => b=y-mx
    return { slope, yIntercept };
  }

  // Loop through all data until the thermal indices found (or null) for -3 (negative3) and 0 (topOfLift)
  while (index < data.length && !foundTopOfLift) {
    const { Altitude_ft, Temp_c } = data[index];
    const dalrTempC = (Altitude_ft - dalrYIntercept) / dalrSlope // y=mx+b => x=(y-b)/m
    const thermalIndex = Temp_c - dalrTempC;

    try {
      const { Temp_c: t1, Altitude_ft: a1 } = data[index];
      const { Temp_c: t2, Altitude_ft: a2 } = data[index - 1];

      // Sometimes the roab ground (actual) temp is less than 3° C difference from the DALR forecast high ground temp and the raob temp
      // diverges from DALR near the surface. When this happens, a false/lower -3 index occurs when the divergence becomes more than 3° C.
      // To account for this case, the -3 index check will continue even if found until the true/higher -3 index is found.
      if (Math.abs(thermalIndex) >= 3) {
        if (t1 !== t2) { // Interpolatation required
          const { slope, yIntercept } = interpolate(t1, a1, t2, a2);
          const targetX = (yIntercept - dalrYIntercept - (3 * dalrSlope)) / (dalrSlope - slope);
          params.negative3AltFt = Math.round(a1 + (targetX - t1) * (a2 - a1) / (t2 - t1));
          params.negative3TempF = celsiusToF(targetX + 3);
        } else {
          params.negative3AltFt = Math.round((t1 + 3) * dalrSlope + dalrYIntercept);
          params.negative3TempF = celsiusToF((params.negative3AltFt - dalrYIntercept) / dalrSlope);
        }
      }

      if (!foundTopOfLift && thermalIndex >= 0) {
        if (t1 !== t2) { // Interpolatation required
          const { slope, yIntercept } = interpolate(t1, a1, t2, a2);
          const targetX = -yIntercept / slope;
          params.topOfLiftAltFt = Math.round(a1 + targetX - t1);
        } else params.topOfLiftAltFt = Math.round(t1 * dalrSlope + dalrYIntercept);

        params.topOfLiftTempF = celsiusToF((params.topOfLiftAltFt - dalrYIntercept) / dalrSlope);
        foundTopOfLift = true;
      }

      index++;
    } catch { break; }
  }
  return params;
}

//////////////////////////////////////////////////////////////////////////////////
// Build Sounding Chart - used twice: once for SRG and once for KSLC radiosonde //
//////////////////////////////////////////////////////////////////////////////////
function buildSoundingChart(id, data, hiTemp, liftParams) {

  // Set up chart x/y grid and SVG
  const isKslcSounding = data.length > 14; // SRG data always has length 14
  const screenWidth = window.innerWidth;
  const proportionalHeight = screenWidth * 0.67;
  const margin = {
    top: proportionalHeight * 0.04,
    bottom: proportionalHeight * 0.08,
    left: screenWidth * 0.02,
    right: screenWidth * 0.027
  };
  const windBarbs = margin.left * 4.5;
  const width = screenWidth - margin.left - margin.right;
  const height = proportionalHeight - margin.top - margin.bottom;
  const surfaceAlt = isKslcSounding ? 4.229 : 5; // Formatted for chart grid KSLC bottom: 4,229 ft., SRG bottom: 5,000 ft.
  const maxAlt = 20;
  const dalrDegF = 5.4;
  const xMin = -10;
  const xMax = 110;
  const x = d3.scaleLinear().range([0, width - margin.left - margin.right - windBarbs]).domain([xMin, xMax]);
  const y = d3.scaleLinear().range([height, 0]).domain([surfaceAlt, maxAlt]);
  const xMinGrid = x(xMin);
  const xDalr = x(hiTemp - (maxAlt - surfaceAlt) * dalrDegF);
  const svg = d3.select(id) // Either #srg-sounding-chart or #kslc-sounding-chart
    .append("svg")
    .attr("fill", "#212529")
    .attr("width", width)
    .attr("height", proportionalHeight)
    .append("g")
    .attr("transform", `translate(${margin.left + windBarbs}, ${margin.top})`);

  // Format lift params for chart grid (4.229 for altitude 4,229)
  const negative3AltFt = liftParams.negative3AltFt / 1000;
  const topOfLiftAltFt = liftParams.topOfLiftAltFt / 1000;

  // Variables required for updating and resetting the KSLC chart w/ user temp input
  let currentTemp = hiTemp;
  const initialTemp = hiTemp;
  const userInputChartElements = {
    dalrLine: svg.append("line").attr("class", "dalrline").attr("stroke", "var(--bs-info)").attr("stroke-width", 3),
    neg3Line: svg.append("line").attr("class", "neg3line").attr("stroke", "white").attr("stroke-width", 3),
    neg3Label: svg.append("text").attr("fill", "white").attr("font-size", "200%").text("-3"),
    tolCircle: svg.append("circle").attr("class", "tolcircle").attr("fill", "white").attr("r", 8),
    tolLabel: svg.append("text").attr("fill", "white").attr("font-size", "200%").text("ToL"),
  }

  ///////////////////////////////////////////////////
  // Draw primary components of the sounding chart //
  ///////////////////////////////////////////////////

  // Set vertical x axis gridlines & ticks
  const [min, max] = x.domain();
  const xAxisGrid = d3.axisTop(x)
    .tickFormat("")
    .ticks(10) // Tick labels every 10
    .tickSizeInner(-y(surfaceAlt))
    .tickSizeOuter(0)
    .tickValues(d3.range(Math.ceil(min / 5) * 5, max + 5, 5)); // Grid lines step every 5

  svg.append("g")
    .call(xAxisGrid)
    .selectAll("line")
    .attr("stroke", "lightgray")
    .attr("stroke-opacity", 0.5);

  // Set horizontal y axis gridlines & ticks
  const yAxisGrid = d3.axisLeft(y)
    .tickSize(0 - x(xMax))
    .ticks(15);

  svg.append("g")
    .call(yAxisGrid)
    .selectAll("line")
    .attr("stroke", "lightgray")
    .attr("stroke-opacity", 0.5);

  // Plot air temp line
  const tempLine = d3.line()
    .x(d => x(d.Air_Temp_f))
    .y(d => y(d.Altitude_k_ft));

  svg.append("path").datum(data)
    .attr("d", tempLine)
    .attr("fill", "none")
    .attr("stroke", "var(--bs-orange)")
    .attr("stroke-width", 3);

  // Plot dewpoint line and DALR line if KSLC sounding; otherwise only plot SRG lapse line
  if (isKslcSounding) {
    const dewpointLine = d3.line()
      .x(d => x(d.Dewpoint_f))
      .y(d => y(d.Altitude_k_ft));

    svg.append("path").datum(data)
      .attr("d", dewpointLine)
      .attr("fill", "none")
      .attr("stroke", "var(--bs-teal)")
      .attr("stroke-width", 3);

    userInputChartElements.dalrLine
      .attr("x1", function () { if (xDalr > xMinGrid) return xDalr })
      .attr("x2", x(hiTemp))
      .attr("y1", function () { if (xDalr < xMinGrid) return y(-1 / dalrDegF * (xMin - hiTemp) + surfaceAlt) })
      .attr("y2", y(surfaceAlt));
  } else {
    const srgLapseLine = d3.line()
      .x(d => x(d.Lapse_Temp_f))
      .y(d => y(d.Altitude_k_ft));

    svg.append("path").datum(data)
      .attr("d", srgLapseLine)
      .attr("fill", "none")
      .attr("stroke", "var(--bs-info)")
      .attr("stroke-width", 3);
  }

  // Polygon to overdraw any lines that extend above or left of chart grid clockwise from top left
  const polygon = `
    M ${0 - width} ${0 - margin.top}
    L ${width} ${0 - margin.top}
    L ${width} ${y(surfaceAlt)}
    L ${x(xMax)} ${y(surfaceAlt)}
    L ${x(25)} 0
    L ${x(-10)} 0
    L ${x(-10)} ${y(surfaceAlt)}
    L ${0 - width} ${y(surfaceAlt)}`
  svg.append("path").attr("d", polygon);

  // Draw x axis
  svg.append("g")
    .call(d3.axisBottom(x).tickFormat(d => `${d}°`))
    .attr("transform", `translate(0, ${height})`)
    .style("font-size", "200%");

  // Draw y axis
  svg.append("g")
    .call(d3.axisLeft(y).tickFormat(d => `${d} k`))
    .attr("class", "yAxis")
    .style("font-size", "200%");

  // Draw slanted border line on right side of grid
  svg.append("line")
    .attr("stroke", "lightgray")
    .attr("x1", x(xMax))
    .attr("y1", y(surfaceAlt))
    .attr("x2", x(25))
    .attr("y2", y(maxAlt));

  /////////////////////////////////////////////////////
  // Draw legend labels in upper right area of chart //
  /////////////////////////////////////////////////////

  const tol = liftParams.negative3AltFt && !liftParams.topOfLiftAltFt ? ">20k" : "Ø";
  const tolLegend = svg.append("text") // Top of Lift
    .attr("class", "legend-label-upper")
    .attr("text-anchor", "end")
    .attr("x", x(113))
    .attr("y", y(19))
    .text(`Top of Lift: ${liftParams.topOfLiftAltFt < surfaceAlt * 1000 ? tol : Math.round(liftParams.topOfLiftAltFt).toLocaleString()} `);

  const neg3Legend = svg.append("text") // -3 Index
    .attr("class", "legend-label-upper")
    .attr("text-anchor", "end")
    .attr("x", x(113))
    .attr("y", y(17))
    .text(`-3 Index: ${!liftParams.negative3AltFt || liftParams.negative3AltFt === "None" || liftParams.negative3AltFt < 4226
      ? "Ø"
      : Math.round(liftParams.negative3AltFt).toLocaleString()} `);

  const hiTempLegend = svg.append("text") // Max surface air temp
    .attr("class", "legend-label-upper")
    .attr("text-anchor", "end")
    .attr("x", x(113))
    .attr("y", y(15))
    .text(`@${hiTemp}°`);

  /////////////////////////////////////////////////////
  // Draw legend labels in lower right area of chart //
  /////////////////////////////////////////////////////

  if (isKslcSounding) { // Only KSLC has Dewpoint & DALR line (DALR line can change with user input)
    svg.append("text")
      .attr("class", "legend-label-lower")
      .attr("text-anchor", "end")
      .attr("x", x(113))
      .attr("y", y(11.5))
      .style("fill", "var(--bs-teal)")
      .text("Dewpoint");
  }

  svg.append("text") // Air Temp label
    .attr("class", "legend-label-lower")
    .attr("text-anchor", "end")
    .attr("x", x(113))
    .attr("y", y(10.25))
    .style("fill", "var(--bs-orange)")
    .text("Air Temp");

  svg.append("text") // DALR (KSLC) or Lapse (SRG)
    .attr("class", "legend-label-lower")
    .attr("text-anchor", "end")
    .attr("x", x(113))
    .attr("y", y(9))
    .style("fill", "var(--bs-info)")
    .text(isKslcSounding ? "DALR" : "Lapse");

  /////////////////////////////////////////////////
  // Draw -3 Index and Top of Lift (ToL) markers //
  /////////////////////////////////////////////////

  const markerShift = { "x": 2, "y": 0.3 }
  if (liftParams.negative3TempF > xMin) { // Only draw -3 Index marker if it's on the chart
    userInputChartElements.neg3Line.style("display", null)
      .attr("x1", x(liftParams.negative3TempF))
      .attr("y1", y(negative3AltFt))
      .attr("x2", x(liftParams.negative3TempF - dalrDegF))
      .attr("y2", y(negative3AltFt));

    userInputChartElements.neg3Label.style("display", null)
      .attr("x", x(liftParams.negative3TempF + markerShift.x))
      .attr("y", y(negative3AltFt - markerShift.y));
  }

  if (topOfLiftAltFt > surfaceAlt && topOfLiftAltFt <= 20 && liftParams.topOfLiftTempF > xMin) { // Only draw ToL marker if it's on the chart
    userInputChartElements.tolCircle.style("display", null)
      .attr("cx", x(liftParams.topOfLiftTempF))
      .attr("cy", y(topOfLiftAltFt))
      .raise(); // Bring to front relative to other items

    userInputChartElements.tolLabel.style("display", null) // Top of lift label
      .attr("x", x(liftParams.topOfLiftTempF + markerShift.x))
      .attr("y", y(topOfLiftAltFt - markerShift.y));
  }

  drawWindBarbs(data, svg, x, y); // Draw wind barbs left of the chart

  const userTempInputEl = document.getElementById("user-temp");
  const outOfRangeEl = document.getElementById("out-of-range");

  return { // Stores details in "chart" to enable user input and reset without global variables
    update(newTemp) {
      currentTemp = newTemp;
      userTempInputEl.value = null;
      outOfRangeEl.style.display = "none";
      drawUserInput(currentTemp, false);
    },
    reset() {
      if (currentTemp === initialTemp) return; // Do nothing if already at original state
      currentTemp = initialTemp;
      userTempInputEl.value = null;
      outOfRangeEl.style.display = "none";
      drawUserInput(currentTemp, true); // Pass true to bypass range check
    }
  };


  ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Helper function to update/reset chart with user temp input. 5 elements: dalrLine, neg3Line, neg3Label, tolCircle, tolLabel //
  ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

  function drawUserInput(temp, isReset = false) {
    const surfaceTemp = celsiusToF(data[0].Temp_c);
    const liftParams = getKslcSoundingLiftParams(data, temp);

    // Only enforce range limits on manual user updates, not on reset
    if (!isReset && (temp < surfaceTemp || liftParams.negative3AltFt > 20000)) {
      currentTemp = initialTemp; // Keeps currentTemp accurate if chart hasn't changed
      outOfRangeEl.textContent = `${temp}° out of range`;
      outOfRangeEl.style.display = "block";
      userTempInputEl.value = null;
      return;
    }

    if (!isReset) {
      const clearBtnEl = document.getElementById("d3-clear");
      clearBtnEl.classList.replace("text-secondary", "text-warning");
      clearBtnEl.classList.add("clickable");
    }


    const negative3AltFt = liftParams.negative3AltFt / 1000;
    const topOfLiftAltFt = liftParams.topOfLiftAltFt / 1000;
    const xDalr = x(temp - (maxAlt - surfaceAlt) * dalrDegF);

    userInputChartElements.dalrLine
      .attr("x1", xDalr > xMinGrid ? xDalr : null)
      .attr("x2", x(temp))
      .attr("y1", xDalr < xMinGrid ? y(-1 / dalrDegF * (xMin - temp) + surfaceAlt) : null)
      .attr("y2", y(surfaceAlt));

    userInputChartElements.tolCircle
      .attr("cx", x(liftParams.topOfLiftTempF))
      .attr("cy", y(topOfLiftAltFt));

    userInputChartElements.tolLabel
      .attr("x", x(liftParams.topOfLiftTempF + markerShift.x))
      .attr("y", y(topOfLiftAltFt - markerShift.y));

    userInputChartElements.neg3Line
      .attr("x1", x(liftParams.negative3TempF))
      .attr("y1", y(negative3AltFt))
      .attr("x2", x(liftParams.negative3TempF - dalrDegF))
      .attr("y2", y(negative3AltFt));

    userInputChartElements.neg3Label
      .attr("x", x(liftParams.negative3TempF + markerShift.x))
      .attr("y", y(negative3AltFt - markerShift.y));

    const tol = liftParams.negative3AltFt && !liftParams.topOfLiftAltFt ? ">20k" : "Ø";
    tolLegend.text(`Top of Lift: ${liftParams.topOfLiftAltFt < surfaceAlt * 1000 ? tol : Math.round(liftParams.topOfLiftAltFt).toLocaleString()} `);
    neg3Legend.text(`- 3 Index: ${!liftParams.negative3AltFt || liftParams.negative3AltFt === "None" || liftParams.negative3AltFt < 4226
      ? "Ø"
      : Math.round(liftParams.negative3AltFt).toLocaleString()} `);
    hiTempLegend.text(`@${temp}°`);
  }
} // End of buildSoundingChart() function

////////////////////////////////////////////////
// Draw wind barbs left of the sounding chart //
////////////////////////////////////////////////
function drawWindBarbs(data, svg, x, y) {
  const barbAltitudes = y.ticks(16);       // Ensure a barb for each y tick altitude (every 1,000 ft) e.g. [5, 6, ..., 20]
  const barbAnchorX = x(-22);              // Barb x coordinate positioning left of the y axis
  const staffLength = 30;                  // Barb staff length (px)
  const tineSpacing = 8;                   // Spacing between tines along staff (px)
  const tineLength = 15;                   // Length of a full tine (px)

  // Helper function to find the nearest sounding level data for each barb altitude
  function dataAtBarbAltitudes(barbAltitude) {
    return data.reduce((best, current) => {
      const currentAlt = current.Altitude_k_ft;
      const bestAlt = best.Altitude_k_ft;
      return (Math.abs(currentAlt - barbAltitude) < Math.abs(bestAlt - barbAltitude)) ? current : best;
    });
  }

  // Draw a circle for barb anchor (no barb for calm wind)
  function drawAnchorCircle(cx, cy) {
    svg.append("circle")
      .attr("cx", cx)
      .attr("cy", cy)
      .attr("r", 5)
      .attr("fill", "white");
  }

  function drawBarbStaff(anchorX, anchorY, tipX, tipY) {
    svg.append("line")
      .attr("x1", anchorX)
      .attr("y1", anchorY)
      .attr("x2", tipX)
      .attr("y2", tipY)
      .attr("stroke", "white")
      .attr("stroke-width", 5);
  }

  // Draw barbs at each 1,000' altitude tick
  barbAltitudes.forEach(barbAltitude => {
    const dataAtBarbAltitude = dataAtBarbAltitudes(barbAltitude);
    const windDir = dataAtBarbAltitude.Wind_Direction;
    const windSpd = dataAtBarbAltitude.Wind_Speed_kt;
    const yPos = y(barbAltitude);

    drawAnchorCircle(barbAnchorX, yPos);
    if (windSpd < 1) return; // Only draw circle for calm (no staff)
    let barbSpeed = Math.round(windSpd / 5) * 5; // Convert speed to nearest 5 knots

    // Staff unit vector (u) points in the wind direction
    const rad = (windDir % 360) * Math.PI / 180;
    const staffX = Math.sin(rad);
    const staffY = -Math.cos(rad); // D3 SVG y axis is downward
    const tineX = Math.cos(rad);
    const tineY = Math.sin(rad);
    const tipX = barbAnchorX + staffLength * staffX;
    const tipY = yPos + staffLength * staffY;

    drawBarbStaff(barbAnchorX, yPos, tipX, tipY);

    // Create tines sequence array outer to inner
    const tines = [];
    if (barbSpeed >= 45) {
      tines.push("pennant");
      barbSpeed = 0;
    }
    while (barbSpeed >= 10) {
      tines.push("full");
      barbSpeed -= 10;
    }
    if (barbSpeed >= 5) tines.push("half");

    // Draw tines starting at the tip and moving back along the staff
    let offset = 0; // px along the staff from the tip inward
    tines.forEach(tine => {
      // Position on staff where a tine is attached
      const posX = tipX - offset * staffX;
      const posY = tipY - offset * staffY;

      if (tine === "pennant") {
        // p1: base on staff, p2: length, p3: width
        const width = 15;
        const p1x = posX;
        const p1y = posY;
        const p2x = posX + tineLength * tineX;
        const p2y = posY + tineLength * tineY;
        const p3x = tipX - width * staffX;
        const p3y = tipY - width * staffY;

        svg.append("polygon")
          .attr("points", `${p1x},${p1y} ${p2x},${p2y} ${p3x},${p3y} `)
          .attr("fill", "red");

      } else {
        const lengthModifier = tine === "half" ? 0.7 : 1;
        const endX = posX + tineLength * lengthModifier * tineX;
        const endY = posY + tineLength * lengthModifier * tineY;
        svg.append("line")
          .attr("x1", posX)
          .attr("y1", posY)
          .attr("x2", endX)
          .attr("y2", endY)
          .attr("stroke", "white")
          .attr("stroke-width", 5);
      }

      offset += tineSpacing;
    });
  });
}