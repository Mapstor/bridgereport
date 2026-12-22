/** the 0–9 scale of the 1995 Coding Guide: rating, its word, what it means */
export const RATING_SCALE: [number, string, string][] = [
  [9, 'Excellent', 'Excellent condition'],
  [8, 'Very good', 'No problems noted'],
  [7, 'Good', 'Some minor problems'],
  [6, 'Satisfactory', 'Structural elements show some minor deterioration'],
  [5, 'Fair', 'All primary structural elements are sound but may have minor section loss, cracking, spalling or scour'],
  [4, 'Poor', 'Advanced section loss, deterioration, spalling or scour'],
  [3, 'Serious', 'Section loss, deterioration, spalling or scour have seriously affected primary structural components; local failures are possible'],
  [2, 'Critical', 'Advanced deterioration of primary structural elements; unless closely monitored, the bridge may have to close until it is repaired'],
  [1, '"Imminent" failure', 'Major deterioration or section loss in critical components, or movement affecting stability; the bridge is closed, and repairs may return it to light service'],
  [0, 'Failed', 'Out of service, beyond corrective action'],
];
