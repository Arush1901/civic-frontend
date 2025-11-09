import axios from 'axios';

// ✅ Base URL for backend API
const API_BASE_URL = 'https://civicreport.onrender.com/api';


// ✅ Axios instance
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ✅ Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ✅ Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: { name: string; email: string; password: string; aadhaarNumber: string }) =>
    api.post('/auth/register', data),
};

// ✅ Reports API
export const reportsAPI = {
  create: (formData: FormData) =>
    api.post('/reports', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getByUser: (userId: string) => api.get(`/reports/user/${userId}`),
  uploadCompletedImage: (reportId: string, formData: FormData) =>
    api.post(`/reports/${reportId}/complete`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id: string, status: string, note?: string) =>
    api.patch(`/reports/${id}/status`, { status, note }),
};

// ✅ Departments API
export const departmentsAPI = {
  getAll: () => api.get('/admin/departments'),
  create: (data: any) => api.post('/admin/departments', data),
  update: (id: string, data: any) => api.put(`/admin/departments/${id}`, data),
  toggle: (id: string) => api.patch(`/admin/departments/${id}/toggle`),
  getNearest: (params: { lat: number; lon: number; category: string }) =>
    api.post('/departments/nearest', params),
};

// ✅ Notifications API
export const notificationsAPI = {
  getUserNotifications: (userId: string, limit = 20, page = 1) =>
    api.get(`/notifications/user/${userId}`, { params: { limit, page } }),
  markAsRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: (userId: string) => api.patch(`/notifications/read-all/${userId}`),
  delete: (id: string) => api.delete(`/notifications/${id}`),
};

// ✅ Admin API
export const adminAPI = {
  getOverview: () => api.get('/admin/overview'),
  getAllReports: (params?: any) => api.get('/admin/reports', { params }),
  getUsers: () => api.get('/admin/users'),
  getAnalytics: () => api.get('/admin/analytics'),
  reassignReport: (id: string, newDepartmentId: string, note?: string) =>
    api.patch(`/admin/reports/${id}/reassign`, { newDepartmentId, note }),
  assignDepartmentHead: (userId: string, departmentId: string) =>
    api.patch(`/admin/users/${userId}/assign-head`, { departmentId }),
};

// ✅ Head API
export const headAPI = {
  getDepartmentReports: () => api.get('/head/reports'),
  updateReportStatus: (reportId: string, status: string, note?: string) =>
    api.patch(`/head/reports/${reportId}/status`, { status, note }),
};
