// In dev, /api is proxied to the backend (see vite.config.js). For a deployed site set VITE_API_URL to the
// backend's address, e.g. VITE_API_URL=https://thugilcreation-backend.kaiira.in (no trailing slash needed).
const API = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

const TOKEN_KEY = 'thugil-token';
export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t) => { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* private mode: the login just won't be remembered */ } };

async function request(path, { method = 'GET', body, signal, auth = false } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch(`${API}${path}`, { method, headers, signal, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || `Request failed (${res.status})`); e.status = res.status; e.data = data; throw e; }
  return data;
}

// free designs can be downloaded by anyone: the browser just opens this address and saves the file
export const freeDownloadUrl = (id) => `${API}/api/store/free/${encodeURIComponent(id)}/download`;

// Free design: the channel opens in a new tab (it has to be opened from the click itself, or browsers block it),
// while the file downloads from this page in the background.
export const YOUTUBE_URL = 'https://www.youtube.com/c/THUGILCREATION';
export function downloadFreeDesign(id) {
  window.open(YOUTUBE_URL, '_blank', 'noopener,noreferrer');
  const a = document.createElement('a');
  a.href = freeDownloadUrl(id);
  a.download = '';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// Pictures are always loaded straight from their original address (no small copies). These two are kept so the pages that
// call them need no change.
export const thumb = (url) => url;
export const onPicError = () => undefined;

export const fetchStyles = () => request('/api/store/categories');

export function fetchDesigns({ category, search, offset = 0, limit = 12, signal }) {
  const q = new URLSearchParams({ category: category || 'all', offset: String(offset), limit: String(limit) });
  if (search) q.set('search', search);
  return request(`/api/store/designs?${q}`, { signal });
}

export const fetchPrices = (items) => request('/api/store/prices', { method: 'POST', body: { items: items.map((i) => ({ category: i.category, id: i.id })) } });
export const fetchCourses = () => request('/api/store/courses');
export const fetchCourse = (id) => request(`/api/store/courses/${encodeURIComponent(id)}`);
export const fetchCourseSummary = () => request('/api/store/courses/summary');

export const login = (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } });
export const registerAccount = (body) => request('/api/auth/register', { method: 'POST', body });
export const forgotPassword = (email) => request('/api/auth/forgot', { method: 'POST', body: { email } });
export const resetPassword = (token, password) => request('/api/auth/reset', { method: 'POST', body: { token, password } });
export const fetchMe = () => request('/api/auth/me', { auth: true });
export const startCheckout = (items) => request('/api/store/checkout', { method: 'POST', auth: true, body: { items: items.map((i) => ({ category: i.category, id: i.id })) } });
export const fetchOrder = (id) => request(`/api/store/orders/${encodeURIComponent(id)}`, { auth: true });
export const fetchPurchases = () => request('/api/store/purchases', { auth: true });
// downloads the original file of a bought design (the request carries the login, so it is fetched and then saved)
export async function downloadPurchase(itemId, fallbackName) {
  const res = await fetch(`${API}/api/store/purchases/${itemId}/download`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || `Download failed (${res.status})`); }
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '')?.[1] || fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const saveReview = (itemId, rating, review) => request(`/api/store/purchases/${itemId}/review`, { method: 'PUT', auth: true, body: { rating, review } });
export const startCourseCheckout = (courseId, pack) => request(`/api/store/courses/${encodeURIComponent(courseId)}/checkout`, { method: 'POST', auth: true, body: { package: pack } });
export const verifyCoursePayment = (payment) => request('/api/store/courses/checkout/verify', { method: 'POST', auth: true, body: payment });
export const fetchAccess = (courseId) => request(`/api/store/courses/${encodeURIComponent(courseId)}/access`, { auth: true });
export const fetchEnrollment = (id) => request(`/api/store/enrollments/${encodeURIComponent(id)}`, { auth: true });
export const fetchMyCourses = () => request('/api/store/learn', { auth: true });
export const fetchLearn = (courseId) => request(`/api/store/learn/${encodeURIComponent(courseId)}`, { auth: true });
// saves how far a lesson has been watched; keepalive lets it finish even while the page is closing
export function saveProgress(courseId, videoId, position, duration) {
  return fetch(`${API}/api/store/learn/${encodeURIComponent(courseId)}/progress`, {
    method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
    body: JSON.stringify({ video_id: videoId, position_seconds: Math.round(position * 10) / 10, duration_seconds: Math.round(duration) }),
  }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
}
export const saveCourseReview = (courseId, rating, review) => request(`/api/store/learn/${encodeURIComponent(courseId)}/review`, { method: 'PUT', auth: true, body: { rating, review } });
export const fetchMyDoubts = (courseId) => request(`/api/store/learn/${encodeURIComponent(courseId)}/doubts`, { auth: true });
export const askDoubt = (courseId, question, videoId) => request(`/api/store/learn/${encodeURIComponent(courseId)}/doubts`, { method: 'POST', auth: true, body: { question, video_id: videoId || null } });
export const requestCertificate = (courseId, body) => request(`/api/store/learn/${encodeURIComponent(courseId)}/certificate`, { method: 'POST', auth: true, body });
// the certificate file is protected by the login, so it is fetched with it and then saved
export async function downloadCertificate(courseId) {
  const res = await fetch(`${API}/api/store/learn/${encodeURIComponent(courseId)}/certificate/download`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || `Download failed (${res.status})`); }
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '')?.[1] || 'certificate.pdf';
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export const verifyPayment = (payment) => request('/api/store/checkout/verify', { method: 'POST', auth: true, body: payment });

