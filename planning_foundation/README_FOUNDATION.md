## Planning Foundation

This directory is the shared contract layer between:

- the AirSim simulator
- the current A* planner
- future frontend selection / visualization
- future LLM-driven mission generation

The goal is to stop each subsystem from inventing its own coordinate frame,
file format, and mission payload.

## Priority Order

The groundwork is organized in the same order recommended for future work:

1. coordinate contract
2. map scan profile and multi-altitude layer manifest
3. site / semantic annotations
4. mission request and planning response contracts
5. execution-time validation

## Directory Layout

- `contracts/`
  - machine-readable coordinate/frame contract
- `profiles/`
  - reusable map collection profiles
- `schemas/`
  - JSON schema files for shared payloads
- `examples/`
  - example payloads for frontend / planner / LLM integration
- `data/manifests/`
  - generated layer manifest files built from actual map artifacts
- `data/annotations/`
  - seed and curated site annotations
- `scripts/`
  - helper scripts for manifest building, validation, and scan command emission

## Coordinate Contract

Current shared coordinate contract is:

- XY frame:
  - `planning_world_xy_m`
  - same meter-scale planar frame already used by AirSim pose `x_val/y_val`
  - no additional rotation or scaling should be applied at the planner boundary
- altitude:
  - `planning_altitude_m`
  - positive-up scalar in meters
  - when writing to AirSim NED coordinates: `airsim_z_ned = -planning_altitude_m`
- occupancy grid indexing:
  - `occupancy[row_y, col_x]`
  - `row_y` maps to world `y`
  - `col_x` maps to world `x`
  - conversion is implemented by `astar_stack/core/grid_map.py`
- frontend raster display:
  - use lower-left world origin
  - current map visualizer uses `imshow(..., origin='lower', extent=[origin_x, x_max, origin_y, y_max])`

This contract is formalized in:

- `contracts/coordinate_contract.v1.json`

## Current Status

What exists now:

- validated city occupancy slices at `40m`, `60m`, `80m`, and `100m`
- frontend-usable occupancy preview rasters are emitted through the shared manifest
- a color-coded multi-height obstacle composite raster is available for annotation
- actual successful A* run logs that can seed example site points
- a selector UI that already operates in the same XY frame as the planner

What still needs to be collected:

- bird-view raster layers if the frontend wants more natural map imagery
- curated building polygons / building heights
- verified launch / landing / emergency points

## Recommended Workflow

1. use `profiles/city_environ_scan_profile.json`
2. run `scripts/emit_depthscan_commands.py` to generate the scan commands
3. or use the one-click launcher `run_city_multilayer_scan.ps1`
4. inspect `data/manifests/city_environ_layers.json` to choose an altitude layer
5. add human-reviewed annotations to `data/annotations/`
6. use `scripts/add_annotation_feature.py` to append points / polygons
7. have frontend output `mission_request`
8. have planner return `planning_response`
9. validate the payload before execution

## Annotation Workflow

Two seed annotation files are included:

- `data/annotations/city_environ_sites.seed.json`
  - launch / landing / handoff point seeds
- `data/annotations/city_environ_semantics.seed.json`
  - empty seed file for buildings, no-fly zones, corridors, staging areas, and other semantic features

You can append features with:

```powershell
python planning_foundation/scripts/add_annotation_feature.py `
  --annotation-file planning_foundation/data/annotations/city_environ_semantics.seed.json `
  --feature-id building_block_a `
  --feature-type building_footprint `
  --geometry polygon `
  --coords 120 80 145 80 145 110 120 110 `
  --label candidate `
  --property height_m=62 `
  --property category=\"office\"
```

Supported geometry modes:

- `point`
- `polygon`

## Interactive Annotation UI

For click-based annotation instead of manual coordinates:

```powershell
powershell -ExecutionPolicy Bypass -File .\run_city_annotation.ps1 `
  -Altitude 80 `
  -AnnotationFile planning_foundation/data/annotations/city_environ_semantics.seed.json `
  -FeatureType building_footprint `
  -GeometryMode polygon `
  -RasterStyle height_composite
```

Default interaction:

- left click: add one point / vertex
- right click: undo last vertex
- keyboard `1`: point mode
- keyboard `2`: polygon mode
- keyboard `p`: open preset template selector
- keyboard `Enter`: save feature
- keyboard `Esc`: clear draft
- keyboard `Backspace`: undo last vertex

Preset templates currently include:

- Building Footprint
- Launch Point
- Landing Point
- Emergency Landing
- No-Fly Zone
- Flight Corridor
- Slow Zone
- Staging Area

The UI overlays:

- the selected raster layer from `data/manifests/city_environ_layers.json`
- site seed annotations
- semantic annotations from the target annotation file

Annotation conventions are documented in:

- `ANNOTATION_GUIDE.md`

## Height Composite Raster

The multi-height composite raster is generated from the recommended
`40m / 60m / 80m / 100m` occupancy slices.

Generated files:

- `planning_foundation/data/derived/city_environ_height_composite.png`
- `planning_foundation/data/derived/city_environ_height_composite.meta.json`

Current color convention:

- green: obstacle top is between `40m` and `60m`
- yellow: obstacle top is between `60m` and `80m`
- orange: obstacle top is between `80m` and `100m`
- red: obstacle top is at or above `100m`
- white: free space in all current slices

This is a height-bin approximation from occupancy slices, not a true mesh height model.

## Important Notes

- The current city map does not safely support mesh extraction via `simGetMeshPositionVertexBuffers`.
- Collision-only occupancy probing is not reliable on the current city map.
- Depth-scan slice generation is the current source of truth for obstacle layers.
- Current `raster_layers` in the manifest are occupancy previews, not photo-real bird-view imagery.
- The height composite raster is useful for annotation, but it is still derived from slice occupancy rather than true mesh heights.
- The seed annotation file included here only contains a few sim-verified points, not a complete city semantic map.
- Any future LLM agent should operate on `mission_request` / `planning_response` contracts instead of writing directly to AirSim control APIs.
