import { Product } from './types.js';

export interface ShoppingAdviceContext {
  budget?: number;
  category?: string;
  useCase?: string;
  preferences?: string[];
}

export interface ShoppingAdvice {
  type: string;
  message: string;
  suggestions?: Array<{
    product?: string;
    price?: number;
    rating?: number;
    reason: string;
  }>;
  tips?: string[];
}

export class ShoppingAdviceEngine {
  private products: Product[];

  constructor(products: Product[]) {
    this.products = products;
  }

  /**
   * Generate shopping advice based on a query and context
   * @param query Shopping question or scenario
   * @param context Additional context for the advice
   * @returns Shopping advice
   */
  generateAdvice(query: string, context?: ShoppingAdviceContext): ShoppingAdvice {
    const lowercaseQuery = query.toLowerCase();
    
    // Budget advice
    if (lowercaseQuery.includes('budget') || lowercaseQuery.includes('cheap') || lowercaseQuery.includes('affordable')) {
      return this.generateBudgetAdvice(context);
    }
    
    // Quality advice
    if (lowercaseQuery.includes('best') || lowercaseQuery.includes('top') || lowercaseQuery.includes('quality')) {
      return this.generateQualityAdvice(context);
    }
    
    // Feature advice
    if (lowercaseQuery.includes('feature') || lowercaseQuery.includes('functionality')) {
      return this.generateFeatureAdvice(query, context);
    }
    
    // Comparison advice
    if (lowercaseQuery.includes('compare') || lowercaseQuery.includes('versus') || lowercaseQuery.includes('vs')) {
      return this.generateComparisonAdvice(query, context);
    }
    
    // Use case advice
    if (context?.useCase || lowercaseQuery.includes('for ')) {
      return this.generateUseCaseAdvice(query, context);
    }
    
    // General advice
    return this.generateGeneralAdvice();
  }

  /**
   * Generate budget-focused shopping advice
   * @param context Shopping advice context
   * @returns Budget shopping advice
   */
  private generateBudgetAdvice(context?: ShoppingAdviceContext): ShoppingAdvice {
    const maxBudget = context?.budget || 150;
    const category = context?.category;
    
    let filteredProducts = this.products.filter(p => p.price <= maxBudget);
    
    if (category) {
      filteredProducts = filteredProducts.filter(p => 
        p.category.toLowerCase() === category.toLowerCase() ||
        (p.subcategory && p.subcategory.toLowerCase() === category.toLowerCase())
      );
    }
    
    // Sort by best value (rating/price ratio)
    const bestValueProducts = [...filteredProducts]
      .sort((a, b) => (b.rating / b.price) - (a.rating / a.price))
      .slice(0, 3);
    
    return {
      type: 'budget_advice',
      message: `Here are some budget-friendly options${category ? ` in the ${category} category` : ''} under $${maxBudget}:`,
      suggestions: bestValueProducts.map(p => ({
        product: p.name,
        price: p.price,
        rating: p.rating,
        reason: `Great value with a ${p.rating}/5 rating at $${p.price}`
      })),
      tips: [
        'Look for seasonal sales and discounts',
        'Consider slightly older models which often have significant price drops',
        'Check for refurbished options with warranty',
        'Compare prices across different retailers'
      ]
    };
  }

  /**
   * Generate quality-focused shopping advice
   * @param context Shopping advice context
   * @returns Quality shopping advice
   */
  private generateQualityAdvice(context?: ShoppingAdviceContext): ShoppingAdvice {
    const category = context?.category;
    
    let filteredProducts = [...this.products];
    
    if (category) {
      filteredProducts = filteredProducts.filter(p => 
        p.category.toLowerCase() === category.toLowerCase() ||
        (p.subcategory && p.subcategory.toLowerCase() === category.toLowerCase())
      );
    }
    
    // Sort by weighted rating (rating * log of review count)
    const topRatedProducts = [...filteredProducts]
      .sort((a, b) => (b.rating * Math.log(b.reviewCount + 1)) - (a.rating * Math.log(a.reviewCount + 1)))
      .slice(0, 3);
    
    return {
      type: 'quality_advice',
      message: `Here are the highest quality options${category ? ` in the ${category} category` : ''}:`,
      suggestions: topRatedProducts.map(p => ({
        product: p.name,
        price: p.price,
        rating: p.rating,
        reason: `${p.rating}/5 stars from ${p.reviewCount} reviews`
      })),
      tips: [
        'Look for products with high ratings AND high review counts',
        'Check for extended warranty options for premium products',
        'Research the brand reputation for reliability',
        'Consider professional reviews in addition to user reviews'
      ]
    };
  }

