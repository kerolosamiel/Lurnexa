import assert from "node:assert/strict";
import { test } from "node:test";
import { getSiteOrigin } from "./site-origin.js";

const scenarios = [
  ["missing variable", undefined, undefined],
  ["empty variable", "", undefined],
  ["whitespace-only variable", "   ", undefined],
  ["HTTPS origin", " https://STORE.example:443/ ", "https://store.example/"],
  ["HTTP origin", "http://store.example:8080", "http://store.example:8080/"],
  ["invalid URL", "https://[invalid", undefined],
  ["relative URL", "/store", undefined],
  ["unsupported protocol", "ftp://store.example", undefined],
  ["username and password", "https://user:pass@store.example/", undefined],
  ["username only", "https://user@store.example/", undefined],
  ["empty credentials", "https://@store.example/", undefined],
  ["non-root path", "https://store.example/catalog", undefined],
  ["path normalized to root", "https://store.example/catalog/..", undefined],
  ["query string", "https://store.example/?q=dental", undefined],
  ["empty query", "https://store.example/?", undefined],
  ["URL hash", "https://store.example/#featured", undefined],
  ["empty hash", "https://store.example/#", undefined],
];

for (const [name, value, expected] of scenarios) {
  test(name, () => {
    const originalValue = process.env.LURNEXA_SITE_URL;
    try {
      if (value === undefined) {
        delete process.env.LURNEXA_SITE_URL;
      } else {
        process.env.LURNEXA_SITE_URL = value;
      }

      const result = getSiteOrigin();
      if (expected === undefined) {
        assert.equal(result, undefined);
      } else {
        assert.ok(result instanceof URL);
        assert.equal(result.href, expected);
      }
    } finally {
      if (originalValue === undefined) {
        delete process.env.LURNEXA_SITE_URL;
      } else {
        process.env.LURNEXA_SITE_URL = originalValue;
      }
    }
  });
}
