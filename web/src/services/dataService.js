/**
 * AccessWay Unified Data Service (Demo Mode + Firebase-ready)
 * -----------------------------------------------------------
 * UI code talks only to this service. Demo Mode persists to localStorage and
 * needs no credentials. A Firebase implementation can later replace the
 * `store` below with the same method names; no page needs to change.
 */
import { CAMPUS_META } from '../data/campusData.js';
import { createDemoStore } from '../utils/demoStore.js';
import { DATA_MODE, db, hasValidConfig } from './firebase.js';

const localStorageAdapter = {
  async getItem(key) {
    return window.localStorage.getItem(key);
  },
  async setItem(key, value) {
    window.localStorage.setItem(key, value);
  },
  async removeItem(key) {
    window.localStorage.removeItem(key);
  },
};

const store = createDemoStore(localStorageAdapter);

export const dataService = {
  ...store,
  /** Always 'demo' until Firebase is configured AND implemented. */
  getMode() {
    return DATA_MODE === 'firebase' && hasValidConfig && db ? 'firebase' : 'demo';
  },
  getCampusMeta() {
    return { ...CAMPUS_META, activeMode: this.getMode() };
  },
};
