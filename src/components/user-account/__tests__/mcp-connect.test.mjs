import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  MCP_AGENT_GUIDE_PATH,
  MCP_CHAT_APPS,
  MCP_MANUAL_SETUP_PATH,
  MCP_SERVER_NAME,
  MCP_SUPPORTED_APPS,
  buildMcpConnectPrompt,
  getMcpExampleRequests,
  getMcpStarterPrompt,
  resolveMcpGuideUrls,
  resolveMcpUrl,
  resolveNdpUrl,
  resolveNitxApiBaseUrl,
} from "../mcp-connect.ts";

const MODAL = "src/components/user-account/account-preferences-modal.tsx";
const readSource = (relativePath) =>
  fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");

/** Runs `run` with the three variables set as given, then puts them back. */
function withEnv({ api, mcp, ndp }, run) {
  const before = {
    api: process.env.NEXT_PUBLIC_API_URL,
    mcp: process.env.NEXT_PUBLIC_MCP_URL,
    ndp: process.env.NEXT_PUBLIC_NDP_URL,
  };
  const set = (name, value) => {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  };
  set("NEXT_PUBLIC_API_URL", api);
  set("NEXT_PUBLIC_MCP_URL", mcp);
  set("NEXT_PUBLIC_NDP_URL", ndp);
  try {
    run();
  } finally {
    set("NEXT_PUBLIC_API_URL", before.api);
    set("NEXT_PUBLIC_MCP_URL", before.mcp);
    set("NEXT_PUBLIC_NDP_URL", before.ndp);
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

test("the developer platform address comes from the host or the environment, never a fixed one", () => {
  withEnv({}, () => {
    assert.equal(resolveNdpUrl(), "");
    assert.deepEqual(resolveMcpGuideUrls(), { agentGuide: "", manualSetup: "" });
  });
  withEnv({ ndp: " https://ndp.example.test/ " }, () => {
    assert.equal(resolveNdpUrl(), "https://ndp.example.test");
    assert.deepEqual(resolveMcpGuideUrls(), {
      agentGuide: `https://ndp.example.test${MCP_AGENT_GUIDE_PATH}`,
      manualSetup: `https://ndp.example.test${MCP_MANUAL_SETUP_PATH}`,
    });
    // What the host passes wins over the variable.
    assert.equal(resolveNdpUrl("https://own.example.test"), "https://own.example.test");
  });
  const source = readSource("src/components/user-account/mcp-connect.ts");
  assert.ok(!source.includes("nitx.dev"));
});

test("the prompt names the server of the environment and the agent guide", () => {
  const prompt = buildMcpConnectPrompt({
    mcpUrl: "https://api.dev.nitx.app/mcp",
    agentGuideUrl: "https://ndp.example.test/ai/connect.md",
  });
  assert.ok(prompt.includes("https://api.dev.nitx.app/mcp"));
  assert.ok(prompt.includes("https://ndp.example.test/ai/connect.md"));
  assert.match(prompt, /sign-in/);
  assert.doesNotMatch(prompt, /[\u2013\u2014]/);
});

test("without a guide the prompt still tells the agent what it needs", () => {
  const prompt = buildMcpConnectPrompt({ mcpUrl: "https://api.nitx.app/mcp" });
  assert.ok(prompt.includes("https://api.nitx.app/mcp"));
  assert.ok(prompt.includes(`under the name ${MCP_SERVER_NAME}`));
  assert.match(prompt, /OAuth/);
  assert.doesNotMatch(prompt, /setup guide/);
});

test("example requests fit the product and the language", () => {
  const signage = getMcpExampleRequests("signage");
  assert.equal(signage.length, 3);
  assert.equal(signage[0], getMcpStarterPrompt("signage"));
  assert.equal(getMcpExampleRequests("ads").length, 1);
  const arabic = getMcpExampleRequests("signage", "ar");
  assert.equal(arabic.length, signage.length);
  for (const request of arabic) assert.match(request, /[\u0600-\u06FF]/);
});

test("the section offers one prompt, not a tab per app", () => {
  const modal = readSource(MODAL);
  assert.ok(modal.includes("buildMcpConnectPrompt("));
  assert.ok(!modal.includes('role="tablist"'));
  assert.ok(!modal.includes("claude mcp add"));
  assert.deepEqual([...MCP_SUPPORTED_APPS], ["Claude Code", "Codex", "Cursor"]);
});

test("the Claude and ChatGPT apps are their own options, added by address", () => {
  assert.deepEqual(MCP_CHAT_APPS.map((app) => app.key), ["claude", "chatgpt"]);
  for (const app of MCP_CHAT_APPS) {
    assert.match(app.addUrl, /^https:\/\//);
    assert.ok(app.guidePath.startsWith(`${MCP_MANUAL_SETUP_PATH}/`));
    // The prompt cannot work in a chat app, so none is listed as a prompt app.
    assert.ok(!MCP_SUPPORTED_APPS.includes(app.name));
  }
  const modal = readSource(MODAL);
  assert.ok(modal.includes("Add custom connector"));
  assert.ok(modal.includes("Add custom MCP server"));
});
