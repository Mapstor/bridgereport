# NBI data correction report

- Raw records read: 624,191
- Bridge records patched in data/: 363,006 (unmatched ids: 2,249)
- Spatial index rows corrected: 617,851 (no raw coordinates: 5,328)
- Median new/old length ratio: 10.000 (expected 10.0)
- Latitude shift: median 0.8302°, max 29.7903°
- National average length: 149.9 ft

## Known bridges after correction
```json
{
 "FL-900101": {
  "lat": 24.699022,
  "lon": -81.169197,
  "lengthFt": 35867.8,
  "maxSpanFt": 134.8
 },
 "MI-000000000002456": {
  "lat": 45.836839,
  "lon": -84.724806,
  "lengthFt": 19247.7,
  "maxSpanFt": 3800.9
 },
 "LA-625230123900732": {
  "lat": 30.018319,
  "lon": -90.154458,
  "lengthFt": 127269.0,
  "maxSpanFt": 180.1
 },
 "CA-34 0003": {
  "lat": 37.786425,
  "lon": -122.390583,
  "lengthFt": 10303.5,
  "maxSpanFt": 2310.0
 },
 "FL-150189": {
  "lat": 27.620394,
  "lon": -82.655792,
  "lengthFt": 21877.0,
  "maxSpanFt": 1200.1
 }
}
```

## Second pass (records missing from the 2024 service)

- Records fixed x10, coordinates cleared: 3955 (2935 ids)
- Spatial index rows dropped: 5,564 of 623,179
