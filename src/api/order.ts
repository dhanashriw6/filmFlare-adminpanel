import apiClient from "./client";

export const getOrders = async () => {
  return await apiClient.get('/admin/orders');
};

export const getOrderDetails = async (orderId: number) => {
  return await apiClient.get(`/admin/orders/${orderId}`);
};  