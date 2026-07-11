import apiClient from './client';

export interface ProductOptionValue {
  value: string;
  label: string;
  sort_order: number;
}

export interface ProductOption {
  key: string;
  label: string;
  input_type: string;
  is_required: boolean;
  sort_order: number;
  values: ProductOptionValue[];
}

export interface ProductImage {
  type: string;
  key?: string;
  id?: number;
  document_type?: string;
}

export interface ProductPayload {
  slug?: string;
  name?: string;
  product_type?: string;
  category_id?: number;
  description?: string;
  currency?: string;
  tax_id?: number;
  track_inventory?: boolean;
  is_active?: boolean;
  options?: ProductOption[];
  images?: ProductImage[];
}

/**
 * Create Product
 */
export const createProduct = async (payload: ProductPayload) => {
  return await apiClient.post('/admin/master_products', payload);
};

/**
 * Update Product
 */
export const updateProduct = async (
  productId: number | string,
  payload: ProductPayload
) => {
  return await apiClient.put(
    `/admin/master_products/${productId}`,
    payload
  );
};

/**
 * Get All Products
 */
export const getProducts = async () => {
  return await apiClient.get('/admin/master_products');
};

/**
 * Get Product By ID
 */
export const getProduct = async (productId: number | string) => {
  return await apiClient.get(
    `/admin/master_products/${productId}`
  );
};

/**
 * Archive Product
 */
export const archiveProduct = async (productId: number | string) => {
  return await apiClient.delete(
    `/admin/master_products/${productId}`
  );
};