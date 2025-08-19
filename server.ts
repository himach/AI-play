#!/usr/bin/env node
/**
 * MCP Server for reading local files (TypeScript version)
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FileReadArgs {
  file_path: string;
  encoding?: string;
  max_lines?: number;
}

interface DirectoryListArgs {
  directory_path: string;
  include_hidden?: boolean;
}

interface FileInfoArgs {
  file_path: string;
}

// Create MCP server instance
const server = new Server(
  {
    name: 'file-reader',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define tools
const tools = [
  {
    name: 'read_file',
    description: 'Read the contents of a local file',
    inputSchema: {
      type: 'object',
      properties: {
        file_path: {
          type: 'string',
          description: 'Path to the file to read (relative or absolute)',
        },
        encoding: {
          type: 'string',
          description: 'File encoding (default: utf-8)',
          default: 'utf-8',
        },
        max_lines: {
          type: 'integer',
          description: 'Maximum number of lines to read (optional, reads entire file if not specified)',
        },
      },
      required: ['file_path'],
    },
  },
  {
    name: 'list_directory',
    description: 'List contents of a directory',
    inputSchema: {
      type: 'object',
      properties: {
        directory_path: {
          type: 'string',
          description: 'Path to the directory to list (relative or absolute)',
        },
        include_hidden: {
          type: 'boolean',
          description: 'Include hidden files (default: false)',
          default: false,
        },
      },
      required: ['directory_path'],
    },
  },
  {
    name: 'file_info',
    description: 'Get information about a file',
    inputSchema: {
      type: 'object',
      properties: {
        file_path: {
          type: 'string',
          description: 'Path to the file to get info about',
        },
      },
      required: ['file_path'],
    },
  },
];

// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools,
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'read_file':
      return await readFile(args as FileReadArgs);
    case 'list_directory':
      return await listDirectory(args as DirectoryListArgs);
    case 'file_info':
      return await fileInfo(args as FileInfoArgs);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
});

async function readFile(args: FileReadArgs) {
  const { file_path, encoding = 'utf-8', max_lines } = args;

  if (!file_path) {
    throw new Error('file_path is required');
  }

  try {
    // Resolve path relative to current working directory if not absolute
    const resolvedPath = path.isAbsolute(file_path) ? file_path : path.resolve(process.cwd(), file_path);

    // Check if file exists
    const stats = await fs.stat(resolvedPath);
    if (!stats.isFile()) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: '${file_path}' is not a file`,
          },
        ],
      };
    }

    // Read file content
    let content = await fs.readFile(resolvedPath, encoding);

    if (max_lines !== undefined) {
      const lines = content.split('\n');
      const truncatedLines = lines.slice(0, max_lines);
      content = truncatedLines.join('\n');
      if (lines.length > max_lines) {
        content += `\n... (truncated at ${max_lines} lines)`;
      }
    }

    return {
      content: [
        {
          type: 'text',
          text: `File: ${file_path}\nSize: ${stats.size} bytes\n\nContent:\n${content}`,
        },
      ],
    };
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return {
        content: [
          {
            type: 'text',
            text: `Error: File '${file_path}' does not exist`,
          },
        ],
      };
    }
    if (error.code === 'EISDIR') {
      return {
        content: [
          {
            type: 'text',
            text: `Error: '${file_path}' is a directory, not a file`,
          },
        ],
      };
    }
    return {
      content: [
        {
          type: 'text',
          text: `Error reading file '${file_path}': ${error.message}`,
        },
      ],
    };
  }
}

async function listDirectory(args: DirectoryListArgs) {
  const { directory_path, include_hidden = false } = args;

  if (!directory_path) {
    throw new Error('directory_path is required');
  }

  try {
    // Resolve path relative to current working directory if not absolute
    const resolvedPath = path.isAbsolute(directory_path) ? directory_path : path.resolve(process.cwd(), directory_path);

    // Check if directory exists
    const stats = await fs.stat(resolvedPath);
    if (!stats.isDirectory()) {
      return {
        content: [
          {
            type: 'text',
            text: `Error: '${directory_path}' is not a directory`,
          },
        ],
      };
    }

    // List directory contents
    const items = await fs.readdir(resolvedPath, { withFileTypes: true });
    const filteredItems = include_hidden ? items : items.filter(item => !item.name.startsWith('.'));

    const itemDetails = await Promise.all(
      filteredItems.map(async (item) => {
        const itemPath = path.join(resolvedPath, item.name);
        const itemStats = await fs.stat(itemPath);
        const itemType = item.isDirectory() ? '📁' : '📄';
        const size = item.isFile() ? `${itemStats.size} bytes` : 'N/A';
        return `${itemType} ${item.name} (${size})`;
      })
    );

    itemDetails.sort();
    const content = `Directory: ${directory_path}\n\nContents:\n${itemDetails.join('\n')}`;

    return {
      content: [
        {
          type: 'text',
          text: content,
        },
      ],
    };
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return {
        content: [
          {
            type: 'text',
            text: `Error: Directory '${directory_path}' does not exist`,
          },
        ],
      };
    }
    return {
      content: [
        {
          type: 'text',
          text: `Error listing directory '${directory_path}': ${error.message}`,
        },
      ],
    };
  }
}

async function fileInfo(args: FileInfoArgs) {
  const { file_path } = args;

  if (!file_path) {
    throw new Error('file_path is required');
  }

  try {
    // Resolve path relative to current working directory if not absolute
    const resolvedPath = path.isAbsolute(file_path) ? file_path : path.resolve(process.cwd(), file_path);

    // Get file stats
    const stats = await fs.stat(resolvedPath);
    const sizeHuman = stats.size < 1024 * 1024 
      ? `${(stats.size / 1024).toFixed(2)} KB` 
      : `${(stats.size / (1024 * 1024)).toFixed(2)} MB`;

    const info = {
      name: path.basename(resolvedPath),
      path: resolvedPath,
      size: stats.size,
      size_human: sizeHuman,
      is_file: stats.isFile(),
      is_dir: stats.isDirectory(),
      created: stats.birthtime,
      modified: stats.mtime,
      permissions: (stats.mode & 0o777).toString(8),
    };

    const content = `File Information:
Name: ${info.name}
Path: ${info.path}
Size: ${info.size} bytes (${info.size_human})
Type: ${info.is_dir ? 'Directory' : 'File'}
Created: ${info.created}
Modified: ${info.modified}
Permissions: ${info.permissions}`;

    return {
      content: [
        {
          type: 'text',
          text: content,
        },
      ],
    };
  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return {
        content: [
          {
            type: 'text',
            text: `Error: File '${file_path}' does not exist`,
          },
        ],
      };
    }
    return {
      content: [
        {
          type: 'text',
          text: `Error getting file info for '${file_path}': ${error.message}`,
        },
      ],
    };
  }
}

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP File Reader Server started');
}

main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
