import apiClient from './client';





export interface ProductPayload {
  name?: string;
 description?: string;
  is_active?: boolean;
  parent_id?:number;
}

export const createProductMaster = async (payload: ProductPayload) => {
  return await apiClient.post('/admin/master_product_categories', payload);
};

export const updateProductMaster = async (
  packageId: number | string,
  payload: ProductPayload
) => {
  return await apiClient.put(
    `/admin/master_product_categories/${packageId}`,
    payload
  );
};

export const getProductMaster = async () => {
  return await apiClient.get('/admin/master_product_categories');
};

export const deleteProductMaster = async (
  packageId: number | string,
) => {
  return await apiClient.delete(`/admin/master_product_categories/${packageId}`);
};
