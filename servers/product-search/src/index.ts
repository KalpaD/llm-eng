#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { Product, Category } from "./types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load mock data
const products: Product[] = JSON.parse(
  readFileSync(join(__dirname, "data", "products.json"), "utf-8")
);

const categories: Category[] = JSON.parse(
  readFileSync(join(__dirname, "data", "categories.json"), "utf-8")
);

// Create MCP server
const server = new McpServer({
  name: "product-search-server",
  version: "1.0.0"
});

// Search products tool
server.tool(
  "search_products",
  {
    query: z.string().describe("Search query for products"),
    category: z.string().optional().describe("Filter by category"),
    minPrice: z.number().optional().describe("Minimum price filter"),
    maxPrice: z.number().optional().describe("Maximum price filter"),
    limit: z.number().min(1).max(50).optional().default(10).describe("Maximum number of results")
  },
  async ({ query, category, minPrice, maxPrice, limit = 10 }) => {
    try {
      let filteredProducts = products;

      // Apply search query
      if (query) {
        const searchTerm = query.toLowerCase();
        filteredProducts = filteredProducts.filter(product =>
          product.name.toLowerCase().includes(searchTerm) ||
          product.description.toLowerCase().includes(searchTerm) ||
          product.tags.some(tag => tag.toLowerCase().includes(searchTerm)) ||
          product.brand.toLowerCase().includes(searchTerm)
        );
      }

      // Apply category filter
      if (category) {
        filteredProducts = filteredProducts.filter(product =>
          product.category.toLowerCase() === category.toLowerCase()
        );
      }

      // Apply price filters
      if (minPrice !== undefined) {
        filteredProducts = filteredProducts.filter(product => product.price >= minPrice);
      }
      if (maxPrice !== undefined) {
        filteredProducts = filteredProducts.filter(product => product.price <= maxPrice);
      }

      // Limit results
      const results = filteredProducts.slice(0, limit);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              query,
              filters: { category, minPrice, maxPrice },
              resultCount: results.length,
              totalAvailable: filteredProducts.length,
              products: results.map(p => ({
                id: p.id,
                name: p.name,
                description: p.description,
                price: p.price,
                category: p.category,
                brand: p.brand,
                rating: p.rating,
                inStock: p.inStock
              }))
            }, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error searching products: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// Get product details tool
server.tool(
  "get_product_details",
  {
    productId: z.string().describe("Product ID to get details for")
  },
  async ({ productId }) => {
    try {
      const product = products.find(p => p.id === productId);
      
      if (!product) {
        return {
          content: [
            {
              type: "text",
              text: `Product with ID "${productId}" not found`
            }
          ],
          isError: true
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(product, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error getting product details: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// List categories tool
server.tool(
  "list_categories",
  {},
  async () => {
    try {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              categories: categories.map(c => ({
                id: c.id,
                name: c.name,
                description: c.description,
                subcategories: c.subcategories
              }))
            }, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error listing categories: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// Simple hello tool to test the server works
server.tool(
  "hello",
  {
    name: z.string().optional().describe("Name to greet")
  },
  async ({ name = "World" }) => {
    return {
      content: [
        {
          type: "text",
          text: `Hello, ${name}! The Product Search MCP Server is running.`
        }
      ]
    };
  }
);

// Start the server
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('Product Search MCP Server running on stdio');