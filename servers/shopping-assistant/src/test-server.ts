#!/usr/bin/env node
import { spawn } from 'child_process';
import { join } from 'path';

// Test cases for the MCP server
const testCases = [
  {
    name: 'Hello',
    method: 'tools/call',
    params: {
      name: 'hello',
      arguments: { name: 'Test User' }
    }
  },
  {
    name: 'Recommend Products',
    method: 'tools/call',
    params: {
      name: 'recommend_products',
      arguments: {
        preferences: {
          budget: { max: 200 },
          features: ['bluetooth', 'wireless'],
          priorities: ['price', 'quality']
        },
        limit: 3
      }
    }
  },
  {
    name: 'Compare Products',
    method: 'tools/call',
    params: {
      name: 'compare_products',
      arguments: {
        productIds: ['p001', 'p005']
      }
    }
  },
  {
    name: 'Find Alternatives',
    method: 'tools/call',
    params: {
      name: 'find_alternatives',
      arguments: {
        productId: 'p001',
        criteria: ['bluetooth', 'wireless']
      }
    }
  },
  {
    name: 'Smart Search',
    method: 'tools/call',
    params: {
      name: 'smart_search',
      arguments: {
        filters: {
          category: 'Electronics',
          minRating: 4.0
        },
        usePreferences: true,
        limit: 3
      }
    }
  },
  {
    name: 'Context-Aware Suggestions',
    method: 'tools/call',
    params: {
      name: 'get_context_aware_suggestions',
      arguments: {
        currentProductId: 'p001'
      }
    }
  },
  {
    name: 'Learned Preferences',
    method: 'tools/call',
    params: {
      name: 'get_learned_preferences',
      arguments: {}
    }
  },
  {
    name: 'Shopping Advice - Budget',
    method: 'tools/call',
    params: {
      name: 'get_shopping_advice',
      arguments: {
        query: 'What are some good budget headphones?',
        context: {
          budget: 100,
          category: 'Electronics'
        }
      }
    }
  },
  {
    name: 'Shopping Advice - Quality',
    method: 'tools/call',
    params: {
      name: 'get_shopping_advice',
      arguments: {
        query: 'What is the best bluetooth speaker?',
        context: {
          category: 'Audio'
        }
      }
    }
  },
  {
    name: 'Shopping Advice - Use Case',
    method: 'tools/call',
    params: {
      name: 'get_shopping_advice',
      arguments: {
        query: 'I need a good speaker for outdoor parties',
        context: {
          useCase: 'outdoor parties',
          preferences: ['waterproof', 'portable', 'loud']
        }
      }
    }
  },
  {
    name: 'List Tools',
    method: 'tools/list',
    params: {}
  }
];

// Run the tests
async function runTests() {
  console.log('Starting Shopping Assistant MCP Server tests...\n');

  // Start the server process
  const serverProcess = spawn('node', [join(process.cwd(), 'build', 'index.js')], {
    stdio: ['pipe', 'pipe', process.stderr]
  });

  // Wait for server to start
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Run each test case
  for (const [index, testCase] of testCases.entries()) {
    console.log(`\n[${index + 1}/${testCases.length}] Testing: ${testCase.name}`);
    
    // Create the JSON-RPC request
    const request = {
      jsonrpc: '2.0',
      id: index + 1,
      method: testCase.method,
      params: testCase.params
    };
    
    // Send the request to the server
    serverProcess.stdin.write(JSON.stringify(request) + '\n');
    
    // Wait for response (in a real implementation, we would parse the response)
    await new Promise(resolve => setTimeout(resolve, 500));
    
    console.log(`Completed: ${testCase.name}`);
  }

  // Close the server
  console.log('\nTests completed. Closing server...');
  serverProcess.kill();
}

// Run the tests and handle errors
runTests().catch(error => {
  console.error('Error running tests:', error);
  process.exit(1);
});