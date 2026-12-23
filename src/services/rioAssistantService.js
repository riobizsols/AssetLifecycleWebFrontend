import API from '../lib/axios';

export const rioAssistantApi = {
  chat: async (payload) => {
    const res = await API.post('/rio-assistant/chat', payload);
    return res.data?.data || res.data;
  },

  suggestions: async () => {
    const res = await API.get('/rio-assistant/suggestions');
    return res.data?.data || res.data;
  },
};

export default rioAssistantApi;
