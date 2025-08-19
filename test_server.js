#!/usr/bin/env node
/**
 * Test script for the MCP File Reader Server
 */

import { spawn } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testServer() {
  // Create a test file
  const testFile = path.join(__dirname, 'test_file.txt');
  const testContent = 'Hello, this is a test file!\nLine 2\nLine 3';
  await fs.writeFile(testFile, testContent);

  try {
    // Start the server
    const process = spawn('node', ['server.js'], {
      cwd: __dirname,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    // Test initialization
    const initRequest = {
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: {
          name: 'test-client',
          version: '1.0.0',
        },
      },
    };

    // Send initialization
    process.stdin.write(JSON.stringify(initRequest) + '\n');
    process.stdin.flush();

    // Read response
    const initResponse = await readLine(process.stdout);
    console.log(`Init response: ${initResponse}`);

    // Test list tools
    const listToolsRequest = {
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
    };

    process.stdin.write(JSON.stringify(listToolsRequest) + '\n');
    process.stdin.flush();

    const listToolsResponse = await readLine(process.stdout);
    console.log(`List tools response: ${listToolsResponse}`);

    // Test read file
    const readFileRequest = {
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'read_file',
        arguments: {
          file_path: 'test_file.txt',
        },
      },
    };

    process.stdin.write(JSON.stringify(readFileRequest) + '\n');
    process.stdin.flush();

    const readFileResponse = await readLine(process.stdout);
    console.log(`Read file response: ${readFileResponse}`);

    // Test list directory
    const listDirRequest = {
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: {
        name: 'list_directory',
        arguments: {
          directory_path: '.',
        },
      },
    };

    process.stdin.write(JSON.stringify(listDirRequest) + '\n');
    process.stdin.flush();

    const listDirResponse = await readLine(process.stdout);
    console.log(`List directory response: ${listDirResponse}`);

    // Test file info
    const fileInfoRequest = {
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: {
        name: 'file_info',
        arguments: {
          file_path: 'test_file.txt',
        },
      },
    };

    process.stdin.write(JSON.stringify(fileInfoRequest) + '\n');
    process.stdin.flush();

    const fileInfoResponse = await readLine(process.stdout);
    console.log(`File info response: ${fileInfoResponse}`);

    // Shutdown
    const shutdownRequest = {
      jsonrpc: '2.0',
      id: 6,
      method: 'shutdown',
    };

    process.stdin.write(JSON.stringify(shutdownRequest) + '\n');
    process.stdin.flush();

    // Wait for process to finish
    await new Promise((resolve) => {
      process.on('close', resolve);
    });

    console.log('✅ Server test completed successfully!');
  } catch (error) {
    console.error(`❌ Error testing server: ${error}`);
  } finally {
    // Clean up test file
    try {
      await fs.unlink(testFile);
    } catch (error) {
      // File might already be deleted
    }
  }
}

function readLine(stream) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error('Timeout waiting for response'));
    }, 5000);

    stream.once('data', (data) => {
      clearTimeout(timeout);
      resolve(data.toString().trim());
    });

    stream.once('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
  });
}

testServer().catch((error) => {
  console.error('Test failed:', error);
  process.exit(1);
});
