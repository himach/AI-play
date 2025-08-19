#!/usr/bin/env node
/**
 * Interactive MCP Client for chatting about file contents
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import readline from 'readline';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class FileChatClient {
  constructor() {
    this.client = new Client({
      name: 'file-chat-client',
      version: '1.0.0',
    });
    
    this.tools = [];
    this.conversationHistory = [];
    
    // Initialize readline interface
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: '> '
    });
  }

  async start() {
    try {
      console.log('🚀 Starting MCP File Chat Client...\n');
      
      // Connect to the server (transport will spawn it)
      await this.connectToServer();
      
      // Start interactive chat
      await this.startChat();
      
    } catch (error) {
      console.error('❌ Error starting client:', error);
      process.exit(1);
    }
  }

  async connectToServer() {
    console.log('🔌 Connecting to MCP server...');
    
    // Spawn server via transport
    const transport = new StdioClientTransport({
      command: 'node',
      args: ['server.js'],
      cwd: path.join(__dirname, '..'),
      env: { NODE_PATH: path.join(__dirname, '..') }
    });

    // Connect to the server
    await this.client.connect(transport);

    // Get available tools
    const toolsResponse = await this.client.listTools();
    this.tools = toolsResponse.tools;
    
    console.log(`✅ Connected! Available tools: ${this.tools.map(t => t.name).join(', ')}\n`);
  }

  async startChat() {
    console.log('💬 Interactive chat started! Ask me about files or type "help" for commands.\n');
    console.log('Available commands:');
    console.log('  help                    - Show this help message');
    console.log('  read <file_path>        - Read a file and chat about it');
    console.log('  list <directory>        - List directory contents');
    console.log('  info <file_path>        - Get file information');
    console.log('  history                 - Show conversation history');
    console.log('  clear                   - Clear conversation history');
    console.log('  quit                    - Exit the client\n');

    this.rl.prompt();

    this.rl.on('line', async (input) => {
      const trimmedInput = input.trim();
      
      if (trimmedInput === 'quit' || trimmedInput === 'exit') {
        await this.cleanup();
        process.exit(0);
      }
      
      if (trimmedInput === 'help') {
        this.showHelp();
      } else if (trimmedInput === 'history') {
        this.showHistory();
      } else if (trimmedInput === 'clear') {
        this.clearHistory();
      } else if (trimmedInput.startsWith('read ')) {
        const filePath = trimmedInput.substring(5).trim();
        await this.readFileAndChat(filePath);
      } else if (trimmedInput.startsWith('list ')) {
        const dirPath = trimmedInput.substring(5).trim();
        await this.listDirectory(dirPath);
      } else if (trimmedInput.startsWith('info ')) {
        const filePath = trimmedInput.substring(5).trim();
        await this.getFileInfo(filePath);
      } else if (trimmedInput) {
        // Treat as a general question
        await this.handleGeneralQuestion(trimmedInput);
      }
      
      this.rl.prompt();
    });
  }

  async readFileAndChat(filePath) {
    try {
      console.log(`📖 Reading file: ${filePath}`);
      
      // Call the read_file tool
      const result = await this.client.callTool({
        name: 'read_file',
        arguments: { file_path: filePath }
      });

      if (result.content && result.content[0]) {
        const fileContent = result.content[0].text;
        console.log('\n📄 File content:');
        console.log('─'.repeat(50));
        console.log(fileContent);
        console.log('─'.repeat(50));
        
        // Add to conversation history
        this.conversationHistory.push({
          type: 'file_read',
          file: filePath,
          content: fileContent,
          timestamp: new Date()
        });
        
        // Ask user what they want to know about the file
        console.log('\n💭 What would you like to know about this file?');
        
      } else {
        console.log('❌ No content received from file read');
      }
      
    } catch (error) {
      console.error(`❌ Error reading file: ${error.message}`);
    }
  }

  async listDirectory(dirPath) {
    try {
      console.log(`📁 Listing directory: ${dirPath}`);
      
      const result = await this.client.callTool({
        name: 'list_directory',
        arguments: { directory_path: dirPath }
      });

      if (result.content && result.content[0]) {
        console.log('\n📋 Directory contents:');
        console.log('─'.repeat(50));
        console.log(result.content[0].text);
        console.log('─'.repeat(50));
      }
      
    } catch (error) {
      console.error(`❌ Error listing directory: ${error.message}`);
    }
  }

  async getFileInfo(filePath) {
    try {
      console.log(`ℹ️  Getting file info: ${filePath}`);
      
      const result = await this.client.callTool({
        name: 'file_info',
        arguments: { file_path: filePath }
      });

      if (result.content && result.content[0]) {
        console.log('\n📊 File information:');
        console.log('─'.repeat(50));
        console.log(result.content[0].text);
        console.log('─'.repeat(50));
      }
      
    } catch (error) {
      console.error(`❌ Error getting file info: ${error.message}`);
    }
  }

  async handleGeneralQuestion(question) {
    // Check if we have file content in history to answer questions about
    const recentFiles = this.conversationHistory
      .filter(entry => entry.type === 'file_read')
      .slice(-3); // Last 3 files

    if (recentFiles.length === 0) {
      console.log('💡 I don\'t have any files loaded yet. Use "read <file_path>" to load a file first, then ask me questions about it!');
      return;
    }

    console.log('🤔 Let me analyze the loaded files to answer your question...\n');
    
    // Simple AI-like response based on file content
    const response = this.generateResponse(question, recentFiles);
    console.log(`💬 ${response}`);
    
    // Add to conversation history
    this.conversationHistory.push({
      type: 'question',
      question: question,
      answer: response,
      timestamp: new Date()
    });
  }

  generateResponse(question, files) {
    const questionLower = question.toLowerCase();
    
    // Simple keyword-based responses
    if (questionLower.includes('what') || questionLower.includes('describe')) {
      const latestFile = files[files.length - 1];
      const fileName = path.basename(latestFile.file);
      const lineCount = latestFile.content.split('\n').length;
      const size = latestFile.content.length;
      
      return `The file "${fileName}" contains ${lineCount} lines and ${size} characters. It appears to be a ${this.detectFileType(fileName, latestFile.content)} file.`;
    }
    
    if (questionLower.includes('size') || questionLower.includes('length')) {
      const latestFile = files[files.length - 1];
      const lineCount = latestFile.content.split('\n').length;
      const size = latestFile.content.length;
      
      return `The file has ${lineCount} lines and ${size} characters.`;
    }
    
    if (questionLower.includes('type') || questionLower.includes('format')) {
      const latestFile = files[files.length - 1];
      const fileName = latestFile.file;
      
      return `This appears to be a ${this.detectFileType(fileName, latestFile.content)} file.`;
    }
    
    if (questionLower.includes('content') || questionLower.includes('contains')) {
      const latestFile = files[files.length - 1];
      const preview = latestFile.content.substring(0, 200);
      
      return `The file contains: "${preview}..."`;
    }
    
    // Default response
    return `I can see you have ${files.length} file(s) loaded. Ask me specific questions about their content, size, type, or use commands like "read <file>" to load more files.`;
  }

  detectFileType(fileName, content) {
    const ext = path.extname(fileName).toLowerCase();
    const firstLine = content.split('\n')[0];
    
    if (ext === '.js' || ext === '.ts' || firstLine.includes('#!/usr/bin/env node')) {
      return 'JavaScript/TypeScript';
    } else if (ext === '.py' || firstLine.includes('#!/usr/bin/env python')) {
      return 'Python';
    } else if (ext === '.json') {
      return 'JSON';
    } else if (ext === '.md') {
      return 'Markdown';
    } else if (ext === '.txt') {
      return 'text';
    } else if (ext === '.html' || ext === '.htm') {
      return 'HTML';
    } else if (ext === '.css') {
      return 'CSS';
    } else {
      return 'unknown';
    }
  }

  showHelp() {
    console.log('\n📚 Available commands:');
    console.log('  help                    - Show this help message');
    console.log('  read <file_path>        - Read a file and chat about it');
    console.log('  list <directory>        - List directory contents');
    console.log('  info <file_path>        - Get file information');
    console.log('  history                 - Show conversation history');
    console.log('  clear                   - Clear conversation history');
    console.log('  quit                    - Exit the client\n');
  }

  showHistory() {
    if (this.conversationHistory.length === 0) {
      console.log('📝 No conversation history yet.');
      return;
    }
    
    console.log('\n📝 Conversation History:');
    console.log('─'.repeat(50));
    
    this.conversationHistory.forEach((entry, index) => {
      const time = entry.timestamp.toLocaleTimeString();
      
      if (entry.type === 'file_read') {
        console.log(`${index + 1}. [${time}] Read file: ${entry.file}`);
      } else if (entry.type === 'question') {
        console.log(`${index + 1}. [${time}] Q: ${entry.question}`);
        console.log(`   A: ${entry.answer}`);
      }
    });
    
    console.log('─'.repeat(50));
  }

  clearHistory() {
    this.conversationHistory = [];
    console.log('🧹 Conversation history cleared.');
  }

  async cleanup() {
    console.log('\n🔄 Cleaning up...');
    
    if (this.rl) {
      this.rl.close();
    }
    
    console.log('👋 Goodbye!');
  }
}

// Start the client
const client = new FileChatClient();
client.start().catch(console.error);

// Handle graceful shutdown
process.on('SIGINT', async () => {
  await client.cleanup();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await client.cleanup();
  process.exit(0);
});
