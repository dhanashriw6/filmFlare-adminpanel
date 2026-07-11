import apiClient from "./client";

export interface UploadDocumentPayload {
  document_for: string;
  document_type: string;
  mimetype: string;
  side: string;
}

export interface documentViewPayload {
  keys: string[];
  expiresIn?: number;
}

export const getUploadUrl = async (
  payload: UploadDocumentPayload
) => {
  return await apiClient.post(
    "/admin/documents/upload_url",
    payload
  );
};

export const documentView = async (payload: documentViewPayload) => {
  return await apiClient.post(`/admin/documents/view_url`, payload);
};