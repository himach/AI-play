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
    console.log('  show <section>          - Show a section (e.g., education, summary, skills)');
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
      } else if (trimmedInput.toLowerCase().startsWith('show ')) {
        const section = trimmedInput.substring(5).trim();
        this.showSection(section);
      } else if (trimmedInput) {
        // Treat as a general question
        await this.handleGeneralQuestion(trimmedInput);
      }
      
      this.rl.prompt();
    });
  }

  extractBodyFromToolText(text) {
    if (!text) return { meta: '', body: '' };
    const marker = '\n\nContent:\n';
    const idx = text.indexOf(marker);
    if (idx === -1) {
      const altMarker = 'Content:\n';
      const altIdx = text.indexOf(altMarker);
      if (altIdx === -1) return { meta: '', body: text };
      return { meta: text.slice(0, altIdx), body: text.slice(altIdx + altMarker.length) };
    }
    return { meta: text.slice(0, idx), body: text.slice(idx + marker.length) };
  }

  buildSectionsFromContent(body) {
    const lines = body.split(/\r?\n/);
    const sections = {};
    let current = 'BODY';
    sections[current] = [];

    const isHeading = (line) => {
      const trimmed = line.trim();
      if (trimmed.length === 0) return false;
      if (trimmed.length > 80) return false;
      const alpha = trimmed.replace(/[^A-Za-z ]/g, '');
      if (alpha.length === 0) return false;
      return trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed);
    };

    for (const line of lines) {
      if (isHeading(line)) {
        current = line.trim();
        if (!sections[current]) sections[current] = [];
        continue;
      }
      sections[current].push(line);
    }

    return sections;
  }

  async readFileAndChat(filePath) {
    try {
      console.log(`📖 Reading file: ${filePath}`);
      
      const result = await this.client.callTool({
        name: 'read_file',
        arguments: { file_path: filePath }
      });

      if (result.content && result.content[0]) {
        const fullText = result.content[0].text || '';
        const { meta, body } = this.extractBodyFromToolText(fullText);
        const sections = this.buildSectionsFromContent(body);

        console.log('\n📄 File content:');
        console.log('─'.repeat(50));
        const preview = body.length > 1000 ? body.slice(0, 1000) + '\n... (truncated)' : body;
        console.log(preview);
        console.log('─'.repeat(50));
        
        this.conversationHistory.push({
          type: 'file_read',
          file: filePath,
          content: body,
          meta,
          sections,
          timestamp: new Date()
        });
        
        console.log('\n💭 What would you like to know about this file? Try commands like:');
        console.log('   show education    | show summary    | show skills');
        console.log('   how many words    | how many letters | how many characters | how many lines');
        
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

  showSection(sectionName) {
    const latestFile = this.conversationHistory.filter(e => e.type === 'file_read').slice(-1)[0];
    if (!latestFile) {
      console.log('💡 Load a file first with "read <file_path>".');
      return;
    }
    if (!sectionName) {
      console.log('Usage: show <section>. Examples: education, summary, skills, certifications.');
      return;
    }
    const key = sectionName.trim().toUpperCase();
    const mapping = {
      'EDUCATION': 'EDUCATION',
      'SUMMARY': 'SUMMARY',
      'KEY SKILLS': 'KEY SKILLS',
      'SKILLS': 'KEY SKILLS',
      'CERTIFICATIONS': 'CERTIFICATIONS',
      'PROFESSIONAL EXPERIENCE': 'PROFESSIONAL EXPERIENCE',
      'EXPERIENCE': 'PROFESSIONAL EXPERIENCE',
    };
    const sectionKey = mapping[key] || key;
    const sec = latestFile.sections[sectionKey];
    if (!sec || sec.length === 0) {
      console.log(`❌ Could not find section "${sectionName}".`);
      return;
    }
    const text = sec.join('\n').trim();
    console.log(`\n📚 ${sectionKey}:`);
    console.log('─'.repeat(50));
    console.log(text);
    console.log('─'.repeat(50));
  }

  async handleGeneralQuestion(question) {
    const recentFiles = this.conversationHistory
      .filter(entry => entry.type === 'file_read')
      .slice(-3);

    if (recentFiles.length === 0) {
      console.log('💡 I don\'t have any files loaded yet. Use "read <file_path>" to load a file first, then ask me questions about it!');
      return;
    }

    const latestFile = recentFiles[recentFiles.length - 1];
    const body = latestFile.content || '';
    const sections = latestFile.sections || {};

    const q = question.toLowerCase();

    // Counts: words, letters, characters, lines
    if (q.includes('word count') || q.includes('how many words') || q.includes('number of words') || q.includes('words')) {
      const words = (body.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || []).length;
      console.log(`\n🧮 Word count: ${words}`);
      return;
    }

    if (q.includes('alphabet') || q.includes('alphabets') || q.includes('letters')) {
      const letters = (body.match(/[A-Za-z]/g) || []).length;
      console.log(`\n🔤 Letter count (A-Z, a-z): ${letters}`);
      return;
    }

    if (q.includes('character') || q.includes('characters') || q.includes('chars')) {
      const charsAll = body.length;
      const charsNoSpaces = body.replace(/\s/g, '').length;
      console.log(`\n🔣 Characters: ${charsAll} (including whitespace), ${charsNoSpaces} (excluding whitespace)`);
      return;
    }

    if (q.includes('line') || q.includes('lines')) {
      const lineCount = body.split(/\r?\n/).length;
      console.log(`\n📏 Line count: ${lineCount}`);
      return;
    }

    // Education
    if (q.includes('education')) {
      const sec = sections['EDUCATION'];
      if (sec && sec.length) {
        console.log('\n🎓 Education:');
        console.log('─'.repeat(50));
        console.log(sec.join('\n').trim());
        console.log('─'.repeat(50));
        return;
      }
    }

    // Summary / about
    if (q.includes('summary') || q.includes('about this file') || q.includes('what is this file') || q.includes('what is the file about') || q.includes('file about')) {
      const sec = sections['SUMMARY'];
      if (sec && sec.length) {
        console.log('\n📝 Summary:');
        console.log('─'.repeat(50));
        console.log(sec.join('\n').trim());
        console.log('─'.repeat(50));
        return;
      }
      const first = body.split(/\r?\n/).slice(0, 8).join('\n');
      console.log('\n📝 Overview:');
      console.log('─'.repeat(50));
      console.log(first);
      console.log('─'.repeat(50));
      return;
    }

    // Years of experience
    if (q.includes('years of experience') || (q.includes('experience') && q.includes('years'))) {
      const match = body.match(/(\d+)\s*\+?\s*years/i);
      if (match) {
        console.log(`\n⏳ Years of experience mentioned: ${match[1]}+ years`);
        return;
      }
    }

    // Generic: show best-matching lines
    const snippet = this.findBestMatchingLines(body, q, 8);
    if (snippet) {
      console.log('\n🔎 Relevant content:');
      console.log('─'.repeat(50));
      console.log(snippet);
      console.log('─'.repeat(50));
      return;
    }

    console.log(`I can see you have ${recentFiles.length} file(s) loaded. Ask about sections (e.g., "show education"), counts (words, letters, characters, lines), years of experience, or ask for relevant content.`);
  }

  findBestMatchingLines(body, questionLower, maxLines) {
    const lines = body.split(/\r?\n/);
    const terms = questionLower
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .filter(t => t.length > 2);
    if (terms.length === 0) return '';

    const scores = lines.map((line, idx) => {
      const lower = line.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (lower.includes(t)) score += 1;
      }
      return { idx, score };
    });

    const top = scores
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxLines)
      .map(s => lines[s.idx]);

    return top.join('\n');
  }

  generateResponse(question, files) {
    const questionLower = question.toLowerCase();
    const latestFile = files[files.length - 1];
    const fileName = path.basename(latestFile.file || 'file');
    const content = latestFile.content || '';
    const lineCount = content.split('\n').length;
    const size = content.length;

    if (questionLower.includes('what') || questionLower.includes('describe')) {
      return `The file "${fileName}" contains ${lineCount} lines and ${size} characters.`;
    }
    if (questionLower.includes('size') || questionLower.includes('length')) {
      return `The file has ${lineCount} lines and ${size} characters.`;
    }
    if (questionLower.includes('type') || questionLower.includes('format')) {
      return `This appears to be a ${this.detectFileType(fileName, content)} file.`;
    }
    if (questionLower.includes('content') || questionLower.includes('contains')) {
      const preview = content.substring(0, 200);
      return `The file contains: "${preview}..."`;
    }
    return `I can see you have ${files.length} file(s) loaded.`;
  }

  detectFileType(fileName, content) {
    const ext = path.extname(fileName).toLowerCase();
    const firstLine = (content.split('\n')[0] || '');
    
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
    console.log('  show <section>          - Show a section (e.g., education, summary, skills)');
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
