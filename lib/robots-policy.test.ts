import assert from "node:assert/strict";
import test from "node:test";
import { isPublicProductionContext } from "./robots-policy.ts";

test("allows indexing when every configured context explicitly identifies Production", () => {
  assert.equal(isPublicProductionContext("production", undefined), true);
  assert.equal(isPublicProductionContext(undefined, "production"), true);
  assert.equal(isPublicProductionContext("production", "production"), true);
});

test("blocks Vercel previews, Netlify branch deploys, and deploy previews", () => {
  assert.equal(isPublicProductionContext("preview", undefined), false);
  assert.equal(isPublicProductionContext(undefined, "branch-deploy"), false);
  assert.equal(isPublicProductionContext(undefined, "deploy-preview"), false);
});

test("blocks contradictory, unknown, missing, and development contexts", () => {
  assert.equal(isPublicProductionContext("preview", "production"), false);
  assert.equal(isPublicProductionContext("production", "branch-deploy"), false);
  assert.equal(isPublicProductionContext(undefined, undefined), false);
  assert.equal(isPublicProductionContext("development", undefined), false);
  assert.equal(isPublicProductionContext(undefined, "dev"), false);
  assert.equal(isPublicProductionContext("", ""), false);
});
