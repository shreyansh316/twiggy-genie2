import { API_URL } from "@/lib/api";

/** One source for every MCP setup snippet, used by the public guide (/mcp) and the key page (/connect). */
export const MCP_URL = `${API_URL}/mcp`;

export type McpApp = "desktop" | "code" | "cursor" | "vscode";

export const MCP_APPS: { id: McpApp; name: string; where: string; steps: string[] }[] = [
  {
    id: "desktop",
    name: "Claude Desktop",
    where: "Settings → Developer → Edit Config",
    steps: [
      "Open Claude Desktop, then Settings → Developer → Edit Config.",
      "Paste this into claude_desktop_config.json. Already have servers? Add just the \"twiggy\" part.",
      "Quit Claude fully (from the tray icon, not just the window) and open it again.",
    ],
  },
  {
    id: "code",
    name: "Claude Code",
    where: "Any terminal",
    steps: ["Run this once in a terminal.", "Start Claude Code as usual. Type /mcp to see Twiggy listed."],
  },
  {
    id: "cursor",
    name: "Cursor",
    where: "~/.cursor/mcp.json",
    steps: [
      "Open Cursor Settings → MCP → Add new global MCP server. This opens mcp.json.",
      "Paste this in and save. Twiggy turns green in the MCP list.",
    ],
  },
  {
    id: "vscode",
    name: "VS Code",
    where: ".vscode/mcp.json",
    steps: [
      "Create .vscode/mcp.json in your project (or run MCP: Open User Configuration).",
      "Paste this in and save, then press Start above the server in the file.",
      "Open Copilot Chat in Agent mode and pick the Twiggy tools.",
    ],
  },
];

export function mcpSnippet(app: McpApp, key: string): string {
  switch (app) {
    case "desktop":
      return `{
  "mcpServers": {
    "twiggy": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${MCP_URL}", "--header", "Authorization:\${AUTH_HEADER}"],
      "env": { "AUTH_HEADER": "Bearer ${key}" }
    }
  }
}`;
    case "code":
      return `claude mcp add --transport http twiggy ${MCP_URL} --header "Authorization: Bearer ${key}"`;
    case "cursor":
      return `{
  "mcpServers": {
    "twiggy": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer ${key}" }
    }
  }
}`;
    case "vscode":
      return `{
  "servers": {
    "twiggy": {
      "type": "http",
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer ${key}" }
    }
  }
}`;
  }
}

export const MCP_TOOLS = [
  ["search_restaurants", "Find open kitchens and dishes that fit your diet, allergies and budget"],
  ["get_menu", "Full menu of one restaurant, with anything unsafe for you marked"],
  ["add_to_cart", "Add or change dishes in your cart"],
  ["view_cart", "Cart with totals, delivery time and budget check"],
  ["preview_order", "The bill, plus a one-time confirmation code (5 minutes)"],
  ["place_order", "Places the order, only with that code"],
  ["track_order", "Where your order is and how long it'll take"],
  ["cancel_order", "Cancel before the kitchen starts cooking"],
] as const;
