/* MOTORIQ nationwide directory: only records manually approved in businesses.json are displayed. */
(() => {
  const dataUrl = new URL("./businesses.json?v=1", document.currentScript.src);
  const supabaseConfig = window.MOTORIQ_SUPABASE;
  const searchInput = document.querySelector("#directory-search");
  const categorySelect = document.querySelector("#directory-category");
  const stateInput = document.querySelector("#directory-state");
  const count = document.querySelector("#directory-count");
  const results = document.querySelector("#directory-results");

  if (!searchInput || !categorySelect || !stateInput || !count || !results) return;

  let approvedBusinesses = [];

  const normalize = (value) => String(value || "").trim().toLowerCase();
  const safeExternalUrl = (value) => {
    if (!value) return "";
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  };

  function showEmpty(title, message) {
    const empty = document.createElement("div");
    empty.className = "directory-empty";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const detail = document.createElement("span");
    detail.textContent = message;
    empty.append(heading, detail);
    results.replaceChildren(empty);
  }

  function render() {
    const term = normalize(searchInput.value);
    const category = categorySelect.value;
    const state = normalize(stateInput.value);
    const matches = approvedBusinesses.filter((business) => {
      const searchable = normalize([
        business.name, business.category, business.city, business.state,
        business.description
      ].join(" "));
      return (!term || searchable.includes(term)) &&
        (!category || business.category === category) &&
        (!state || normalize(business.state).includes(state) || normalize(business.stateName).includes(state));
    });

    count.textContent = matches.length === 1
      ? "1 approved business"
      : matches.length + " approved businesses";

    if (!matches.length) {
      if (!approvedBusinesses.length) {
        showEmpty("No approved listings yet.", "We’re building the directory one reviewed business at a time. If you own an automotive business, submit your details below for review.");
      } else {
        showEmpty("No matches found.", "Try another business name, service, category, or state.");
      }
      return;
    }

    const cards = matches.map((business) => {
      const card = document.createElement("article");
      card.className = "directory-card";

      const type = document.createElement("div");
      type.className = "directory-category";
      type.textContent = business.category || "Automotive business";

      const name = document.createElement("h4");
      name.textContent = business.name || "Business";

      const location = document.createElement("p");
      location.className = "directory-location";
      location.textContent = [business.city, business.state].filter(Boolean).join(", ");

      card.append(type, name, location);

      if (business.description) {
        const description = document.createElement("p");
        description.textContent = business.description;
        card.append(description);
      }

      const links = document.createElement("div");
      links.className = "directory-card-links";
      const website = safeExternalUrl(business.website);
      if (website) {
        const link = document.createElement("a");
        link.href = website;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Visit website ↗";
        links.append(link);
      }
      const phone = String(business.phone || "").replace(/[^\d+().\-\s]/g, "").trim();
      if (phone) {
        const link = document.createElement("a");
        link.href = "tel:" + phone.replace(/[^\d+]/g, "");
        link.textContent = "Call business";
        links.append(link);
      }
      if (links.childElementCount) card.append(links);
      return card;
    });

    results.replaceChildren(...cards);
  }

  [searchInput, categorySelect, stateInput].forEach((control) => {
    control.addEventListener("input", render);
    control.addEventListener("change", render);
  });

  const staticListings = fetch(dataUrl, { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("Directory data could not be loaded.");
      return response.json();
    })
    .then((data) => {
      if (!Array.isArray(data)) throw new Error("Directory data format is invalid.");
      return data.filter((business) =>
        business && business.approved === true &&
        typeof business.name === "string" &&
        typeof business.category === "string" &&
        typeof business.city === "string" &&
        typeof business.state === "string"
      );
    });

  const ownerListings = supabaseConfig ? fetch(
    supabaseConfig.url + "/rest/v1/business_profiles?select=business_name,category,city,state,description,website,phone&approval_status=eq.approved",
    { headers: { apikey: supabaseConfig.publishableKey }, cache: "no-store" }
  ).then((response) => response.ok ? response.json() : []).then((rows) =>
    Array.isArray(rows) ? rows.map((row) => ({
      name: row.business_name, category: row.category, city: row.city, state: row.state,
      description: row.description, website: row.website, phone: row.phone, approved: true
    })) : []
  ).catch(() => []) : Promise.resolve([]);

  Promise.all([staticListings, ownerListings])
    .then(([staticRows, ownerRows]) => {
      const merged = [...staticRows, ...ownerRows];
      const seen = new Set();
      approvedBusinesses = merged.filter((business) => {
        const key = normalize(business.name) + "|" + normalize(business.city) + "|" + normalize(business.state);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      render();
    })
    .catch(() => {
      count.textContent = "Directory temporarily unavailable";
      showEmpty("Couldn’t load the directory.", "Please refresh the page and try again.");
    });
})();
