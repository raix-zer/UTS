// After deploying the backend, replace this URL with its public service URL.
// Example: https://classroom-feud-api.onrender.com
window.CLASSROOM_FEUD_API = 'https://classroom-feud-api.onrender.com';
window.apiUrl = (query) => `${window.CLASSROOM_FEUD_API}/api?${query}`;
