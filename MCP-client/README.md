# MCP File Chat Client

An interactive MCP client that can chat with users and answer questions based on file contents. This client connects to the MCP File Reader Server and provides a conversational interface for exploring and understanding files.

## Features

- **Interactive Chat Interface**: Command-line chat interface with natural language commands
- **File Reading**: Read any file and ask questions about its content
- **Directory Browsing**: List directory contents to explore your file system
- **File Information**: Get detailed metadata about files
- **Conversation History**: Keep track of your file exploration session
- **Smart Responses**: AI-like responses based on file content analysis

## Commands

| Command | Description |
|---------|-------------|
| `help` | Show available commands |
| `read <file_path>` | Read a file and start chatting about it |
| `list <directory>` | List contents of a directory |
| `info <file_path>` | Get detailed information about a file |
| `history` | Show conversation history |
| `clear` | Clear conversation history |
| `quit` or `exit` | Exit the client |

## Installation

1. Navigate to the MCP-client directory:
   ```bash
   cd MCP/MCP-client
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Usage

### Starting the Client

```bash
npm start
```

Or run directly:
```bash
node client.js
```

### Example Session

```
🚀 Starting MCP File Chat Client...

📡 Starting MCP File Reader Server...
🔌 Connecting to MCP server...
✅ Connected! Available tools: read_file, list_directory, file_info

💬 Interactive chat started! Ask me about files or type "help" for commands.

Available commands:
  help                    - Show this help message
  read <file_path>        - Read a file and chat about it
  list <directory>        - List directory contents
  info <file_path>        - Get file information
  history                 - Show conversation history
  clear                   - Clear conversation history
  quit                    - Exit the client

> read ../server.js
📖 Reading file: ../server.js

📄 File content:
──────────────────────────────────────────────────────────────────
File: ../server.js
Size: 12345 bytes

Content:
#!/usr/bin/env node
/**
 * MCP Server for reading local files
 */
...
──────────────────────────────────────────────────────────────────

💭 What would you like to know about this file?

> what is this file?
🤔 Let me analyze the loaded files to answer your question...

💬 The file "server.js" contains 150 lines and 12345 characters. It appears to be a JavaScript/TypeScript file.

> what does it contain?
🤔 Let me analyze the loaded files to answer your question...

💬 The file contains: "#!/usr/bin/env node
/**
 * MCP Server for reading local files
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
..."
```

## How It Works

1. **Server Connection**: The client automatically starts the MCP File Reader Server
2. **Tool Discovery**: Discovers available tools from the server (read_file, list_directory, file_info)
3. **Interactive Commands**: Processes user commands and calls appropriate server tools
4. **Content Analysis**: Analyzes file content to provide intelligent responses
5. **Conversation Memory**: Maintains context of loaded files and conversation history

## File Type Detection

The client can automatically detect file types based on:
- File extensions (.js, .ts, .py, .json, .md, .txt, .html, .css)
- File content analysis (shebang lines, content patterns)

## Development

### TypeScript Version

A TypeScript version is also available at `client.ts` with full type safety.

### Running in Development Mode

```bash
npm run dev
```

This runs the client with Node.js watch mode for automatic restarts during development.

## Architecture

```
┌─────────────────┐    MCP Protocol    ┌─────────────────┐
│   Chat Client   │ ◄────────────────► │  File Server    │
│                 │                    │                 │
│ • Interactive   │                    │ • read_file     │
│ • Commands      │                    │ • list_directory│
│ • History       │                    │ • file_info     │
│ • Smart AI      │                    │                 │
└─────────────────┘                    └─────────────────┘
```

## Security Notes

⚠️ **Important**: This client can read any file on your system that the Node.js process has access to. Be careful when using it and ensure you trust the files you're reading.

## Troubleshooting

### Common Issues

1. **Server Connection Failed**: Make sure the MCP server is properly installed and accessible
2. **File Not Found**: Check that the file path is correct and the file exists
3. **Permission Denied**: Ensure the Node.js process has read permissions for the files

### Debug Mode

Run with additional logging:
```bash
DEBUG=* node client.js
```

## License

MIT License - feel free to modify and distribute as needed.
