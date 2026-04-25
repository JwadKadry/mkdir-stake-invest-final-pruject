// public/js/main.js
import { fetchProperties } from "./api.js";
import {
  setLoading,
  showError,
  clearError,
  setMetaText,
  setMessage,
  renderResults,
} from "./ui.js";
import { getFundingMetrics, isFullyFunded } from "./funding.js";

// ✅ Store last loaded properties and active tab for filtering
let lastLoadedProperties = [];
let activeTab = "available"; // available | funded | pending
const PAGE_SIZE = 24;
let currentPage = 1;
const TAB_LOAD_OPTIONS = {
  available: { status: "available", sort: "newest" },
  funded: { status: "", random: true, sort: "funded_desc", clientFilter: "funded" },
  pending: { status: "pending", sort: "newest" },
};

// ✅ Apply tab filter to list
function applyTabFilter(list) {
  const arr = Array.isArray(list) ? list : [];

  if (activeTab === "funded") {
    return arr.filter((property) => isFullyFunded(property));
  }
  if (activeTab === "available") {
    return arr.filter((property) => !isFullyFunded(property));
  }
  if (activeTab === "pending") {
    return arr.filter((property) => {
      const funding = getFundingMetrics(property);
      return !isFullyFunded(property) && funding.investedAmount > 0;
    });
  }
  if (activeTab === "exited") {
    return []; // כרגע אין לך שדה EXITED אמיתי
  }
  return arr;
}

// ========================================
// Central API Fetch Function
// ========================================
//const API_BASE = "http://localhost:5000";
  const API_BASE = window.location.origin;