  /**
   * Generate feature-focused shopping advice
   * @param query Shopping question
   * @param context Shopping advice context
   * @returns Feature shopping advice
   */
  private generateFeatureAdvice(query: string, context?: ShoppingAdviceContext): ShoppingAdvice {
    const lowercaseQuery = query.toLowerCase();
    const category = context?.category;
    
    // Extract potential features from the query
    const potentialFeatures = [
      'wireless', 'bluetooth', 'waterproof', 'noise-cancellation', 
      'battery', 'portable', 'durable', 'lightweight', 'compact',
      'programmable', 'smart', 'automatic', 'manual', 'remote'
    ];
    
    const requestedFeatures = potentialFeatures.filter(feature => 
      lowercaseQuery.includes(feature)
    );
    
    // Add any features from context
    if (context?.preferences) {
      requestedFeatures.push(...context.preferences);
    }
    
    // Unique features only
    const uniqueFeatures = [...new Set(requestedFeatures)];
    
    let filteredProducts = [...this.products];
    
    if (category) {
      filteredProducts = filteredProducts.filter(p => 
        p.category.toLowerCase() === category.toLowerCase() ||
        (p.subcategory && p.subcategory.toLowerCase() === category.toLowerCase())
      );
    }
    
    // Filter and score products by feature match
    const scoredProducts = filteredProducts.map(product => {
      let score = 0;
      const matchedFeatures: string[] = [];
      
      uniqueFeatures.forEach(feature => {
        // Check tags
        if (product.tags.some(tag => tag.toLowerCase().includes(feature.toLowerCase()))) {
          score += 1;
          matchedFeatures.push(feature);
        }
        
        // Check specifications
        Object.entries(product.specifications).forEach(([key, value]) => {
          if (
            key.toLowerCase().includes(feature.toLowerCase()) ||
            String(value).toLowerCase().includes(feature.toLowerCase())
          ) {
            score += 1;
            matchedFeatures.push(feature);
          }
        });
      });
      
      return { product, score, matchedFeatures: [...new Set(matchedFeatures)] };
    });
    
    // Sort by feature match score
    const bestFeatureMatches = scoredProducts
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    
    if (bestFeatureMatches.length === 0) {
      return {
        type: 'feature_advice',
        message: `We couldn't find products that match the specific features you're looking for.`,
        tips: [
          'Try broadening your search with more general feature terms',
          'Consider alternative features that might serve the same purpose',
          'Check back later as our product catalog is regularly updated'
        ]
      };
    }
    
    return {
      type: 'feature_advice',
      message: `Here are products that best match your desired features (${uniqueFeatures.join(', ')}):`,
      suggestions: bestFeatureMatches.map(item => ({
        product: item.product.name,
        price: item.product.price,
        rating: item.product.rating,
        reason: `Matches features: ${item.matchedFeatures.join(', ')}`
      })),
      tips: [
        'Prioritize which features are most important for your needs',
        'Consider the implementation quality of features, not just their presence',
        'Look for products where key features are highlighted in professional reviews'
      ]
    };
  }

  /**
   * Generate comparison shopping advice
   * @param query Shopping question
   * @param context Shopping advice context
   * @returns Comparison shopping advice
   */
  private generateComparisonAdvice(query: string, context?: ShoppingAdviceContext): ShoppingAdvice {
    const lowercaseQuery = query.toLowerCase();
    const category = context?.category;
    
    let filteredProducts = [...this.products];
    
    if (category) {
      filteredProducts = filteredProducts.filter(p => 
        p.category.toLowerCase() === category.toLowerCase() ||
        (p.subcategory && p.subcategory.toLowerCase() === category.toLowerCase())
      );
    }
    
    // Get top products by different metrics
    const bestValue = filteredProducts.sort((a, b) => (b.rating / b.price) - (a.rating / a.price))[0];
    const highestRated = filteredProducts.sort((a, b) => b.rating - a.rating)[0];
    const mostPopular = filteredProducts.sort((a, b) => b.reviewCount - a.reviewCount)[0];
    
    // Ensure we have unique products
    const comparisonProducts = [bestValue, highestRated, mostPopular]
      .filter((product, index, self) => 
        index === self.findIndex(p => p.id === product.id)
      );
    
    return {
      type: 'comparison_advice',
      message: `Here's a comparison of top options${category ? ` in the ${category} category` : ''}:`,
      suggestions: comparisonProducts.map(p => {
        let reason = '';
        if (p.id === bestValue.id) reason = 'Best value for money';
        if (p.id === highestRated.id) reason = 'Highest rated option';
        if (p.id === mostPopular.id) reason = 'Most popular with customers';
        
        return {
          product: p.name,
          price: p.price,
          rating: p.rating,
          reason
        };
      }),
      tips: [
        'Consider which aspects are most important for your specific needs',
        'Look at the pros and cons of each option',
        'Check if the price difference justifies the feature differences',
        'Read comparative reviews from professional sources'
      ]
    };
  }

