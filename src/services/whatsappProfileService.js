import API from '../lib/axios';

export async function getWhatsAppProfileStatus() {
  const response = await API.get('/whatsapp/status');
  return response.data?.data || null;
}

export async function updateWhatsAppProfile({ phone, optedIn }) {
  const response = await API.put('/whatsapp/profile', { phone, optedIn });
  return response.data;
}

export async function sendWhatsAppTest({ title, body } = {}) {
  const response = await API.post('/whatsapp/test', { title, body });
  return response.data;
}

export default {
  getWhatsAppProfileStatus,
  updateWhatsAppProfile,
  sendWhatsAppTest,
};
