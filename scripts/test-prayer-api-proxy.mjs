import assert from "node:assert/strict";
import { onRequest } from "../functions/api/[[path]].js";

const originalFetch = globalThis.fetch;
const calls = [];
globalThis.fetch = async input => {
  const url = new URL(input);
  calls.push(url);
  if (url.hostname === "nominatim.openstreetmap.org") return new Response(JSON.stringify({ address: { city: "Paris", country: "France" }, display_name: "Paris, France" }), { status: 200, headers: { "content-type": "application/json" } });
  return new Response(JSON.stringify({
    code: 200,
    data: {
      timings: { Fajr: "05:00", Dhuhr: "12:00", Asr: "15:00", Maghrib: "18:00", Isha: "19:00" },
      meta: { timezone: "Europe/Paris" }
    }
  }), { status: 200, headers: { "content-type": "application/json" } });
};

async function invoke(query) {
  const request = new Request("https://daleelak.test/api/prayer" + query);
  return onRequest({ request, env: {} });
}

try {
  const globalResponse = await invoke("?city=Paris&country=France&method=3&school=0");
  assert.equal(globalResponse.status, 200, "global city lookup should succeed");
  const globalPayload = await globalResponse.json();
  assert.equal(globalPayload.data.meta.timezone, "Europe/Paris");
  assert.equal(calls[0].searchParams.get("city"), "Paris");
  assert.equal(calls[0].searchParams.get("country"), "France");
  assert.equal(calls[0].searchParams.get("method"), "3");

  const calendarResponse = await invoke("?kind=calendar&year=2026&month=12&city=Tokyo&country=Japan&method=3");
  assert.equal(calendarResponse.status, 200, "international city calendar should succeed");
  assert.match(calls[1].pathname, /calendarByCity\/2026\/12$/);
  assert.equal(calls[1].searchParams.get("city"), "Tokyo");
  assert.equal(calls[1].searchParams.get("country"), "Japan");

  const beforeInvalid = calls.length;
  const invalidResponse = await invoke("?city=%3Cscript%3E&country=France");
  assert.equal(invalidResponse.status, 400, "invalid place names should be rejected");
  assert.equal(calls.length, beforeInvalid, "invalid input must not reach the upstream provider");

  const gpsResponse = await invoke("?mode=gps&latitude=48.85&longitude=2.35&method=3");
  assert.equal(gpsResponse.status, 200, "GPS lookup should succeed");
  assert.match(calls[beforeInvalid].pathname, /\/timings$/);
  assert.equal(calls[beforeInvalid].searchParams.get("latitude"), "48.85");
  assert.equal(calls[beforeInvalid].searchParams.get("longitude"), "2.35");

  const reverseRequest = new Request("https://daleelak.test/api/location/reverse?latitude=48.85&longitude=2.35&lang=fr");
  const reverseResponse = await onRequest({ request: reverseRequest, env: {} });
  assert.equal(reverseResponse.status, 200, "reverse geocoding should succeed");
  const reversePayload = await reverseResponse.json();
  assert.equal(reversePayload.city, "Paris");
  assert.equal(reversePayload.country, "France");

  console.log("Prayer API tests passed: global city, calendar, input validation, GPS, and reverse geocoding.");
} finally {
  globalThis.fetch = originalFetch;
}
