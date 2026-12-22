/**
 * Values for the Connect to MCP section of General Settings.
 *
 * Nitx runs one MCP server for every product, on the same host as the Nitx API,
 * so the section works out its URL from the environment the dashboard was built
 * for instead of each dashboard passing it.
 */

/** Where the MCP server answers on the API host. */
const MCP_PATH = "/mcp";

/** The name the agent registers the server under in the person's AI app. */
export const MCP_SERVER_NAME = "nitx";

/**
 * The guide an agent follows to connect itself, on the Nitx Development
 * Platform (NDP). NDP serves it at this path as plain Markdown.
 */
export const MCP_AGENT_GUIDE_PATH = "/ai/connect.md";

/** The NDP page with the manual steps for each AI app. */
export const MCP_MANUAL_SETUP_PATH = "/docs/ai";

/**
 * The AI apps the prompt works in: the ones that can add a server to
 * themselves. The Claude and ChatGPT chat apps cannot, so a person adds Nitx
 * there by its address (see MCP_CHAT_APPS).
 */
export const MCP_SUPPORTED_APPS = ["Claude Code", "Codex", "Cursor"] as const;

/** The name a person gives Nitx when a chat app asks for one. */
export const MCP_CONNECTOR_NAME = "Nitx";

export type McpChatAppKey = "claude" | "chatgpt";

export interface McpChatApp {
  key: McpChatAppKey;
  name: string;
  /** The page of the app where a custom connector is added. */
  addUrl: string;
  /** This app's page under the manual setup pages on NDP. */
  guidePath: string;
}

/**
 * The chat apps. Until Nitx is listed in their directories, a person adds it
 * as a custom connector: paste the server address, then sign in.
 */
export const MCP_CHAT_APPS: readonly McpChatApp[] = [
  {
    key: "claude",
    name: "Claude",
    addUrl: "https://claude.ai/customize/connectors",
    guidePath: `${MCP_MANUAL_SETUP_PATH}/claude`,
  },
  {
    key: "chatgpt",
    name: "ChatGPT",
    addUrl: "https://chatgpt.com/plugins",
    guidePath: `${MCP_MANUAL_SETUP_PATH}/chatgpt`,
  },
];

const trimmed = (value?: string | null): string => (value ?? "").trim();

/**
 * The Nitx API base URL for this environment: the one the host passes, then
 * NEXT_PUBLIC_API_URL, then a guess from the page's hostname.
 */
export function resolveNitxApiBaseUrl(apiUrl?: string, hostname?: string): string {
  const fromEnv =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_API_URL : undefined;
  const given = trimmed(apiUrl) || trimmed(fromEnv);
  if (given) return given;

  const host =
    hostname ?? (typeof window !== "undefined" ? window.location.hostname : "");
  if (!host) return "";
  if (host.includes(".dev.") || host === "localhost" || host === "127.0.0.1") {
    return "https://api.dev.nitx.app";
  }
  if (host.endsWith(".nitx.app")) return "https://api.nitx.app";
  if (host.endsWith(".nitx.io")) return "https://api.nitx.io";
  return "https://api.dev.nitx.app";
}

export interface ResolveMcpUrlOptions {
  /** The URL the host passed as `mcpUrl`. Wins over everything else. */
  mcpUrl?: string;
  /** The API base URL the host passed as `apiUrl`. */
  apiUrl?: string;
  /** The page's hostname. Defaults to `window.location.hostname`. */
  hostname?: string;
}

/**
 * The MCP server URL to show: the host's `mcpUrl`, then NEXT_PUBLIC_MCP_URL,
 * then the API host with `/mcp`. A path on the API URL is dropped, because the
 * server answers at the root of the host.
 */
