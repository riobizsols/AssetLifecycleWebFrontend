import API from '../lib/axios';

export const inventoryCategoryService = {
  list: async (params = {}) => {
    const res = await API.get('/inventory/categories', { params });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  get: async (catId) => {
    const res = await API.get(`/inventory/categories/${encodeURIComponent(catId)}`);
    return res.data?.data || null;
  },

  create: async (payload) => {
    const res = await API.post('/inventory/categories', payload);
    return res.data;
  },

  update: async (catId, payload) => {
    const res = await API.put(`/inventory/categories/${encodeURIComponent(catId)}`, payload);
    return res.data;
  },

  remove: async (catId) => {
    const res = await API.delete(`/inventory/categories/${encodeURIComponent(catId)}`);
    return res.data;
  },
};

export default inventoryCategoryService;