// Razorpay's own checkout window; loaded only when someone pays
let razorpayLoading;
// the logo Razorpay shows on its payment window (it needs a full web address)
export const LOGO_URL = window.location.protocol === 'https:'
  ? `${window.location.origin}/logo.png`
  : 'https://thugilcreation.com/logo.png';

export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  razorpayLoading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve;
    s.onerror = () => { razorpayLoading = null; reject(new Error('Could not load the payment window. Check your connection and try again.')); };
    document.head.appendChild(s);
  });
  return razorpayLoading;
}

// "Contact designer": the visitor's requirement, contact details and up to 2 pictures (5 MB each), sent as a form.
// The login is sent when there is one, so the request is linked to the account.
export async function sendDesignRequest({ name, phone, email, requirement, notes, files }) {
  const form = new FormData();
  Object.entries({ name, phone, email, requirement, notes, source: 'web' }).forEach(([k, v]) => form.append(k, v ?? ''));
  files.forEach((f) => form.append('images', f));
  const headers = getToken() ? { Authorization: `Bearer ${getToken()}` } : {};
  const res = await fetch(`${API}/api/store/design-requests`, { method: 'POST', headers, body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || `Request failed (${res.status})`); e.fields = data.fields || {}; e.status = res.status; e.needsPackage = Boolean(data.needs_package); throw e; }
  return data;
}

// Contact designer packages: pick one (paid with Razorpay), then send work and follow its progress
export const fetchDesignPackages = () => request('/api/store/design-packages');
export const fetchDesignSubscription = () => request('/api/store/design-subscription', { auth: true });
export const startPackageCheckout = (id) => request(`/api/store/design-packages/${id}/checkout`, { method: 'POST', auth: true });
export const verifyPackagePayment = (payment) => request('/api/store/design-packages/checkout/verify', { method: 'POST', auth: true, body: payment });
export const fetchMyDesignWorks = () => request('/api/store/design-requests/mine', { auth: true });

// a finished file the designer sent: it needs the login, so it is fetched with it and then saved
export async function downloadWorkFile(workId, file) {
  const res = await fetch(`${API}/api/store/design-requests/${workId}/files/${file.id}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || `Download failed (${res.status})`); }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
