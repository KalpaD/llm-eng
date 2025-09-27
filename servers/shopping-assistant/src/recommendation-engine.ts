import { Product, UserPreferences, RecommendationScore, ProductComparison, ProductSummary, SpecificationComparison } from './types.js';

export class RecommendationEngine {
  private products: Product[];

  constructor(products: Product[]) {
    this.products = products;
  }

  /**
   * Recommend products based on user preferences
   * @param preferences User preferences for product recommendations
   * @param limit Maximum number of recommendations to return
   * @returns Array of recommendation scores with product IDs and reasons
   */
  recommendProducts(preferences: UserPreferences, limit: number = 5): RecommendationScore[] {
    const scores = this.products.map(product => this.scoreProduct(product, preferences));
    
    return scores
      .filter(score => score.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  /**
   * Score a product based on user preferences
   * @param product Product to score
   * @param preferences User preferences
   * @returns Recommendation score with reasons
   */
  private scoreProduct(product: Product, preferences: UserPreferences): RecommendationScore {
    let score = 0;
    const reasons: string[] = [];

    // Budget scoring
    if (preferences.budget) {
      if (preferences.budget.max && product.price > preferences.budget.max) {
        return { productId: product.id, score: 0, reasons: ['Over budget'] };
      }
      if (preferences.budget.min && product.price >= preferences.budget.min) {
        score += 5;
        reasons.push('Within budget range');
      }
      if (preferences.budget.max) {
        const budgetUtilization = product.price / preferences.budget.max;
        if (budgetUtilization < 0.8) {
          score += 10;
          reasons.push('Good value within budget');
        }
      }
    }

    // Category preference
    if (preferences.categories?.some(cat => 
      product.category.toLowerCase() === cat.toLowerCase() || 
      (product.subcategory && product.subcategory.toLowerCase() === cat.toLowerCase())
    )) {
      score += 20;
      reasons.push('Matches preferred category');
    }

    // Brand preference
    if (preferences.brands?.some(brand => 
      product.brand.toLowerCase() === brand.toLowerCase()
    )) {
      score += 15;
      reasons.push('Preferred brand');
    }

    // Feature matching
    if (preferences.features) {
      const matchingFeatures = preferences.features.filter(feature =>
        product.tags.some(tag => tag.toLowerCase().includes(feature.toLowerCase())) ||
        Object.keys(product.specifications).some(spec => 
          spec.toLowerCase().includes(feature.toLowerCase()) ||
          String(product.specifications[spec]).toLowerCase().includes(feature.toLowerCase())
        )
      );
      
      score += matchingFeatures.length * 8;
      if (matchingFeatures.length > 0) {
        reasons.push(`Has desired features: ${matchingFeatures.join(', ')}`);
      }
    }

    // Rating bonus
    score += product.rating * 5;
    if (product.rating >= 4.5) {
      reasons.push('Highly rated product');
    }

    // Stock availability
    if (product.inStock) {
      score += 5;
    } else {
      score -= 10;
      reasons.push('Currently out of stock');
    }

    // Priority-based scoring
    if (preferences.priorities) {
      preferences.priorities.forEach((priority, index) => {
        const priorityWeight = (preferences.priorities!.length - index) * 3;
        
        switch (priority) {
          case 'price':
            // Lower price gets higher score
            score += (1000 - product.price) / 100 * priorityWeight;
            break;
          case 'quality':
            score += product.rating * priorityWeight;
            break;
          case 'brand':
            // This would need brand reputation scoring
            if (preferences.brands?.includes(product.brand.toLowerCase())) {
              score += priorityWeight * 2;
            }
            break;
          case 'features':
            score += Object.keys(product.specifications).length * priorityWeight;
            break;
        }
      });
    }

    return {
      productId: product.id,
      score: Math.round(score),
      reasons
    };
  }

  /**
   * Find alternative products similar to the specified product
   * @param productId ID of the product to find alternatives for
   * @param criteria Optional criteria to consider when finding alternatives
   * @returns Array of alternative products
   */
  findAlternatives(productId: string, criteria: string[] = []): Product[] {
    const targetProduct = this.products.find(p => p.id === productId);
    if (!targetProduct) return [];

    return this.products
      .filter(p => p.id !== productId)
      .filter(p => p.category === targetProduct.category)
      .filter(p => {
        // Similar price range (±30%)
        const priceDiff = Math.abs(p.price - targetProduct.price) / targetProduct.price;
        return priceDiff <= 0.3;
      })
      .filter(p => {
        // If criteria are specified, ensure the product matches at least one
        if (criteria.length === 0) return true;
        
        return criteria.some(criterion => 
          p.tags.some(tag => tag.toLowerCase().includes(criterion.toLowerCase())) ||
          Object.keys(p.specifications).some(spec => 
            spec.toLowerCase().includes(criterion.toLowerCase()) ||
            String(p.specifications[spec]).toLowerCase().includes(criterion.toLowerCase())
          )
        );
      })
      .sort((a, b) => {
        // Sort by rating and review count
        const scoreA = a.rating * Math.log(a.reviewCount + 1);
        const scoreB = b.rating * Math.log(b.reviewCount + 1);
        return scoreB - scoreA;
      })
      .slice(0, 5);
  }

  /**
   * Compare multiple products side by side
   * @param productIds Array of product IDs to compare
   * @returns Detailed product comparison
   */
  compareProducts(productIds: string[]): ProductComparison {
    const productsToCompare = productIds
      .map(id => this.products.find(p => p.id === id))
      .filter((p): p is Product => p !== undefined);

    if (productsToCompare.length < 2) {
      throw new Error('Need at least 2 products to compare');
    }

    // Extract all unique specifications
    const allSpecs = new Set<string>();
    productsToCompare.forEach(product => {
      Object.keys(product.specifications).forEach(spec => allSpecs.add(spec));
    });

    // Create product summaries
    const productSummaries: ProductSummary[] = productsToCompare.map(p => ({
      id: p.id,
      name: p.name,
      price: p.price,
      rating: p.rating,
      brand: p.brand
    }));

    // Create specification comparisons
    const specComparisons: SpecificationComparison[] = Array.from(allSpecs).map(spec => ({
      name: spec,
      values: productsToCompare.map(p => p.specifications[spec] || 'N/A')
    }));

    // Find the best products in different categories
    const cheapest = productsToCompare.reduce((min, p) => 
      p.price < min.price ? p : min, productsToCompare[0]);
    
    const mostExpensive = productsToCompare.reduce((max, p) => 
      p.price > max.price ? p : max, productsToCompare[0]);
    
    const highestRated = productsToCompare.reduce((max, p) => 
      p.rating > max.rating ? p : max, productsToCompare[0]);
    
    const mostReviewed = productsToCompare.reduce((max, p) => 
      p.reviewCount > max.reviewCount ? p : max, productsToCompare[0]);

    // Generate pros and cons for each product
    const prosAndCons = productsToCompare.map(p => {
      const pros = p.pros || [];
      const cons = p.cons || [];
      
      // Add auto-generated pros and cons based on comparison
      if (p.id === cheapest.id) pros.push('Lowest price among compared products');
      if (p.id === highestRated.id) pros.push('Highest rated among compared products');
      if (p.id === mostReviewed.id) pros.push('Most reviewed among compared products');
      if (p.price === mostExpensive.price && p.rating < highestRated.rating) {
        cons.push('Higher price but not the highest rated');
      }
      
      return { id: p.id, pros, cons };
    });

    return {
      products: productSummaries,
      specifications: specComparisons,
      summary: {
        cheapest,
        mostExpensive,
        highestRated,
        mostReviewed
      },
      prosAndCons
    };
  }
}