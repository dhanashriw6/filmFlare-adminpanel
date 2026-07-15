import apiClient from "./client"

export const getBankDetails = async (payload?: any) => {
    return await apiClient.get(`/admin/bank-details`, { params: payload })
}

export const actionOnBank = async (id: number, payload: { status: "verify" | "reject"; rejection_reason?: string }) => {
  return await apiClient.patch(`/admin/bank-details/${id}/verify`, payload);
};