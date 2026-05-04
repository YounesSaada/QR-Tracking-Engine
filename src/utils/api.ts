import { projectId, publicAnonKey } from './supabase/info';

const BASE_URL = `https://${projectId}.supabase.co/functions/v1/make-server-bc5db052`;

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${publicAnonKey}`,
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    console.error(`API Error (${endpoint}):`, error);
    throw new Error(error.error || `Request failed with status ${response.status}`);
  }

  return response.json();
}

export const api = {
  // QR Codes
  async createQRCode(data: {
    id: string;
    name: string;
    trackingUrl: string;
    category: 'driver' | 'restaurant';
    categoryName: string;
  }) {
    return request<{ success: boolean; qrCode: any }>('/qr-codes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getQRCodes() {
    return request<{ success: boolean; qrCodes: any[] }>('/qr-codes');
  },

  async deleteQRCode(id: string) {
    return request<{ success: boolean }>(`/qr-codes/${id}`, {
      method: 'DELETE',
    });
  },

  // Scans
  async recordScan(qrCodeId: string, userAgent?: string, deviceType?: string, browser?: string, os?: string) {
    return request<{ success: boolean; qrCode: any; scanLog: any }>('/scans', {
      method: 'POST',
      body: JSON.stringify({ qrCodeId, userAgent, deviceType, browser, os }),
    });
  },

  async getScanLogs() {
    return request<{ success: boolean; logs: any[] }>('/scans');
  },
};