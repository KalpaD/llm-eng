export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  brand: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  images: string[];
  specifications: Record<string, any>;
  tags: string[];
}

export interface Category {
  id: string;
  name: string;
  description: string;
  parentId?: string;
  subcategories: string[];
}

export interface SearchFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  brand?: string;
  inStock?: boolean;
  minRating?: number;
}