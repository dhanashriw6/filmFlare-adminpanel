import apiClient from './client';

export interface VariantOptionValue {
  option_id: number;
  option_value_id: number;
}

export interface VariantImage {
  type: string;
  key?: string;
  id?: number;
  document_type?: string;
}

export interface VariantPayload {
  sku?: string;
  name?: string;
  price?: number;
  stock_quantity?: number;
  is_active?: boolean;
  sort_order?: number;
  option_values?: VariantOptionValue[];
  images?: VariantImage[];
}

/**
 * Create Variant
 */
export const createVariant = async (
  productId: number | string,
  payload: VariantPayload
) => {
  return await apiClient.post(
    `/admin/master_products/${productId}/variants`,
    payload
  );
};

/**
 * Get All Variants of a Product
 */
export const getVariants = async (
  productId: number | string
) => {
  return await apiClient.get(
    `/admin/master_products/${productId}/variants`
  );
};

/**
 * Get Variant By ID
 */
export const getVariant = async (
  productId: number | string,
  variantId: number | string
) => {
  return await apiClient.get(
    `/admin/master_products/${productId}/variants/${variantId}`
  );
};

/**
 * Update Variant
 */
export const updateVariant = async (
  productId: number | string,
  variantId: number | string,
  payload: VariantPayload
) => {
  return await apiClient.put(
    `/admin/product_variants/${variantId}`,
    payload
  );
};

/**
 * Delete Variant
 */
export const deleteVariant = async (
  productId: number | string,
  variantId: number | string
) => {
  return await apiClient.delete(
    `/admin/master_products/${variantId}`
  );
};