  /**
   * Generate use case focused shopping advice
   * @param query Shopping question
   * @param context Shopping advice context
   * @returns Use case shopping advice
   */
  private generateUseCaseAdvice(query: string, context?: ShoppingAdviceContext): ShoppingAdvice {
    const lowercaseQuery = query.toLowerCase();
    const useCase = context?.useCase || this.extractUseCase(query);
    
    if (!useCase) {
      return this.generateGeneralAdvice();
    }
    
    let filteredProducts = [...this.products];
    
    // Filter by category if provided
    if (context?.category) {
      filteredProducts = filteredProducts.filter(p => 
        p.category.toLowerCase() === context.category!.toLowerCase() ||
        (p.subcategory && p.subcategory.toLowerCase() === context.category!.toLowerCase())
      );
    }
    
    // Score products by use case relevance
    const scoredProducts = filteredProducts.map(product => {
      let score = 0;
      let relevance = '';
      
      // Check target audience
      if (product.targetAudience && product.targetAudience.some(audience => 
        audience.toLowerCase().includes(useCase.toLowerCase())
      )) {
        score += 3;
        relevance = `Specifically designed for ${useCase}`;
      }
      
      // Check tags
      if (product.tags.some(tag => tag.toLowerCase().includes(useCase.toLowerCase()))) {
        score += 2;
        relevance = relevance || `Features relevant for ${useCase}`;
      }
      
      // Check description
      if (product.description.toLowerCase().includes(useCase.toLowerCase())) {
        score += 1;
        relevance = relevance || `Mentioned as suitable for ${useCase}`;
      }
      
      return { product, score, relevance };
    });
    
    // Sort by relevance score
    const bestUseCaseMatches = scoredProducts
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    
    if (bestUseCaseMatches.length === 0) {
      return {
        type: 'use_case_advice',
        message: `We couldn't find products specifically optimized for "${useCase}".`,
        tips: [
          'Try describing your use case in different terms',
          'Consider more general-purpose products that can be adapted',
          'Look for products with versatile functionality'
        ]
      };
    }
    
    return {
      type: 'use_case_advice',
      message: `Here are the best options for ${useCase}:`,
      suggestions: bestUseCaseMatches.map(item => ({
        product: item.product.name,
        price: item.product.price,
        rating: item.product.rating,
        reason: item.relevance
      })),
      tips: [
        "Consider how frequently you will use the product for this specific purpose",
        "Look for reviews from users with similar needs",
        "Check if specialized features justify any price premium"
      ]
    };
  }

  /**
   * Generate general shopping advice
   * @returns General shopping advice
   */
  private generateGeneralAdvice(): ShoppingAdvice {
    return {
      type: 'general_advice',
      message: 'Here are some general shopping tips:',
      tips: [
        'Research products thoroughly before making a purchase decision',
        'Compare prices across different retailers',
        'Read both positive and negative reviews to get a balanced view',
        'Consider the total cost of ownership, not just the purchase price',
        'Check warranty terms and return policies',
        'Look for products with good customer support',
        'Consider whether you need all the features of premium models'
      ]
    };
  }

  /**
   * Extract use case from query
   * @param query Shopping question
   * @returns Extracted use case or undefined
   */
  private extractUseCase(query: string): string | undefined {
    const lowercaseQuery = query.toLowerCase();
    
    // Look for "for X" pattern
    const forMatch = lowercaseQuery.match(/\bfor\s+([a-z\s]+?)(?:\s+(?:that|with|and|or|but|if|when|while|during|in|on|at|by|from|to|of|a|an|the)\b|[,.?!]|$)/i);
    
    if (forMatch && forMatch[1]) {
      return forMatch[1].trim();
    }
    
    return undefined;
  }
}