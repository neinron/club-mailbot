import test from "node:test";
import assert from "node:assert/strict";
import { sharedTemplateClient } from "../server/shared-templates.js";

const token = "test-template-access-".repeat(3);
test("server sends only the template to the fixed, authenticated portal route", async () => {
  const sub = { title:"Jaron interview", subject:"Hello {{firstName}}", body:"Hi {{name}}" };
  const proxy = sharedTemplateClient({CLUB_PORTAL_URL:"http://127.0.0.1:8786",CLUB_TEMPLATE_API_TOKEN:token}, async (url, init) => {
    assert.equal(url.href, "http://127.0.0.1:8786/team/settings/email-templates/api/v1/templates/1/");
    assert.equal(init.redirect, "error");
    assert.equal(init.headers.authorization, "Bearer " + token);
    assert.deepEqual(JSON.parse(init.body), sub);
    return Response.json({error:"Version conflict"}, {status:409});
  });
  assert.equal((await proxy("PUT","1",sub)).status,409);
});
test("rejects remote plain HTTP and reports an unreachable shared library", async () => {
  let called = false;
  const fetcher = async () => { called=true; throw new Error("offline"); };
  const client = url => sharedTemplateClient({CLUB_PORTAL_URL:url,CLUB_TEMPLATE_API_TOKEN:token},fetcher);
  assert.equal((await client("http://insecure.example")("GET")).status,503);
  assert.equal(called,false);
  assert.equal((await client("https://portal.example")("GET")).status,503);
  assert.equal(called,true);
});
