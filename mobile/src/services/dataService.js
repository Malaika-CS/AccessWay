/**
 * AccessWay Unified Data Service (Demo Mode + Firebase-ready), mobile.
 * Demo Mode persists to AsyncStorage and needs no credentials. A Firebase
 * implementation can later replace `store` using the same method names.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CAMPUS_META } from '../data/campusData.js';
import { createDemoStore } from '../utils/demoStore.js';
import { DATA_MODE, hasValidFirebaseConfig } from './firebase';

// Flip to true only when a Firebase-backed store implementation exists.
const FIREBASE_IMPLEMENTED = false;

const store = createDemoStore({
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
  removeItem: (k) => AsyncStorage.removeItem(k),
});

export const dataService = {
  ...store,
  getMode() {
    return FIREBASE_IMPLEMENTED && DATA_MODE === 'firebase' && hasValidFirebaseConfig ? 'firebase' : 'demo';
  },
  getCampusMeta() {
    return { ...CAMPUS_META, activeMode: this.getMode() };
  },
  /** Used by the in-app "clear damaged data" recovery button. */
  async clearAllLocalData() {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('accessway_'));
    await AsyncStorage.multiRemove(keys);
  },
};
