import { test } from "node:test";
import assert from "node:assert/strict";
import { startGoogleOAuth } from "../../functions/api/auth/google/_oauth.js";

test("Google OAuth moves to callback origin before issuing a host-only state cookie", async () => {
  const response = await startGoogleOAuth({
    request: new Request("http://127.0.0.1:8788/api/auth/google?returnTo=%2Fspace&invite=example"),
    env: { AUTH_BASE_URL: "http://localhost:8788" },
  });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get("location"), "http://localhost:8788/api/auth/google?returnTo=%2Fspace&invite=example");
  assert.equal(response.headers.get("set-cookie"), null);
});

test("Google OAuth stays on its configured origin", async () => {
  const response = await startGoogleOAuth({
    request: new Request("http://localhost:8788/api/auth/google"),
    env: { AUTH_BASE_URL: "http://localhost:8788" },
  });
  assert.equal(response.status, 503, "same-origin request reaches configuration validation rather than redirecting");
  assert.equal(response.headers.get("location"), null);
});
