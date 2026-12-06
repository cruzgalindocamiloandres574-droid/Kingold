import assert from "node:assert/strict";
import test from "node:test";
import { isPublicProductionContext } from "./robots-policy.ts";

test("allows indexing only for explicit production deployment contexts", () => {
  assert.equal(isPublicProductionContext("production", undefined), true);
  assert.equal(isPublicProductionContext(undefined, "production"), true);
});

test("blocks Vercel previews, Netlify branch deploys, and deploy previews", () => {
  assert.equal(isPublicProductionContext("preview", undefined), false);
  assert.equal(isPublicProductionContext(undefined, "branch-deploy"), false);
  assert.equal(isPublicProductionContext(undefined, "deploy-preview"), false);
  assert.equal(isPublicProductionContext("preview", "production"), true);
});

test("blocks unknown, missing, and development contexts by default", () => {
  assert.equal(isPublicProductionContext(undefined, undefined), false);
  assert.equal(isPublicProductionContext("development", undefined), false);
  assert.equal(isPublicProductionContext(undefined, "dev"), false);
  assert.equal(isPublicProductionContext("", ""), false);
});
