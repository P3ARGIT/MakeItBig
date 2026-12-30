// The private session is a cookie that scripts cannot see. This remembers that there is one, so that a first visit does not ask the server for a project that cannot exist.
const key = 'mib:project';
export const keepProject = () => { try { localStorage.setItem(key, '1'); } catch { /* Without storage the page asks every time. */ } };
export const hasProject = () => { try { return localStorage.getItem(key) === '1'; } catch { return true; } };
