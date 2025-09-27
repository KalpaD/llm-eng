import { Product, SearchFilters, UserPreferences } from './types.js';

export class SmartFiltering {
  private products: Product[];
  private userPreferenceHistory: UserPreferences[] = [];
  private searchHistory: SearchFilters[] = [];

  constructor(products: Product[]) {
    this.products = products;
  }

  /**
   * Add user preferences to history for learning
   * @param preferences User preferences to add to history
   */
  addUserPreferences(preferences: UserPreferences): void {
    this.userPreferenceHistory.push({ ...preferences });
  }

  /**
   * Add search filters to history for learning
   * @param filters Search filters to add to history
   */
  addSearchFilters(filters: SearchFilters): void {
    this.searchHistory.push({ ...filters });
  }

  /**
   * Get learned user preferences based on history
   * @returns Learned user preferences
   */
  getLearnedPreferences(): UserPreferences {
    if (this.userPreferenceHistory.length === 0) {
      return {};
    }

    const learnedPreferences: UserPreferences = {};

    // Learn budget preferences
    const budgetPreferences = this.userPreferenceHistory
      .filter(pref => pref.budget)
      .map(pref => pref.budget);

    if (budgetPreferences.length > 0) {
      const minValues = budgetPreferences
        .filter(budget => budget?.min !== undefined)
        .map(budget => budget!.min!);
      
      const maxValues = budgetPreferences
        .filter(budget => budget?.max !== undefined)
        .map(budget => budget!.max!);

      if (minValues.length > 0 || maxValues.length > 0) {
        learnedPreferences.budget = {};
        
        if (minValues.length > 0) {
          // Use the average of min values
          learnedPreferences.budget.min = Math.round(
            minValues.reduce((sum, val) => sum + val, 0) / minValues.length
          );
        }
        
        if (maxValues.length > 0) {
          // Use the average of max values
          learnedPreferences.budget.max = Math.round(
            maxValues.reduce((sum, val) => sum + val, 0) / maxValues.length
          );
        }
      }
    }

    // Learn category preferences
    const allCategories = this.userPreferenceHistory
      .filter(pref => pref.categories && pref.categories.length > 0)
      .flatMap(pref => pref.categories!);

    if (allCategories.length > 0) {
      // Count frequency of each category
      const categoryCounts = allCategories.reduce((counts, category) => {
        const lowerCategory = category.toLowerCase();
        counts[lowerCategory] = (counts[lowerCategory] || 0) + 1;
        return counts;
      }, {} as Record<string, number>);

      // Get categories that appear in at least 30% of preferences
      const threshold = Math.max(1, Math.floor(this.userPreferenceHistory.length * 0.3));
      learnedPreferences.categories = Object.entries(categoryCounts)
        .filter(([_, count]) => count >= threshold)
        .map(([category, _]) => category);
    }

    // Learn brand preferences
    const allBrands = this.userPreferenceHistory
      .filter(pref => pref.brands && pref.brands.length > 0)
      .flatMap(pref => pref.brands!);

    if (allBrands.length > 0) {
      // Count frequency of each brand
      const brandCounts = allBrands.reduce((counts, brand) => {
        const lowerBrand = brand.toLowerCase();
        counts[lowerBrand] = (counts[lowerBrand] || 0) + 1;
        return counts;
      }, {} as Record<string, number>);

      // Get brands that appear in at least 30% of preferences
      const threshold = Math.max(1, Math.floor(this.userPreferenceHistory.length * 0.3));
      learnedPreferences.brands = Object.entries(brandCounts)
        .filter(([_, count]) => count >= threshold)
        .map(([brand, _]) => brand);
    }

    // Learn feature preferences
    const allFeatures = this.userPreferenceHistory
      .filter(pref => pref.features && pref.features.length > 0)
      .flatMap(pref => pref.features!);

    if (allFeatures.length > 0) {
      // Count frequency of each feature
      const featureCounts = allFeatures.reduce((counts, feature) => {
        const lowerFeature = feature.toLowerCase();
        counts[lowerFeature] = (counts[lowerFeature] || 0) + 1;
        return counts;
      }, {} as Record<string, number>);

      // Get features that appear in at least 30% of preferences
      const threshold = Math.max(1, Math.floor(this.userPreferenceHistory.length * 0.3));
      learnedPreferences.features = Object.entries(featureCounts)
        .filter(([_, count]) => count >= threshold)
        .map(([feature, _]) => feature);
    }

    // Learn priorities
    const allPriorities = this.userPreferenceHistory
      .filter(pref => pref.priorities && pref.priorities.length > 0)
      .flatMap(pref => pref.priorities!);

    if (allPriorities.length > 0) {
      // Count frequency of each priority
      const priorityCounts = allPriorities.reduce((counts, priority) => {
        counts[priority] = (counts[priority] || 0) + 1;
        return counts;
      }, {} as Record<string, number>);

      // Sort priorities by frequency
      learnedPreferences.priorities = Object.entries(priorityCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([priority, _]) => priority as 'price' | 'quality' | 'brand' | 'features');
    }

    return learnedPreferences;
  }

