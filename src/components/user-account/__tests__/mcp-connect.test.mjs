import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  MCP_SERVER_NAME,
  getMcpStarterPrompt,
  resolveMcpUrl,
  resolveNitxApiBaseUrl,
} from "../mcp-connect.ts";

const MODAL = "src/components/user-account/account-preferences-modal.tsx";
const readSource = (relativePath) =>
  fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");

/** Runs `run` with the two variables set as given, then puts them back. */
function withEnv({ api, mcp }, run) {
  const before = {
    api: process.env.NEXT_PUBLIC_API_URL,
    mcp: process.env.NEXT_PUBLIC_MCP_URL,
  };
  const set = (name, value) => {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  };
  set("NEXT_PUBLIC_API_URL", api);
  set("NEXT_PUBLIC_MCP_URL", mcp);
  try {
    run();
  } finally {
    set("NEXT_PUBLIC_API_URL", before.api);
    set("NEXT_PUBLIC_MCP_URL", before.mcp);
  }
}

test("the server url follows the api url of the environment", () => {
  withEnv({ api: "https://api.dev.nitx.app" }, () => {
    assert.equal(resolveMcpUrl(), "https://api.dev.nitx.app/mcp");
  });
  withEnv({ api: "https://api.nitx.app/" }, () => {
    assert.equal(resolveMcpUrl(), "https://api.nitx.app/mcp");
  });
});

test("a path on the api url is dropped, the server answers at the root", () => {
  withEnv({ api: "https://api.nitx.app/api/v1" }, () => {
    assert.equal(resolveMcpUrl(), "https://api.nitx.app/mcp");
  });
});

test("NEXT_PUBLIC_MCP_URL wins over the api url", () => {
  withEnv({ api: "https://api.nitx.app", mcp: "https://mcp.example.test/mcp" }, () => {
    assert.equal(resolveMcpUrl(), "https://mcp.example.test/mcp");
  });
  // An empty variable is the same as no variable.
  withEnv({ api: "https://api.nitx.app", mcp: "  " }, () => {
    assert.equal(resolveMcpUrl(), "https://api.nitx.app/mcp");
  });
});

test("the url a dashboard passes wins over both variables", () => {
  withEnv({ api: "https://api.nitx.app", mcp: "https://mcp.example.test/mcp" }, () => {
    assert.equal(
      resolveMcpUrl({ mcpUrl: "https://own.example.test/mcp" }),
      "https://own.example.test/mcp",
    );
  });
});

test("the api url a dashboard passes is used when no variable is set", () => {
  withEnv({}, () => {
    assert.equal(
      resolveMcpUrl({ apiUrl: "https://api.staging.example.test" }),
      "https://api.staging.example.test/mcp",
    );
  });
});

test("with nothing set, the hostname picks the environment", () => {
  withEnv({}, () => {
    assert.equal(resolveMcpUrl({ hostname: "localhost" }), "https://api.dev.nitx.app/mcp");
    assert.equal(
      resolveMcpUrl({ hostname: "signage.dev.nitx.app" }),
      "https://api.dev.nitx.app/mcp",
    );
    assert.equal(resolveMcpUrl({ hostname: "signage.nitx.app" }), "https://api.nitx.app/mcp");
    // No window and no hostname, as on the server: nothing to show yet.
    assert.equal(resolveMcpUrl(), "");
  });
});

test("the api base url keeps the rules the profile update used", () => {
  withEnv({}, () => {
    assert.equal(resolveNitxApiBaseUrl(undefined, "127.0.0.1"), "https://api.dev.nitx.app");
    assert.equal(resolveNitxApiBaseUrl(undefined, "studio.nitx.io"), "https://api.nitx.io");
    assert.equal(resolveNitxApiBaseUrl(undefined, "example.test"), "https://api.dev.nitx.app");
    assert.equal(resolveNitxApiBaseUrl("https://given.example.test", "localhost"), "https://given.example.test");
  });
});

test("the starter prompt fits the product", () => {
  assert.match(getMcpStarterPrompt("signage"), /screens/);
  assert.match(getMcpStarterPrompt("studio"), /generate/);
  assert.match(getMcpStarterPrompt("my-nitx"), /spaces/);
  assert.equal(getMcpStarterPrompt(undefined), getMcpStarterPrompt("ads"));
});

test("one server name for every product", () => {
  assert.equal(MCP_SERVER_NAME, "nitx");
});

test("the modal no longer points at the host that does not exist", () => {
  const modal = readSource(MODAL);
  assert.ok(!modal.includes("mcp.nitx.io"));
  assert.ok(!modal.includes("docs.nitx.io"));
  assert.ok(!modal.includes("nitx-studio"));
  assert.ok(modal.includes("resolveMcpUrl("));
});
