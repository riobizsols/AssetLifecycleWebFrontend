import API from '../lib/axios';

export const inventorySubCategoryService = {
  list: async (params = {}) => {
    const res = await API.get('/inventory/sub-categories', { params });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  get: async (subcatId) => {
    const res = await API.get(`/inventory/sub-categories/${encodeURIComponent(subcatId)}`);
    return res.data?.data || null;
  },

  create: async (payload) => {
    const res = await API.post('/inventory/sub-categories', payload);
    return res.data;
  },

  update: async (subcatId, payload) => {
    const res = await API.put(
      `/inventory/sub-categories/${encodeURIComponent(subcatId)}`,
      payload,
    );
    return res.data;
  },

  remove: async (subcatId) => {
    const res = await API.delete(`/inventory/sub-categories/${encodeURIComponent(subcatId)}`);
    return res.data;
  },
};

export default inventorySubCategoryService;
