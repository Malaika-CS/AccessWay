/** Cross-navigator navigation helpers. `ts` forces screens to react to repeated links. */
export const goRoute = (nav, params = {}) => nav.navigate('Main', { screen: 'Routes', params: { ...params, ts: Date.now() } });
export const goMap = (nav, params = {}) => nav.navigate('Main', { screen: 'Map', params: { ...params, ts: Date.now() } });
export const goReport = (nav, params = {}) => nav.navigate('WashroomsReport', { ...params, ts: Date.now() });
