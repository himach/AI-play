# MCP File Reader Project

This project contains both an MCP (Model Context Protocol) server for reading local files and an interactive client for chatting about file contents.

## Project Structure

```
MCP/
├── server.js              # MCP File Reader Server (JavaScript)
├── server.ts              # MCP File Reader Server (TypeScript)
├── test_server.js         # Server test script
├── package.json           # Server dependencies
├── mcp-config.json        # MCP server configuration
├── examples/              # Example configurations for different MCP clients
├── MCP-client/            # Interactive MCP client
│   ├── client.js          # Main client (JavaScript)
│   ├── client.ts          # Main client (TypeScript)
│   ├── test_client.js     # Client test script
│   ├── package.json       # Client dependencies
│   ├── README.md          # Client documentation
│   └── install.bat/sh     # Installation scripts
└── README.md              # This file
```

## Components

### 1. MCP File Reader Server

A Model Context Protocol server that provides tools for reading and exploring local files on your system.

**Features:**
- `read_file` - Read the contents of a local file
- `list_directory` - List the contents of a directory  
- `file_info` - Get detailed information about a file

**Setup:**
```bash
cd MCP
npm install
npm start  # or: node server.js
```

### 2. MCP File Chat Client

An interactive command-line client that connects to the MCP server and provides a conversational interface for exploring files.

**Features:**
- Interactive chat interface with natural language commands
- File reading and analysis
- Directory browsing
- Conversation history
- Smart responses based on file content

**Setup:**
```bash
cd MCP/MCP-client
npm install
npm start  # or: node client.js
```

## Quick Start

### Option 1: Use the Interactive Client (Recommended)

1. **Install server dependencies:**
   ```bash
   cd MCP
   npm install
   ```

2. **Install client dependencies:**
   ```bash
   cd MCP-client
   npm install
   ```

3. **Start the interactive client:**
   ```bash
   npm start
   ```

4. **Use commands like:**
   ```
   read ../server.js          # Read a file
   list .                     # List current directory
   what is this file?         # Ask about the loaded file
   help                       # Show all commands
   ```

### Option 2: Use with External MCP Clients

Configure your MCP client (like Claude Desktop) to connect to the server:

```json
{
  "mcpServers": {
    "file-reader": {
      "command": "node",
      "args": ["C:/Development/MCP/server.js"],
      "env": {
        "NODE_PATH": "C:/Development/MCP"
      }
    }
  }
}
```

## Example Usage

### Server Tools

```javascript
// Read a file
{
  "name": "read_file",
  "arguments": {
    "file_path": "example.txt",
    "max_lines": 100
  }
}

// List directory
{
  "name": "list_directory", 
  "arguments": {
    "directory_path": ".",
    "include_hidden": false
  }
}

// Get file info
{
  "name": "file_info",
  "arguments": {
    "file_path": "example.txt"
  }
}
```

### Client Commands

```
> read ../server.js
📖 Reading file: ../server.js
📄 File content: [file content displayed]

> what is this file?
🤔 Let me analyze the loaded files to answer your question...
💬 The file "server.js" contains 150 lines and 12345 characters. It appears to be a JavaScript/TypeScript file.

> list .
📁 Listing directory: .
📋 Directory contents: [directory listing displayed]
```

## Development

### Server Development

```bash
cd MCP
npm run dev  # Runs with Node.js watch mode
```

### Client Development

```bash
cd MCP/MCP-client
npm run dev  # Runs with Node.js watch mode
```

### Testing

```bash
# Test server
cd MCP
npm test

# Test client  
cd MCP/MCP-client
npm test
```

## Security Considerations

⚠️ **Important Security Notes:**

- Both the server and client can read any file on your system that the Node.js process has access to
- Be careful when using this with AI assistants that might request sensitive files
- Consider implementing additional security measures like:
  - File path restrictions
  - File type filtering
  - User permission checks
  - Sandboxing

## Troubleshooting

### Common Issues

1. **Import Error**: Make sure you've installed the dependencies:
   ```bash
   npm install
   ```

2. **Permission Denied**: Ensure the Node.js process has read permissions for the files you're trying to access.

3. **File Not Found**: Check that the file path is correct and the file exists.

4. **Server Connection Failed**: Make sure the MCP server is running and accessible.

### Debugging

Enable debug logging:
```bash
# Server
node --inspect server.js

# Client
DEBUG=* node client.js
```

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

## License

This project is open source. Feel free to modify and distribute as needed.
