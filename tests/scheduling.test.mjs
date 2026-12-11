import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

function generateSlots(operatingHours, slotDurationMinutes, bookedSlots = new Set()) {
  const parts = operatingHours.split("-");
  if (parts.length !== 2) return [];
  const parse = (v) => {
    const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v);
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };
  const start = parse(parts[0]);
  const end = parse(parts[1]);
  if (start === null || end === null || end <= start || slotDurationMinutes <= 0) {
    return [];
  }
  const slots = [];
  for (let m = start; m + slotDurationMinutes <= end; m += slotDurationMinutes) {
    const slot = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    if (!bookedSlots.has(slot)) slots.push(slot);
  }
  return slots;
}

function verifyMetaSignature(body, signature, appSecret) {
  if (!signature?.startsWith("sha256=")) return false;
  const provided = signature.slice("sha256=".length).toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(provided)) return false;
  const expected = createHmac("sha256", appSecret).update(body).digest("hex");
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  }
  return diff === 0;
}

describe("slot generation", () => {
  it("generates 30-minute slots within operating hours and excludes booked ones", () => {
    const slots = generateSlots("09:00-11:00", 30, new Set(["09:30", "10:30"]));
    assert.deepEqual(slots, ["09:00", "10:00"]);
  });

  it("returns empty array for invalid operating hours or zero duration", () => {
    assert.deepEqual(generateSlots("17:00-09:00", 30), []);
    assert.deepEqual(generateSlots("09:00-17:00", 0), []);
  });
});

describe("Meta webhook signature verification", () => {
  it("accepts a valid sha256 HMAC signature and rejects tampered payloads", () => {
    const secret = "test_app_secret";
    const body = JSON.stringify({ object: "page", entry: [] });
    const sig = "sha256=" + createHmac("sha256", secret).update(body).digest("hex");

    assert.equal(verifyMetaSignature(body, sig, secret), true);
    assert.equal(verifyMetaSignature(body + " ", sig, secret), false);
    assert.equal(verifyMetaSignature(body, "sha256=invalid", secret), false);
  });
});
