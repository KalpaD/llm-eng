#!/usr/bin/env node
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { Product, Category } from "./types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

try {
  // Load enhanced product data
  console.log("Loading enhanced product data...");
  const products: Product[] = JSON.parse(
    readFileSync(join(__dirname, "data", "enhanced-products.json"), "utf-8")
  );
  console.log(`Successfully loaded ${products.length} products.`);
  console.log(`First product: ${products[0].name}`);

  // Load categories
  console.log("\nLoading categories data...");
  const categories: Category[] = JSON.parse(
    readFileSync(join(__dirname, "data", "categories.json"), "utf-8")
  );
  console.log(`Successfully loaded ${categories.length} categories.`);
  console.log(`First category: ${categories[0].name}`);

  // Display some sample data
  console.log("\nSample Product Data:");
  console.log(JSON.stringify(products[0], null, 2));

  console.log("\nSample Category Data:");
  console.log(JSON.stringify(categories[0], null, 2));

  console.log("\nData loading test completed successfully!");
} catch (error) {
  console.error("Error loading data:", error);
}