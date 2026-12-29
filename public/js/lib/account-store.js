/** Local "account": profile + order history in localStorage (this device only). */
const PK = 'smr-profile', OK = 'smr-orders';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export const profile = () => read(PK, {});
export function saveProfile(p) {
  const keep = {};
  for (const k of ['name', 'email', 'phone', 'city', 'postalCode', 'address']) if (typeof p[k] === 'string') keep[k] = p[k].trim().slice(0, 300);
  write(PK, keep);
}
export function clearProfile() { try { localStorage.removeItem(PK); localStorage.removeItem(OK); } catch { /* ignore */ } }
export const orders = () => read(OK, []);
export function addOrder(o) { write(OK, [o, ...orders()].slice(0, 20)); }
