export interface WholesaleUser {
  id: string;
  name: string;
  companyName: string;
  email: string;
  whatsapp: string;
  country: string;
  vatId: string;
  isWholesaleApproved: boolean;
  token?: string;
}

export interface ProductSpecs {
  lengthCm: string;
  widthCm: string;
  inserts: 'Cubic Zirconia' | 'Natural Pearl' | 'Enamel' | 'Crystal Glass' | 'None';
  massGrams: number;
  coating: string;
  baseMetal: string;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  description: string;
  category: string;
  subCategory?: string;
  brand: string;
  material: string;
  price?: number;
  originalPrice?: number | null;
  priceGated: boolean;
  stockCount: number;
  images: string[];
  specs: ProductSpecs;
  badges: Array<'Bestseller' | 'New' | 'Sale'>;
  soldCount: number;
  createdAt: string;
}

export interface FacetBucket {
  _id: string;
  count: number;
}

export interface CatalogFacets {
  categories: FacetBucket[];
  brands: FacetBucket[];
  materials: FacetBucket[];
  inserts: FacetBucket[];
  badges: FacetBucket[];
}

export interface CatalogResponse {
  products: Product[];
  totalMatching: number;
  totalCatalogUnitsInStock: number;
  totalCatalogSkusInStock: number;
  page: number;
  pages: number;
  isAuthenticated: boolean;
  facets: CatalogFacets;
}

export interface ProductDetailResponse {
  product: Product;
  related: Product[];
  isAuthenticated: boolean;
}

export interface CartItem {
  sku: string;
  title: string;
  price: number;
  image: string;
  category: string;
  material: string;
  stockCount: number;
  quantity: number;
}

export interface ShippingAddress {
  companyName: string;
  contactName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
  phone: string;
  vatNumber: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
  category: string;
  material: string;
}

export interface WholesaleOrder {
  id: string;
  userId: string;
  orderNumber: string;
  items: OrderItem[];
  shippingAddress: ShippingAddress;
  shippingMethod: 'economy' | 'express';
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  status: 'Processing' | 'Packed & QA Verified' | 'Shipped' | 'Delivered';
  trackingNumber: string;
  createdAt: string;
}
