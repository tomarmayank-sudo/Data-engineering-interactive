import { PracticeDrill } from '../../types/schema';
import { INCIDENT_DRILLS } from './incidents';
import { MATH_DRILLS } from './mathDrills';
import { SPOT_DRILLS } from './spotDrills';

export const PRACTICE_DRILLS: PracticeDrill[] = [
  ...INCIDENT_DRILLS,
  ...SPOT_DRILLS,
  ...MATH_DRILLS,
];
