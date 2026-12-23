import API from '../lib/axios';

export const voiceAssistantService = {
  detectIntent: async (transcript) => {
    const res = await API.post('/voice/intent', { transcript });
    return res.data?.data || res.data;
  },

  ask: async ({ transcript, asset_id, lang }) => {
    const res = await API.post('/voice/ask', {
      transcript,
      asset_id: asset_id || undefined,
      lang: lang || undefined,
    });
    return res.data?.data || res.data;
  },

  draftCm: async ({ transcript, asset_id, lang }) => {
    const res = await API.post('/voice/cm/draft', {
      transcript,
      asset_id: asset_id || undefined,
      lang: lang || undefined,
    });
    return res.data?.data || res.data;
  },

  confirmCm: async (draft) => {
    const res = await API.post('/voice/cm/confirm', { draft });
    return res.data?.data || res.data;
  },

  searchAssets: async (q) => {
    const res = await API.get('/voice/assets/search', { params: { q } });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },
};

export default voiceAssistantService;