async function apiFetch(url, options = {}) {
  const res = await fetch(url.startsWith("http") ? url : `${API_BASE}${url}`, {
    ...options,
    credentials: "include", // ✅ הכי חשוב - שולח cookies/session
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  // ✅ Throw error for 401 (login required)
  if (res.status === 401) {
    throw new Error("LOGIN_REQUIRED");
  }

  return res;
}

// Expose apiFetch globally for other scripts (like favorites.js, property.js)
if (typeof window !== 'undefined') {
  window.apiFetch = apiFetch;
}

// ========================================
// Load Properties By City (exposed for cities-autocomplete.js)
// ========================================
export async function loadPropertiesByCity(city, page = 1, limit = 12) {
  if (!city) return;
  
  currentPage = page;
  await loadProperties({
    page,
    city,
    type: getSelectedType(),
    address: document.getElementById("address1")?.value.trim() || "",
    limit,
  });
}

// Expose to window for cities-autocomplete.js (standalone script)
if (typeof window !== 'undefined') {
  window.loadPropertiesByCity = loadPropertiesByCity;
  window.renderResults = renderResults;
  window.setMetaText = setMetaText;
  window.setLoading = setLoading;
  window.clearError = clearError;
  window.showError = showError;
}

// ========================================
// Text Search Functions (Normalize & Match)
// ========================================
function normalizeText(s) {
  return (s ?? "")
    .toString()
    .normalize("NFKD")              // תומך בפירוק תווים/דיאקריטיקה
    .replace(/[\u0300-\u036f]/g, "")// מסיר סימני ניקוד/דיאקריטיקה
    .toLowerCase()
    .replace(/[•|,.-]/g, " ")       // מחליף תווים מפרידים לרווח
    .replace(/\s+/g, " ")
    .trim();
}

function buildSearchText(p) {
  // תתאים לשמות השדות אצלך (title/type/city/bedrooms וכו')
  const br = p.bedrooms || p.beds ? `${p.bedrooms || p.beds}br` : "";
  return normalizeText([
    p.title,
    p.addressOneLine || p.address,
    p.propertyType || p.type,
    br,
    p.city,
    p.description,
  ].filter(Boolean).join(" "));
}

function matchesQuery(property, query) {
  const q = normalizeText(query);
  if (!q) return true;

  const hay = buildSearchText(property);

  // טוקנים: "penthouse 3br jerusalem" => ["penthouse","3br","jerusalem"]
  const tokens = q.split(" ").filter(Boolean);

  // כל טוקן חייב להופיע איפשהו במחרוזת המאוחדת
  return tokens.every(t => hay.includes(t));
}

// ========================================
// Properties Search Logic
// ========================================
async function loadProperties(options = {}) {
  clearError();
  setMessage("");
  setLoading(true);

  try {
      const {
        page = 1,
        status = "",
        random = false,
        sort = "",
        city = "",
        type = "",
        address = "",
        clientFilter = "",
        limit = PAGE_SIZE,
      } = options;

      const res = await fetchProperties({
        page,
        status,
        random,
        sort,
        city,
        type,
        address,
        clientFilter,
        limit,
      });
      let properties = res.data || res.items || res.properties || [];

      if (status) {
        properties = applyTabFilter(properties);
      } else if (clientFilter === "funded") {
        properties = applyTabFilter(properties);
      } else if (address) {
        properties = properties.filter((property) => matchesQuery(property, address));
      }

      lastLoadedProperties = properties;
      renderResults(lastLoadedProperties);

      const total = (status || clientFilter) ? properties.length : (res.total || properties.length);
      renderPagination(total, Number(res.page || page), Number(res.limit || limit));
      setMetaText(properties.length ? `נמצאו ${total} נכסים` : "לא נמצאו נכסים");
  } catch (e) {
    showError(e.message || "שגיאה בטעינת נכסים");
  } finally {
    setLoading(false);
  }
}

function getFilterParamsFromUI() {
  const cityInputEl = document.getElementById("cityInput");
  const city = cityInputEl?.value.trim() || "";

  // ❌ אין עיר
  if (!city) return null;

  // ❌ עיר לא נבחרה מה-autocomplete
  if (cityInputEl?.dataset.validCity !== "true") {
    showError("בחר עיר מהרשימה בלבד");
    return null;
  }

  return {
    page: 1,
    city,
    type: getSelectedType(),
    address: document.getElementById("address1")?.value.trim() || "",
    sort: "newest",
    limit: PAGE_SIZE,
  };
}

document.getElementById("filtersForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  currentPage = 1; // Reset to page 1 on new search
  
  // If we have status filter active, use loadWithCurrentFilters
  if (activeTab === "funded" || activeTab === "available" || activeTab === "pending") {
    await loadProperties({
      page: 1,
      ...getTabLoadOptions(activeTab),
      limit: PAGE_SIZE,
    });
  } else {
    const params = getFilterParamsFromUI();
    if (!params) {
      showError("הזן עיר לחיפוש");
      return;
    }
    await loadProperties(params);
  }
});

document.getElementById("resetBtn").addEventListener("click", async () => {
  const address1El = document.getElementById("address1");
  const cityInputEl = document.getElementById("cityInput");
  if (address1El) address1El.value = "";
  if (cityInputEl) cityInputEl.value = "";
  // hideDropdown is from cities-autocomplete.js, might not be available
  const cityDropdown = document.getElementById("cityDropdown");
  if (cityDropdown) cityDropdown.classList.add("hidden");
  await loadProperties({
    page: 1,
    ...getTabLoadOptions(activeTab),
    limit: PAGE_SIZE,
  });
});

function getSelectedType() {
  const type = document.getElementById("typeFilter")?.value;
  return type && type !== "ALL" && type !== "ALL TYPES" ? type : "";
}

function getTabLoadOptions(tabName) {
  return TAB_LOAD_OPTIONS[tabName] || { status: "", sort: "newest" };
}

function loadCurrentView() {
  if (activeTab === "funded" || activeTab === "available" || activeTab === "pending") {
    return loadProperties({
      page: currentPage,
      ...getTabLoadOptions(activeTab),
      limit: PAGE_SIZE,
    });
  }

  const params = getFilterParamsFromUI();
  return loadProperties({
    ...(params || {}),
    page: currentPage,
    limit: PAGE_SIZE,
  });
}

// ========================================
// Render Pagination UI
// ========================================
function renderPagination(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const el = document.getElementById("pagination");
  if (!el) return;

  el.innerHTML = `
    <button id="prevPage" ${page <= 1 ? "disabled" : ""} class="pagination-btn">הקודם</button>
    <span class="pagination-info">עמוד ${page} מתוך ${totalPages}</span>
    <button id="nextPage" ${page >= totalPages ? "disabled" : ""} class="pagination-btn">הבא</button>
  `;

  document.getElementById("prevPage")?.addEventListener("click", async () => {
    if (currentPage > 1) {
      currentPage--;
      await loadCurrentView();
    }
  });

  document.getElementById("nextPage")?.addEventListener("click", async () => {
    if (currentPage < totalPages) {
      currentPage++;
      await loadCurrentView();
    }
  });
}

// ✅ Initialize property status tabs
function initTabs() {
  const tabs = document.querySelectorAll(".property-tab");
  if (!tabs.length) return;

  tabs.forEach(btn => {
    btn.addEventListener("click", async () => {
      tabs.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      activeTab = btn.dataset.tab || "available";
      currentPage = 1; // ✅ Reset to page 1 when changing tabs

      await loadProperties({
        page: 1,
        ...getTabLoadOptions(activeTab),
        limit: PAGE_SIZE,
      });
    });
  });
}

// Auto-load random properties on boot
(async function boot() {
  // Check if we're on the properties page (has results container)
  const results = document.getElementById("results");
  if (!results) return;

  initTabs();
  await loadProperties({
    page: 1,
    ...getTabLoadOptions(activeTab),
    limit: PAGE_SIZE,
  });
})();
