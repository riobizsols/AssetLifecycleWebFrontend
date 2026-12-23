import API from '../lib/axios';

const data = (res) => res.data?.data ?? res.data;

export const productionService = {
  listShifts: () => API.get('/production/shifts').then(data),
  createShift: (body) => API.post('/production/shifts', body).then(data),
  updateShift: (id, body) => API.put(`/production/shifts/${id}`, body).then(data),
  deleteShift: (id) => API.delete(`/production/shifts/${id}`).then(data),

  listLines: () => API.get('/production/lines').then(data),
  getLine: (id) => API.get(`/production/lines/${id}`).then(data),
  createLine: (body) => API.post('/production/lines', body).then(data),
  updateLine: (id, body) => API.put(`/production/lines/${id}`, body).then(data),
  deleteLine: (id) => API.delete(`/production/lines/${id}`).then(data),

  listMachAvail: (params) => API.get('/production/mach-avail', { params }).then(data),
  createMachAvail: (body) => API.post('/production/mach-avail', body).then(data),
  updateMachAvail: (id, body) => API.put(`/production/mach-avail/${id}`, body).then(data),
  deleteMachAvail: (id) => API.delete(`/production/mach-avail/${id}`).then(data),

  listProductionData: (params) => API.get('/production/production-data', { params }).then(data),
  upsertProductionData: (body) => API.post('/production/production-data', body).then(data),
  deleteProductionData: (id) => API.delete(`/production/production-data/${id}`).then(data),

  dayWiseReport: (params) => API.get('/production/reports/day-wise', { params }).then(data),
  shiftWiseReport: (params) => API.get('/production/reports/shift-wise', { params }).then(data),
  getDashboard: (params) => API.get('/production/dashboard', { params }).then(data),
  getOeeExplainStatus: () => API.get('/production/oee/explain/status').then(data),
  explainOee: (body) => API.post('/production/oee/explain', body).then(data),

  listAssets: () => API.get('/assets', { params: { limit: 500 } }).then((res) => {
    const raw = res.data?.data ?? res.data?.assets ?? res.data;
    return Array.isArray(raw) ? raw : raw?.rows || [];
  }),

  /** Assets assigned to at least one active production line only */
  listLineMachines: () => API.get('/production/line-machines').then(data),
};
