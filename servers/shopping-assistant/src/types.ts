export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  subcategory?: string;
  brand: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  images: string[];
  specifications: Record<string, any>;
  tags: string[];
  pros?: string[];
  cons?: string[];
  targetAudience?: string[];
  compatibility?: string[];
  warranty?: string;
  priceHistory?: PriceHistoryEntry[];
}

export interface PriceHistoryEntry {
  date: string;
  price: number;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  parentId?: string;
  subcategories: string[];
}

export interface UserPreferences {
  budget?: {
    min?: number;
    max?: number;
  };
  categories?: string[];
  brands?: string[];
  features?: string[];
  priorities?: ('price' | 'quality' | 'brand' | 'features')[];
}

export interface RecommendationScore {
  productId: string;
  score: number;
  reasons: string[];
}

export interface ProductComparison {
  products: ProductSummary[];
  specifications: SpecificationComparison[];
  summary: ComparisonSummary;
  prosAndCons: ProductProsAndCons[];
}

export interface ProductProsAndCons {
  id: string;
  pros: string[];
  cons: string[];
}

export interface ProductSummary {
  id: string;
  name: string;
  price: number;
  rating: number;
  brand: string;
}

export interface SpecificationComparison {
  name: string;
  values: any[];
}

export interface ComparisonSummary {
  cheapest: Product;
  mostExpensive: Product;
  highestRated: Product;
  mostReviewed: Product;
}

export interface SearchFilters {
  category?: string;
  subcategory?: string;
  minPrice?: number;
  maxPrice?: number;
  brand?: string;
  inStock?: boolean;
  minRating?: number;
  features?: string[];
}