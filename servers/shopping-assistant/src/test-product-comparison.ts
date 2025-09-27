#!/usr/bin/env node
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { Product } from "./types.js";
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

  // Test product comparison
  console.log("\n--- Test Product Comparison ---");
  const productIdsToCompare = ["p001", "p005"]; // Headphones vs Speaker
  console.log(`Comparing products: ${productIdsToCompare.join(", ")}`);
  
  const comparison = recommendationEngine.compareProducts(productIdsToCompare);
  
  // Display comparison results
  console.log("\nProduct Comparison Results:");
  console.log("\nProducts:");
  comparison.products.forEach(p => {
    console.log(`- ${p.name} ($${p.price}) - Rating: ${p.rating}, Brand: ${p.brand}`);
  });
  
  console.log("\nSpecifications Comparison:");
  comparison.specifications.forEach(spec => {
    console.log(`${spec.name}:`);
    comparison.products.forEach((p, i) => {
      console.log(`  - ${p.name}: ${spec.values[i]}`);
    });
  });
  
  console.log("\nSummary:");
  console.log(`- Cheapest: ${comparison.summary.cheapest.name} ($${comparison.summary.cheapest.price})`);
  console.log(`- Most Expensive: ${comparison.summary.mostExpensive.name} ($${comparison.summary.mostExpensive.price})`);
  console.log(`- Highest Rated: ${comparison.summary.highestRated.name} (${comparison.summary.highestRated.rating})`);
  console.log(`- Most Reviewed: ${comparison.summary.mostReviewed.name} (${comparison.summary.mostReviewed.reviewCount} reviews)`);
  
  console.log("\nPros and Cons:");
  comparison.prosAndCons.forEach(item => {
    const product = products.find(p => p.id === item.id);
    console.log(`\n${product?.name}:`);
    console.log("Pros:");
    item.pros.forEach(pro => console.log(`  - ${pro}`));
    console.log("Cons:");
    item.cons.forEach(con => console.log(`  - ${con}`));
  });

  // Test finding alternatives
  console.log("\n--- Test Finding Alternatives ---");
  const productIdForAlternatives = "p001"; // Headphones
  const criteria = ["bluetooth", "noise"];
  
  console.log(`Finding alternatives for product ID: ${productIdForAlternatives}`);
  console.log(`Criteria: ${criteria.join(", ")}`);
  
  const alternatives = recommendationEngine.findAlternatives(productIdForAlternatives, criteria);
  
  console.log("\nAlternative Products:");
  alternatives.forEach(alt => {
    console.log(`- ${alt.name} ($${alt.price}) - Rating: ${alt.rating}, Brand: ${alt.brand}`);
    console.log(`  Tags: ${alt.tags.join(", ")}`);
    console.log(`  Specifications: ${Object.entries(alt.specifications)
      .map(([key, value]) => `${key}: ${value}`)
      .join(", ")}`);
  });

  console.log("\nProduct comparison test completed successfully!");
} catch (error) {
  console.error("Error testing product comparison:", error);
}