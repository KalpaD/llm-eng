#!/usr/bin/env node
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { Product, UserPreferences } from "./types.js";
import { RecommendationEngine } from "./recommendation-engine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

try {
  // Load enhanced product data
  console.log("Loading product data...");
  const products: Product[] = JSON.parse(
    readFileSync(join(__dirname, "data", "enhanced-products.json"), "utf-8")
  );
  console.log(`Successfully loaded ${products.length} products.`);

  // Create recommendation engine
  console.log("\nInitializing recommendation engine...");
  const recommendationEngine = new RecommendationEngine(products);
  console.log("Recommendation engine initialized.");

  // Test case 1: Budget-focused preferences
  console.log("\n--- Test Case 1: Budget-focused preferences ---");
  const budgetPreferences: UserPreferences = {
    budget: { max: 150 },
    priorities: ['price', 'quality']
  };
  
  console.log("Preferences:", JSON.stringify(budgetPreferences, null, 2));
  const budgetRecommendations = recommendationEngine.recommendProducts(budgetPreferences, 3);
  console.log("Recommendations:", JSON.stringify(budgetRecommendations, null, 2));
  
  // Display product details for recommendations
  console.log("\nRecommended Products:");
  budgetRecommendations.forEach(rec => {
    const product = products.find(p => p.id === rec.productId);
    console.log(`- ${product?.name} ($${product?.price}) - Score: ${rec.score}`);
    console.log(`  Reasons: ${rec.reasons.join(', ')}`);
  });

  // Test case 2: Feature-focused preferences
  console.log("\n--- Test Case 2: Feature-focused preferences ---");
  const featurePreferences: UserPreferences = {
    features: ['bluetooth', 'wireless', 'waterproof'],
    priorities: ['features', 'quality']
  };
  
  console.log("Preferences:", JSON.stringify(featurePreferences, null, 2));
  const featureRecommendations = recommendationEngine.recommendProducts(featurePreferences, 3);
  console.log("Recommendations:", JSON.stringify(featureRecommendations, null, 2));
  
  // Display product details for recommendations
  console.log("\nRecommended Products:");
  featureRecommendations.forEach(rec => {
    const product = products.find(p => p.id === rec.productId);
    console.log(`- ${product?.name} ($${product?.price}) - Score: ${rec.score}`);
    console.log(`  Reasons: ${rec.reasons.join(', ')}`);
  });

  // Test case 3: Category and brand preferences
  console.log("\n--- Test Case 3: Category and brand preferences ---");
  const categoryBrandPreferences: UserPreferences = {
    categories: ['electronics'],
    brands: ['techsound', 'soundwave'],
    priorities: ['brand', 'quality']
  };
  
  console.log("Preferences:", JSON.stringify(categoryBrandPreferences, null, 2));
  const categoryBrandRecommendations = recommendationEngine.recommendProducts(categoryBrandPreferences, 3);
  console.log("Recommendations:", JSON.stringify(categoryBrandRecommendations, null, 2));
  
  // Display product details for recommendations
  console.log("\nRecommended Products:");
  categoryBrandRecommendations.forEach(rec => {
    const product = products.find(p => p.id === rec.productId);
    console.log(`- ${product?.name} ($${product?.price}) - Score: ${rec.score}`);
    console.log(`  Reasons: ${rec.reasons.join(', ')}`);
  });

  console.log("\nRecommendation engine test completed successfully!");
} catch (error) {
  console.error("Error testing recommendation engine:", error);
}