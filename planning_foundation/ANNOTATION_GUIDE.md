## Annotation Guide

This guide defines the recommended annotation conventions for
`planning_foundation/data/annotations/`.

The goal is to keep frontend tools, A* planning, and future LLM planning
agents aligned on the same meaning for each feature.

## Core Rule

Use fields for different responsibilities:

- `feature_type`
  - the main semantic meaning of the feature
- `labels`
  - short workflow or quality tags
- `properties`
  - structured details, measurements, constraints, and notes

Do not overload `labels` with the main semantic class if that class already
belongs in `feature_type`.

## Geometry Rules

Current supported geometry types are:

- `Point`
- `Polygon`

Recommended usage:

- `Point`
  - launch / landing / handoff / observation / POI
- `Polygon`
  - building footprint / no-fly zone / staging area / slow zone / corridor band

For polygons:

- click one vertex per corner
- do not manually add the first point again unless you really want an extra
  closing vertex recorded
- keep the footprint simple and readable
- use one polygon per semantic object when possible

## Feature ID

`feature_id` should be:

- unique within one annotation file
- stable across edits
- lowercase snake_case
- short but descriptive

Recommended patterns:

- `building_blk_a_01`
- `launch_pad_east_01`
- `landing_roof_hospital_01`
- `no_fly_school_01`
- `staging_area_logistics_01`

Avoid:

- spaces
- Chinese punctuation
- temporary names like `test1`
- typo-heavy ids that will be referenced later

## Feature Type

Use `feature_type` for the primary meaning.

Recommended controlled values:

- `building_footprint`
  - polygon
  - used for human-reviewed building geometry
- `launch_point`
  - point
  - used for takeoff origin candidates
- `landing_point`
  - point
  - used for normal destination landing points
- `handoff_point`
  - point
  - used for delivery / transfer completion points
- `emergency_landing_point`
  - point
  - used as safety fallback landing candidates
- `no_fly_zone`
  - polygon
  - area that planning should avoid completely
- `slow_zone`
  - polygon
  - area where speed should be reduced
- `staging_area`
  - polygon
  - area for hovering, queueing, or temporary holding
- `flight_corridor`
  - polygon
  - preferred routing band
- `observation_point`
  - point
  - point for inspection or sensing tasks
- `poi`
  - point
  - generic point of interest when a more specific type is not ready yet

If you are unsure, prefer a more specific type over `poi`.

## Labels

Use `labels` for short tags about state, trust level, or usage preference.

Recommended labels:

- `seed`
  - initial data entered to bootstrap the dataset
- `candidate`
  - plausible but not yet trusted
- `sim_verified`
  - behavior/location has been verified in AirSim
- `human_reviewed`
  - geometry has been checked manually
- `preferred`
  - default choice when multiple candidates exist
- `backup`
  - usable but not the first choice
- `temporary`
  - placeholder annotation, expected to be replaced later

Guideline:

- keep labels short
- prefer 0 to 3 labels per feature
- use labels for workflow state, not for numeric facts

Example:

- good:
  - `["candidate", "sim_verified"]`
- less good:
  - `["building", "height_60m", "important"]`

In the second case:

- `building` belongs in `feature_type`
- `height_60m` belongs in `properties.height_m`
- `important` should become a clearer label like `preferred` or a property like `priority`

## Properties

Use `properties` for structured metadata and measurements.

Recommended common keys:

- `height_m`
  - numeric
  - building or obstacle height
- `preferred_altitude_m`
  - numeric
  - preferred cruise or arrival altitude
- `landing_radius_m`
  - numeric
  - approximate safe landing circle radius
- `min_clearance_m`
  - numeric
  - minimum desired obstacle clearance near this feature
- `category`
  - string
  - e.g. `office`, `residential`, `hospital`, `warehouse`
- `verification_status`
  - string
  - e.g. `needs_human_review`, `sim_verified`, `field_verified`
- `priority`
  - integer or string
  - relative scheduling importance
- `notes`
  - string
  - freeform short description
- `source`
  - string
  - source of the annotation
- `allowed_mission_types`
  - array
  - e.g. `["delivery", "inspection"]`
- `risk_level`
  - string
  - e.g. `low`, `medium`, `high`

Example properties for a building:

```json
{
  "height_m": 62,
  "category": "office",
  "verification_status": "human_reviewed"
}
```

Example properties for a landing point:

```json
{
  "preferred_altitude_m": 80,
  "landing_radius_m": 6,
  "verification_status": "sim_verified",
  "notes": "Flat roof and clean approach from west side."
}
```

## Practical Recommendations

When starting annotation work, prioritize in this order:

1. `building_footprint`
2. `launch_point`
3. `landing_point`
4. `no_fly_zone`
5. `flight_corridor`

For buildings:

- first capture the large, navigation-relevant blocks
- do not spend time tracing tiny facade details
- if a building is visually merged with another block, annotate the larger
  obstacle mass first

For launch and landing points:

- prefer places you already tested in simulation
- always include a `verification_status`
- add `preferred` only when you truly want that point to win by default

## Minimal Examples

Building:

```json
{
  "feature_id": "building_blk_a_01",
  "feature_type": "building_footprint",
  "geometry": {
    "type": "Polygon",
    "ring_world_xy_m": [[120, 80], [145, 80], [145, 110], [120, 110]]
  },
  "labels": ["candidate", "human_reviewed"],
  "properties": {
    "height_m": 62,
    "category": "office",
    "verification_status": "human_reviewed"
  }
}
```

Landing point:

```json
{
  "feature_id": "landing_roof_hospital_01",
  "feature_type": "landing_point",
  "geometry": {
    "type": "Point",
    "coordinates_world_xy_m": [260, 120]
  },
  "labels": ["preferred", "sim_verified"],
  "properties": {
    "preferred_altitude_m": 80,
    "landing_radius_m": 6,
    "verification_status": "sim_verified"
  }
}
```
