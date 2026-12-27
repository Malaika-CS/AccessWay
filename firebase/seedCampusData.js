/**
 * Firebase Firestore Seeder Template for AccessWay University
 * ----------------------------------------------------------
 * Once you connect a real Firebase project and install `firebase-admin` or run
 * from an authenticated setup script, this module maps the fictional
 * AccessWay University sample dataset directly to Cloud Firestore collections:
 *   - buildings/
 *   - classrooms/
 *   - facilities/
 *   - campus_nodes/
 *   - campus_edges/
 *   - issues/
 */

import {
  BUILDINGS,
  CLASSROOMS,
  FACILITIES,
  CAMPUS_NODES,
  CAMPUS_EDGES,
  SAMPLE_ISSUES,
} from '../web/src/data/campusData.js';

export function buildFirestoreSeedPayload() {
  return {
    buildings: BUILDINGS,
    classrooms: CLASSROOMS,
    facilities: FACILITIES,
    campus_nodes: CAMPUS_NODES,
    campus_edges: CAMPUS_EDGES,
    issues: SAMPLE_ISSUES,
  };
}
