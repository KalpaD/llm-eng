#!/usr/bin/env node
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { Product, SearchFilters, UserPreferences } from "./types.js";
import { SmartFiltering } from "./smart-filtering.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

try {
  // Load enhanced product data
  console.log("Loading product data...");
  const products: Product[] = JSON.parse(
    readFileSync(join(__dirname, "data", "enhanced-products.json"), "utf-8")
  );
  console.log(`Successfully loaded ${products.length} products.`);

  // Create smart filtering instance
  console.log("\nInitializing smart filtering...");
  const smartFiltering = new SmartFiltering(products);
  console.log("Smart filtering initialized.");

  // Test preference learning
  console.log("\n--- Test Preference Learning ---");
  
  // Add some user preferences to history
  const preference1: UserPreferences = {
    budget: { min: 100, max: 300 },
    categories: ['electronics'],
    brands: ['techsound'],
    features: ['bluetooth', 'wireless'],
    priorities: ['quality', 'features']
  };
  
  const preference2: UserPreferences = {
    budget: { min: 50, max: 200 },
    categories: ['electronics', 'audio'],
    brands: ['soundwave'],
    features: ['bluetooth', 'waterproof'],
    priorities: ['price', 'quality']
  };
  
  const preference3: UserPreferences = {
    budget: { max: 150 },
    categories: ['audio'],
    features: ['bluetooth', 'portable'],
    priorities: ['price', 'features']
  };
  
  console.log("Adding user preferences to history:");
  console.log("Preference 1:", JSON.stringify(preference1, null, 2));
  console.log("Preference 2:", JSON.stringify(preference2, null, 2));
  console.log("Preference 3:", JSON.stringify(preference3, null, 2));
  
  smartFiltering.addUserPreferences(preference1);
  smartFiltering.addUserPreferences(preference2);
  smartFiltering.addUserPreferences(preference3);
  
  // Get learned preferences
  console.log("\nLearned Preferences:");
  const learnedPreferences = smartFiltering.getLearnedPreferences();
  console.log(JSON.stringify(learnedPreferences, null, 2));

  // Test smart filtering
  console.log("\n--- Test Smart Filtering ---");
  
  // Basic filters
  const baseFilters: SearchFilters = {
    minRating: 4.0
  };
  
  console.log("Base Filters:", JSON.stringify(baseFilters, null, 2));
  
  // Get smart filters
  const smartFilters = smartFiltering.getSmartFilters(baseFilters);
  console.log("Smart Filters:", JSON.stringify(smartFilters, null, 2));
  
  // Apply filters
  const filteredProducts = smartFiltering.filterProducts(smartFilters);
  console.log(`\nFiltered Products (${filteredProducts.length}):`);
  filteredProducts.forEach(product => {
    console.log(`- ${product.name} ($${product.price}) - Rating: ${product.rating}, Brand: ${product.brand}`);
    console.log(`  Category: ${product.category}, Tags: ${product.tags.join(', ')}`);
  });

  // Test context-aware suggestions
  console.log("\n--- Test Context-Aware Suggestions ---");
  
  const currentProductId = "p001"; // Headphones
  console.log(`Current Product: ${products.find(p => p.id === currentProductId)?.name}`);
  
  const suggestions = smartFiltering.getContextAwareSuggestions(currentProductId);
  console.log(`\nContext-Aware Suggestions (${suggestions.length}):`);
  suggestions.forEach(suggestion => {
    console.log(`- ${suggestion.product.name} ($${suggestion.product.price})`);
    console.log(`  Reason: ${suggestion.reason}`);
    console.log(`  Category: ${suggestion.product.category}, Brand: ${suggestion.product.brand}`);
  });

  console.log("\nSmart filtering test completed successfully!");
} catch (error) {
  console.error("Error testing smart filtering:", error);
}