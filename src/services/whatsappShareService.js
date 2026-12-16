import API from '../lib/axios';

/**
 * Share a PDF/Excel document via WhatsApp Business Cloud API (backend).
 * ORG004-only on the server.
 */
export async function shareDocumentViaWhatsApp({
  file,
  phone,
  reportName,
  reportKey,
  caption,
}) {
  const form = new FormData();
  form.append('file', file, file.name || 'report.pdf');
  form.append('phone', String(phone || '').trim());
  if (reportName) form.append('reportName', reportName);
  if (reportKey) form.append('reportKey', reportKey);
  if (caption) form.append('caption', caption);

  const response = await API.post('/whatsapp/share-document', form, {
    // Let the browser set multipart boundary; do not force Content-Type
    // Large reports may take longer while Meta media upload completes
    timeout: 120000,
  });
  return response.data;
}

export async function getWhatsAppStatus() {
  const response = await API.get('/whatsapp/status');
  return response.data;
}

export default {
  shareDocumentViaWhatsApp,
  getWhatsAppStatus,
};
