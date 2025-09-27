#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { Product, UserPreferences, SearchFilters } from "./types.js";
import { RecommendationEngine } from "./recommendation-engine.js";
import { SmartFiltering } from "./smart-filtering.js";
import { ShoppingAdviceEngine, ShoppingAdviceContext } from "./shopping-advice.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load enhanced product data
const products: Product[] = JSON.parse(
  readFileSync(join(__dirname, "data", "enhanced-products.json"), "utf-8")
);

// Initialize recommendation engine and smart filtering
const recommendationEngine = new RecommendationEngine(products);
const smartFiltering = new SmartFiltering(products);
const shoppingAdviceEngine = new ShoppingAdviceEngine(products);

// Create MCP server
const server = new McpServer({
  name: "shopping-assistant-server",
  version: "1.0.0"
});

// Recommend products tool
server.tool(
  "recommend_products",
  {
    preferences: z.object({
      budget: z.object({
        min: z.number().optional(),
        max: z.number().optional()
      }).optional(),
      categories: z.array(z.string()).optional(),
      brands: z.array(z.string()).optional(),
      features: z.array(z.string()).optional(),
      priorities: z.array(z.enum(['price', 'quality', 'brand', 'features'])).optional()
    }).describe("User preferences for product recommendations"),
    limit: z.number().min(1).max(20).optional().default(5).describe("Number of recommendations")
  },
  async ({ preferences, limit = 5 }) => {
    try {
      // Store preferences for learning
      smartFiltering.addUserPreferences(preferences);
      
      const recommendations = recommendationEngine.recommendProducts(preferences, limit);
      
      const detailedRecommendations = recommendations.map(rec => {
        const product = products.find(p => p.id === rec.productId)!;
        return {
          score: rec.score,
          reasons: rec.reasons,
          product: {
            id: product.id,
            name: product.name,
            description: product.description,
            price: product.price,
            category: product.category,
            subcategory: product.subcategory,
            brand: product.brand,
            rating: product.rating,
            inStock: product.inStock,
            tags: product.tags,
            pros: product.pros || [],
            cons: product.cons || []
          }
        };
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              preferences,
              recommendationCount: detailedRecommendations.length,
              recommendations: detailedRecommendations
            }, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error getting recommendations: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// Compare products tool
server.tool(
  "compare_products",
  {
    productIds: z.array(z.string()).min(2).max(5).describe("Array of product IDs to compare")
  },
  async ({ productIds }) => {
    try {
      const comparison = recommendationEngine.compareProducts(productIds);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(comparison, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error comparing products: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// Find alternatives tool
server.tool(
  "find_alternatives",
  {
    productId: z.string().describe("Product ID to find alternatives for"),
    criteria: z.array(z.string()).optional().describe("Specific criteria for alternatives")
  },
  async ({ productId, criteria = [] }) => {
    try {
      const alternatives = recommendationEngine.findAlternatives(productId, criteria);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              originalProductId: productId,
              criteria,
              alternatives: alternatives.map(alt => ({
                id: alt.id,
                name: alt.name,
                price: alt.price,
                rating: alt.rating,
                brand: alt.brand,
                inStock: alt.inStock,
                tags: alt.tags,
                pros: alt.pros || [],
                cons: alt.cons || []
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
            text: `Error finding alternatives: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// Smart search tool
server.tool(
  "smart_search",
  {
    filters: z.object({
      category: z.string().optional().describe("Filter by category"),
      subcategory: z.string().optional().describe("Filter by subcategory"),
      minPrice: z.number().optional().describe("Minimum price filter"),
      maxPrice: z.number().optional().describe("Maximum price filter"),
      brand: z.string().optional().describe("Filter by brand"),
      inStock: z.boolean().optional().describe("Filter by stock availability"),
      minRating: z.number().optional().describe("Minimum rating filter"),
      features: z.array(z.string()).optional().describe("Filter by features")
    }).describe("Search filters"),
    usePreferences: z.boolean().optional().default(true).describe("Whether to use learned preferences"),
    limit: z.number().min(1).max(50).optional().default(10).describe("Maximum number of results")
  },
  async ({ filters, usePreferences = true, limit = 10 }) => {
    try {
      // Apply smart filtering if requested
      const effectiveFilters = usePreferences 
        ? smartFiltering.getSmartFilters(filters)
        : filters;
      
      // Filter products
      const filteredProducts = smartFiltering.filterProducts(effectiveFilters);
      
      // Limit results
      const results = filteredProducts.slice(0, limit);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              originalFilters: filters,
              effectiveFilters: usePreferences ? effectiveFilters : undefined,
              resultCount: results.length,
              totalAvailable: filteredProducts.length,
              products: results.map(p => ({
                id: p.id,
                name: p.name,
                description: p.description,
                price: p.price,
                category: p.category,
                subcategory: p.subcategory,
                brand: p.brand,
                rating: p.rating,
                inStock: p.inStock,
                tags: p.tags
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

// Get context-aware suggestions tool
server.tool(
  "get_context_aware_suggestions",
  {
    currentProductId: z.string().describe("ID of the product currently being viewed")
  },
  async ({ currentProductId }) => {
    try {
      const suggestions = smartFiltering.getContextAwareSuggestions(currentProductId);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              currentProductId,
              suggestions: suggestions.map(s => ({
                product: {
                  id: s.product.id,
                  name: s.product.name,
                  price: s.product.price,
                  category: s.product.category,
                  brand: s.product.brand,
                  rating: s.product.rating
                },
                reason: s.reason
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
            text: `Error getting suggestions: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// Get learned preferences tool
server.tool(
  "get_learned_preferences",
  {},
  async () => {
    try {
      const learnedPreferences = smartFiltering.getLearnedPreferences();
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(learnedPreferences, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error getting learned preferences: ${error instanceof Error ? error.message : 'Unknown error'}`
          }
        ],
        isError: true
      };
    }
  }
);

// Get shopping advice tool
server.tool(
  "get_shopping_advice",
  {
    query: z.string().describe("Shopping question or scenario"),
    context: z.object({
      budget: z.number().optional().describe("Budget constraint"),
      category: z.string().optional().describe("Product category"),
      useCase: z.string().optional().describe("Specific use case"),
      preferences: z.array(z.string()).optional().describe("Feature preferences")
    }).optional().describe("Additional context for the advice")
  },
  async ({ query, context }) => {
    try {
      const advice = shoppingAdviceEngine.generateAdvice(query, context);
      
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              query,
              context,
              advice
            }, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Error generating shopping advice: ${error instanceof Error ? error.message : 'Unknown error'}`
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
  async ({ name = "Shopper" }) => {
    return {
      content: [
        {
          type: "text",
          text: `Hello, ${name}! The Shopping Assistant MCP Server is running.`
        }
      ]
    };
  }
);

// Start the server
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('Shopping Assistant MCP Server running on stdio');