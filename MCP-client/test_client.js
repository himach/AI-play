#!/usr/bin/env node
/**
 * Test script for the MCP File Chat Client
 */

import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testClient() {
  console.log('🧪 Testing MCP File Chat Client...\n');
  
  try {
    // Start the client
    const clientProcess = spawn('node', ['client.js'], {
      cwd: __dirname,
      stdio: ['pipe', 'pipe', 'pipe']
    });

    // Wait for client to start
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Test basic commands
    const testCommands = [
      'help',
      'list .',
      'read ../server.js',
      'what is this file?',
      'info ../server.js',
      'history',
      'quit'
    ];

    for (const command of testCommands) {
      console.log(`\n📝 Testing command: ${command}`);
      
      if (command === 'quit') {
        clientProcess.stdin.write(command + '\n');
        break;
      }
      
      clientProcess.stdin.write(command + '\n');
      
      // Wait between commands
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Wait for process to finish
    await new Promise((resolve) => {
      clientProcess.on('close', resolve);
    });

    console.log('\n✅ Client test completed successfully!');
    
  } catch (error) {
    console.error(`❌ Error testing client: ${error}`);
  }
}

testClient().catch((error) => {
  console.error('Test failed:', error);
  process.exit(1);
});
