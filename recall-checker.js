/* MOTORIQ VIN recall checker.
   NHTSA vPIC decodes the VIN; the recalls endpoint returns model-level recalls,
   not a VIN-specific confirmation of unrepaired recalls. */
(() => {
  const form = document.getElementById("recall-form");
  const vinInput = document.getElementById("recall-vin");
  const results = document.getElementById("recall-results");
  const submit = document.getElementById("recall-submit");
  if (!form || !vinInput || !results || !submit) return;

  const escapeText = (value) => String(value ?? "").trim();
  const makeNode = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const showMessage = (title, message, kind = "") => {
    results.replaceChildren();
    const panel = makeNode("div", "recall-result-panel " + kind);
    panel.append(makeNode("strong", "recall-result-title", title));
    panel.append(makeNode("p", "recall-result-message", message));
    results.append(panel);
  };

  const addLink = (parent, href, label) => {
    const link = makeNode("a", "recall-result-link", label);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    parent.append(link);
  };

  vinInput.addEventListener("input", () => {
    vinInput.value = vinInput.value.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "").slice(0, 17);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const vin = vinInput.value.trim().toUpperCase();
    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) {
      showMessage("Check the VIN", "Enter a valid 17-character VIN. The letters I, O, and Q are not used in VINs.", "is-error");
      vinInput.focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = "Checking…";
    showMessage("Looking up your vehicle", "Connecting to NHTSA vehicle and recall data. This may take a moment.", "is-loading");

    try {
      const decodeUrl = "https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/" + encodeURIComponent(vin) + "?format=json";
      const decodeResponse = await fetch(decodeUrl, { headers: { "Accept": "application/json" } });
      if (!decodeResponse.ok) throw new Error("NHTSA vehicle decoding is temporarily unavailable. Try again in a moment.");
      const decodedData = await decodeResponse.json();
      const vehicle = decodedData.Results && decodedData.Results[0];
      const year = escapeText(vehicle && vehicle.ModelYear);
      const make = escapeText(vehicle && vehicle.Make);
      const model = escapeText(vehicle && vehicle.Model);
      const decodeErrors = escapeText(vehicle && vehicle.ErrorCode);
      if (decodeErrors && decodeErrors !== "0") {
        throw new Error("NHTSA reported a VIN decoding issue. Check the VIN carefully or use the official NHTSA lookup.");
      }
      if (!year || !make || !model || !/^\d{4}$/.test(year) || /^(0|Not Applicable|Error)/i.test(make) || /^(0|Not Applicable|Error)/i.test(model)) {
        throw new Error("NHTSA could not identify the year, make, and model from that VIN. Double-check the VIN or use the official NHTSA lookup.");
      }

      const params = new URLSearchParams({ make, model, modelYear: year });
      const recallResponse = await fetch("https://api.nhtsa.gov/recalls/recallsByVehicle?" + params.toString(), { headers: { "Accept": "application/json" } });
      if (!recallResponse.ok) throw new Error("Your vehicle was identified, but NHTSA recall data could not be loaded right now. Try again later.");
      const recallData = await recallResponse.json();
      const recalls = Array.isArray(recallData.results) ? recallData.results : (Array.isArray(recallData.Results) ? recallData.Results : []);

      results.replaceChildren();
      const panel = makeNode("div", "recall-result-panel");
      panel.append(makeNode("div", "recall-vehicle-label", "VEHICLE IDENTIFIED"));
      panel.append(makeNode("h4", "recall-vehicle-title", year + " " + make + " " + model));
      panel.append(makeNode("p", "recall-result-message", recalls.length
        ? recalls.length + " recall record" + (recalls.length === 1 ? "" : "s") + " found for this vehicle's year, make, and model."
        : "No recall records were returned for this year, make, and model in the NHTSA model-level search."));
      if (recalls.length) {
        const list = makeNode("div", "recall-list");
        recalls.slice(0, 12).forEach((recall) => {
          const item = makeNode("article", "recall-item");
          const campaign = escapeText(recall.NHTSACampaignNumber || recall.nhtsaCampaignNumber);
          const component = escapeText(recall.Component || recall.component) || "Safety recall";
          item.append(makeNode("div", "recall-item-topline", campaign ? "CAMPAIGN " + campaign : "NHTSA RECALL"));
          item.append(makeNode("h5", "recall-item-title", component));
          const manufacturer = escapeText(recall.Manufacturer || recall.manufacturer);
          if (manufacturer) item.append(makeNode("p", "recall-item-meta", manufacturer));
          const reportDate = escapeText(recall.ReportReceivedDate || recall.reportReceivedDate);
          if (reportDate) item.append(makeNode("p", "recall-item-meta", "Report received: " + reportDate));
          const summary = escapeText(recall.Summary || recall.summary);
          if (summary) item.append(makeNode("p", "recall-item-summary", summary));
          const consequence = escapeText(recall.Consequence || recall.consequence);
          if (consequence) {
            item.append(makeNode("p", "recall-item-remedy", "Potential safety risk: " + consequence));
          }
          const remedy = escapeText(recall.Remedy || recall.remedy);
          if (remedy) item.append(makeNode("p", "recall-item-remedy", "Remedy: " + remedy));
          list.append(item);
        });
        panel.append(list);
        if (recalls.length > 12) panel.append(makeNode("p", "recall-result-message", "Showing the first 12 of " + recalls.length + " records."));
      }
      panel.append(makeNode("p", "recall-result-message recall-vin-confirm", "These are model-level recall records, not confirmation that your individual vehicle has an unrepaired recall."));
      addLink(panel, "https://www.nhtsa.gov/recalls?vin=" + encodeURIComponent(vin), "Verify unrepaired recalls for this exact VIN on NHTSA ↗");
      results.append(panel);
    } catch (error) {
      showMessage("We couldn't complete the lookup", error && error.message ? error.message : "Something went wrong. Please try again.", "is-error");
      const panel = results.querySelector(".recall-result-panel");
      if (panel) addLink(panel, "https://www.nhtsa.gov/recalls?vin=" + encodeURIComponent(vin), "Open NHTSA's official VIN recall lookup ↗");
    } finally {
      submit.disabled = false;
      submit.innerHTML = 'Check recalls <span aria-hidden="true">→</span>';
    }
  });
})();
