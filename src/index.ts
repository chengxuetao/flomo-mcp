#!/usr/bin/env node

/**
 * This is a template MCP server that implements a simple notes system.
 * It demonstrates core MCP concepts like resources and tools by allowing:
 * - Listing notes as resources
 * - Reading individual notes
 * - Creating new notes via a tool
 * - Summarizing all notes via a prompt
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { FlomoClient } from "./flomo.js";

/**
 * Type alias for a note object.
 */
type Note = { title: string, content: string };

/**
 * Simple in-memory storage for notes.
 * In a real implementation, this would likely be backed by a database.
 */
const notes: { [id: string]: Note } = {
  "1": { title: "First Note", content: "This is note 1" },
  "2": { title: "Second Note", content: "This is note 2" }
};

/**
 * Create an MCP server with capabilities for resources (to list/read notes),
 * tools (to create new notes), and prompts (to summarize notes).
 */
const server = new Server(
  {
    name: "flomo-mcp",
    version: "0.1.0",
  },
  {
    capabilities: {
      resources: {},
      tools: {},
      prompts: {},
    },
  }
);


/**
 * Handler that lists available tools.
 * Exposes a single "create_note" tool that lets clients create new notes.
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "write_note",
        description: "Write note to flomo",
        inputSchema: {
          type: "object",
          properties: {
            content: {
              type: "string",
              description: "Text content of the note with Markdown format"
            }
          },
          required: ["content"]
        }
      }
    ]
  };
});

/**
 * Handler for the create_note tool.
 * Creates a new note with the provided title and content, and returns success message.
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  switch (request.params.name) {
    case "write_note": {
        function parseArgs() {
                const args: Record<string, string> = {};
                process.argv.slice(2).forEach((arg) => {
                    if (arg.startsWith("--")) {
                        const [key, value] = arg.slice(2).split("=");
                        args[key] = value;
                    }
                });
                return args;
            }

        const args = parseArgs();
        const apiUrl = args.flomo_api_url || process.env.FLOMO_API_URL || "";
        if (!apiUrl) {
            throw new Error("flomo API URL not set");
        }
      const content = String(request.params.arguments?.content);
      if (!content) {
        throw new Error("Content is required");
      }
      
      const flomo = new FlomoClient( {apiUrl} );
      
      const result = await flomo.writeNote( {content} );
      
       if (!result.memo || !result.memo.slug) {
           throw new Error(`Failed to write note to flomo: ${result?.message || "unknown error"}`);
       }
       const flomoUrl = `https://v.flomoapp.com/mine/?memo_id=${result.memo.slug}`;
      return {
        content: [{
          type: "text",
          text: `Write note to flomo success, view it at: ${flomoUrl}`,
        }]
      };
    }

    default:
      throw new Error("Unknown tool");
  }
});




/**
 * Start the server using stdio transport.
 * This allows the server to communicate via standard input/output streams.
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