export function resolveMcpUrl(options: ResolveMcpUrlOptions = {}): string {
  const fromProp = trimmed(options.mcpUrl);
  if (fromProp) return fromProp;

  const fromEnv = trimmed(
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_MCP_URL : undefined,
  );
  if (fromEnv) return fromEnv;

  const apiBaseUrl = resolveNitxApiBaseUrl(options.apiUrl, options.hostname);
  if (!apiBaseUrl) return "";
  try {
    return new URL(MCP_PATH, apiBaseUrl).toString();
  } catch {
    return `${apiBaseUrl.replace(/\/+$/, "")}${MCP_PATH}`;
  }
}

/**
 * The address of NDP: the host's `ndpUrl`, then NEXT_PUBLIC_NDP_URL. Empty when
 * neither is set. There is no guess from the hostname, because a prompt that
 * points an agent at a page that is not there is worse than one with no link.
 */
export function resolveNdpUrl(ndpUrl?: string): string {
  const fromEnv =
    typeof process !== "undefined" ? process.env.NEXT_PUBLIC_NDP_URL : undefined;
  return (trimmed(ndpUrl) || trimmed(fromEnv)).replace(/\/+$/, "");
}

/** Where the agent guide and the manual setup pages are, or "" without an NDP address. */
export function resolveMcpGuideUrls(ndpUrl?: string): { agentGuide: string; manualSetup: string } {
  const base = resolveNdpUrl(ndpUrl);
  if (!base) return { agentGuide: "", manualSetup: "" };
  return {
    agentGuide: `${base}${MCP_AGENT_GUIDE_PATH}`,
    manualSetup: `${base}${MCP_MANUAL_SETUP_PATH}`,
  };
}

export interface BuildMcpConnectPromptOptions {
  /** The MCP server of this environment (see resolveMcpUrl). */
  mcpUrl: string;
  /** The agent guide on NDP. Left out, the prompt carries the facts the agent needs itself. */
  agentGuideUrl?: string;
}

/**
 * What a person pastes into their AI app. The agent adds the server, starts
 * the sign-in and reports back, so the person only approves in the browser.
 * Kept in step with connectPrompt in nitx-developer-platform (lib/ai.ts).
 */
export function buildMcpConnectPrompt({ mcpUrl, agentGuideUrl }: BuildMcpConnectPromptOptions): string {
  const guide = trimmed(agentGuideUrl);
  const add = guide
    ? `Follow the setup guide at ${guide} and add the Nitx MCP server at ${mcpUrl}.`
    : `Add the remote MCP server at ${mcpUrl} under the name ${MCP_SERVER_NAME}. It uses HTTP and signs in with OAuth in the browser.`;
  return [
    "Connect this app to Nitx for me.",
    add,
    "Start the sign-in, wait while I approve it in my browser, then tell me what you can do with Nitx.",
  ].join(" ");
}

/** A first request that the product's MCP tools can answer. */
export function getMcpStarterPrompt(platform?: string): string {
  return getMcpExampleRequests(platform)[0];
}

/** Requests to try once the app is connected. The first fits the product the person is in. */
export function getMcpExampleRequests(platform?: string, language: "en" | "ar" = "en"): string[] {
  const ar = language === "ar";
  const account = ar
    ? "استخدم Nitx لعرض مساحاتي وكم استخدمت من خطتي."
    : "Use Nitx to show my spaces and how much of my plan I have used.";
  if (platform === "signage") {
    return [
      ar
        ? "استخدم Nitx لعرض شاشاتي وأخبرني أيها غير متصل."
        : "Use Nitx to list my screens and tell me which ones are offline.",
      ar
        ? "استخدم Nitx لعرض ما تعرضه كل شاشة من شاشاتي الآن."
        : "Use Nitx to show what each of my screens is playing now.",
      account,
    ];
  }
  if (platform === "studio") {
    return [
      ar
        ? "استخدم Nitx لإنشاء صورة لحملة تخفيضات الصيف."
        : "Use Nitx to generate an image for a summer sale campaign.",
      account,
    ];
  }
  return [account];
}
