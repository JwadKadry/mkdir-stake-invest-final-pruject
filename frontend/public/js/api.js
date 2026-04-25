// public/js/api.js
import { isFullyFunded } from "./funding.js";

const BASE_URL = "/api/properties";

/**
 * Central API fetch function that always includes credentials
 * This ensures cookies/session are sent with every request
 */
export function apiFetch(path, options = {}) {
  // Remove leading slash if API_BASE already has it, or add if needed
  const url = path.startsWith("/") ? path : `/${path}`;
  
  return fetch(url, {
    ...options,
    credentials: "include", // ✅ Always send cookies/session
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
}

function buildQuery(params) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    const s = String(v).trim();
    if (!s) continue;
    qs.set(k, s);
  }
  return qs.toString();
}

async function requestJson(url) {
  const res = await fetch(url, { 
    headers: { Accept: "application/json" },
    credentials: "include", // ✅ Ensure credentials for all requests
  });
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const msg = data?.message || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export function buildPropertiesUrl({
  page = 1,
  limit = 24,
  status = "",
  random = false,
  sort = "",
  city = "",
  type = "",
  address = "",
} = {}) {
  const params = new URLSearchParams();

  params.set("page", String(page));
  params.set("limit", String(limit));

  if (status) params.set("status", status);
  if (city) params.set("city", city);
  if (type) params.set("type", type);
  if (address) params.set("q", address);

  if (!status && !city && !type && !address) {
    params.set("random", random ? "true" : "true");
  } else if (random && !city && !address) {
    params.set("random", "true");
  }

  if (sort) params.set("sort", sort);

  return `${BASE_URL}?${params.toString()}`;
}

export async function fetchProperties(options = {}) {
  const url = buildPropertiesUrl(options);

  console.log("[fetchProperties] URL:", url);

  const response = await fetch(url, { credentials: "include" });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Failed to load properties:", response.status, errorText);
    throw new Error(`Failed to load properties (${response.status})`);
  }

  const data = await response.json();
  let properties = data?.properties || data?.items || data?.results || data?.data || data || [];

  console.log("RAW PROPERTIES FROM API:", properties);

  if (Array.isArray(properties)) {
    console.table(properties.map((p) => ({
      id: p._id,
      title: p.title,
      city: p.city,
      status: p.status,
      price: p.price,
      investedAmount: p.investedAmount,
      totalInvested: p.totalInvested,
      fundedAmount: p.fundedAmount,
      raisedAmount: p.raisedAmount,
      currentFunding: p.currentFunding,
      totalRaised: p.totalRaised,
      fundingProgress: p.fundingProgress,
      fundedPercentage: p.fundedPercentage,
      progress: p.progress,
    })));

    const targetProperty = properties.find(
      (p) => String(p?._id ?? p?.id) === "69e3cf099a08cc785de73080"
    );

    console.log("TARGET FULLY FUNDED PROPERTY:", targetProperty);
  }

  // Do not filter here.
  // Filtering is handled in main.js after the full response is returned.
  // if (options.clientFilter === "funded" && Array.isArray(properties)) {
  //   properties = properties.filter(isFullyFunded);
  // }

  console.log("[fetchProperties] Response count:", data?.count, "data length:", data?.data?.length);

  if (Array.isArray(data)) {
    return properties;
  }

  return {
    ...data,
    data: properties,
    items: Array.isArray(data?.items) ? properties : data?.items,
    properties: Array.isArray(data?.properties) ? properties : data?.properties,
    results: Array.isArray(data?.results) ? properties : data?.results,
    total: options.clientFilter === "funded" ? properties.length : data?.total,
    count: options.clientFilter === "funded" ? properties.length : data?.count,
  };
}

/**
 * Helper function to load properties by postal code
 * Example: loadPropertiesByZip("19977")
 */
export async function loadPropertiesByZip(zip) {
  const res = await fetch(`/api/properties?postalCode=${encodeURIComponent(zip)}`, {
    credentials: "include",
  });
  const json = await res.json();
  if (json.status !== "OK") throw new Error(json.message);
  return json.data || [];
}

/**
 * Helper function to load properties by address
 * Example: loadPropertiesByAddress("468 SEQUOIA DR", "SMYRNA, DE 19977")
 */
export async function loadPropertiesByAddress(address1, address2) {
  const params = new URLSearchParams({
    address1: encodeURIComponent(address1),
    address2: encodeURIComponent(address2),
  });
  const res = await fetch(`/api/properties?${params.toString()}`, {
    credentials: "include",
  });
  const json = await res.json();
  if (json.status !== "OK") throw new Error(json.message);
  return json.data || [];
}