  /**
   * Get smart search filters based on search history and user preferences
   * @param baseFilters Base filters to enhance
   * @returns Enhanced search filters
   */
  getSmartFilters(baseFilters: SearchFilters): SearchFilters {
    const smartFilters: SearchFilters = { ...baseFilters };
    const learnedPreferences = this.getLearnedPreferences();

    // If no category is specified but we have learned categories, suggest the most common one
    if (!smartFilters.category && learnedPreferences.categories && learnedPreferences.categories.length > 0) {
      smartFilters.category = learnedPreferences.categories[0];
    }

    // If no price range is specified but we have learned budget, use it
    if (learnedPreferences.budget) {
      if (learnedPreferences.budget.min !== undefined && smartFilters.minPrice === undefined) {
        smartFilters.minPrice = learnedPreferences.budget.min;
      }
      if (learnedPreferences.budget.max !== undefined && smartFilters.maxPrice === undefined) {
        smartFilters.maxPrice = learnedPreferences.budget.max;
      }
    }

    // If no brand is specified but we have learned brands, suggest the most common one
    if (!smartFilters.brand && learnedPreferences.brands && learnedPreferences.brands.length > 0) {
      smartFilters.brand = learnedPreferences.brands[0];
    }

    // If no features are specified but we have learned features, suggest them
    if (!smartFilters.features && learnedPreferences.features && learnedPreferences.features.length > 0) {
      smartFilters.features = [...learnedPreferences.features];
    }

    return smartFilters;
  }

  /**
   * Get context-aware suggestions based on current product and user history
   * @param currentProductId ID of the current product being viewed
   * @returns Array of suggested products with reasons
   */
  getContextAwareSuggestions(currentProductId: string): Array<{ product: Product, reason: string }> {
    const currentProduct = this.products.find(p => p.id === currentProductId);
    if (!currentProduct) return [];

    const suggestions: Array<{ product: Product, reason: string }> = [];
    const learnedPreferences = this.getLearnedPreferences();

    // Suggest products in the same category
    const sameCategoryProducts = this.products
      .filter(p => p.id !== currentProductId && p.category === currentProduct.category)
      .slice(0, 2);
    
    sameCategoryProducts.forEach(product => {
      suggestions.push({
        product,
        reason: `Similar ${currentProduct.category.toLowerCase()} product`
      });
    });

    // Suggest products with similar features but in different categories
    const currentProductFeatures = currentProduct.tags;
    const similarFeaturesProducts = this.products
      .filter(p => p.id !== currentProductId && p.category !== currentProduct.category)
      .filter(p => {
        const commonFeatures = p.tags.filter(tag => 
          currentProductFeatures.some(feature => 
            tag.toLowerCase().includes(feature.toLowerCase())
          )
        );
        return commonFeatures.length > 0;
      })
      .slice(0, 2);
    
    similarFeaturesProducts.forEach(product => {
      suggestions.push({
        product,
        reason: `Has similar features to your current selection`
      });
    });

    // Suggest products based on learned preferences
    if (learnedPreferences.brands && learnedPreferences.brands.length > 0) {
      const preferredBrand = learnedPreferences.brands[0];
      const preferredBrandProducts = this.products
        .filter(p => p.id !== currentProductId && p.brand.toLowerCase() === preferredBrand.toLowerCase())
        .slice(0, 1);
      
      preferredBrandProducts.forEach(product => {
        suggestions.push({
          product,
          reason: `From your preferred brand: ${product.brand}`
        });
      });
    }

    return suggestions;
  }

  /**
   * Apply smart filtering to a list of products
   * @param filters Search filters to apply
   * @returns Filtered products
   */
  filterProducts(filters: SearchFilters): Product[] {
    let filteredProducts = [...this.products];

    // Apply category filter
    if (filters.category) {
      filteredProducts = filteredProducts.filter(product =>
        product.category.toLowerCase() === filters.category!.toLowerCase()
      );
    }

    // Apply subcategory filter
    if (filters.subcategory) {
      filteredProducts = filteredProducts.filter(product =>
        product.subcategory?.toLowerCase() === filters.subcategory!.toLowerCase()
      );
    }

    // Apply price filters
    if (filters.minPrice !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.price >= filters.minPrice!);
    }
    if (filters.maxPrice !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.price <= filters.maxPrice!);
    }

    // Apply brand filter
    if (filters.brand) {
      filteredProducts = filteredProducts.filter(product =>
        product.brand.toLowerCase() === filters.brand!.toLowerCase()
      );
    }

    // Apply in-stock filter
    if (filters.inStock !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.inStock === filters.inStock);
    }

    // Apply rating filter
    if (filters.minRating !== undefined) {
      filteredProducts = filteredProducts.filter(product => product.rating >= filters.minRating!);
    }

    // Apply feature filters
    if (filters.features && filters.features.length > 0) {
      filteredProducts = filteredProducts.filter(product => {
        return filters.features!.some(feature =>
          product.tags.some(tag => tag.toLowerCase().includes(feature.toLowerCase())) ||
          Object.keys(product.specifications).some(spec => 
            spec.toLowerCase().includes(feature.toLowerCase()) ||
            String(product.specifications[spec]).toLowerCase().includes(feature.toLowerCase())
          )
        );
      });
    }

    // Add this search to history for learning
    this.addSearchFilters(filters);

    return filteredProducts;
  }
}