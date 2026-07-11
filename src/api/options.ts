import apiClient from './client';

export interface OptionValue {
  value: string;
  label: string;
  meta?: Record<string, any>;
  sort_order: number;
}

export interface OptionPayload {
  key: string;
  label: string;
  input_type: string;
  is_required: boolean;
  sort_order: number;
  values: OptionValue[];
}

/**
 * Create Option
 */
export const createOption = async (
  productId: number | string,
  payload: OptionPayload
) => {
  return await apiClient.post(
    `/admin/master_products/${productId}/options`,
    payload
  );
};

/**
 * Get All Options of a Product
 */
export const getOptions = async (
  productId: number | string
) => {
  return await apiClient.get(
    `/admin/master_products/${productId}/options`
  );
};


/**
 * Update Option
 */
export const updateOption = async (
  productId: number | string,
  optionId: number | string,
  payload: OptionPayload
) => {
  return await apiClient.put(
    `/admin/product_options/${optionId}`,
    payload
  );
};

/**
 * Delete Option
 */
export const deleteOption = async (
  productId: number | string,
  optionId: number | string
) => {
  return await apiClient.delete(
    `/admin/product_options/${optionId}`
  );
};