## Frontend Sync Package

This folder is the team sync package for the AI-enabled UAV navigation frontend work.

### Included

- `frontend_app/`: the Vite + React frontend project
- handoff / brief / prompt documents
- `city_environ_poi_catalog.v1.json`: current formal POI catalog
- `ChatGPT Image city.png`: current task-view background source image
- `demo_data_bundle_20260327.zip`: optional local demo data bundle for richer replay state

### What Teammates Can Do Immediately

1. Open `uav_frontend_workspace/frontend_app`
2. Run:

```powershell
npm install
npm run dev
```

The app will still run even if the local demo data is missing. In that case it falls back to the built-in reserved/mock presentation state.

### Optional Demo Data Bundle

If teammates want the current local replay state to look closer to the original machine:

1. Extract `demo_data_bundle_20260327.zip` at the **repository root**
2. Keep the folder structure unchanged

After extraction, the repository root should contain:

```text
A_No_CNN 150K/
UAV_Navigation_DRL_AirSim/
uav_frontend_workspace/
```

This matches the relative paths expected by:

- `frontend_app/scripts/generate-local-demo-snapshot.mjs`

### Important Boundaries

- This sync package is for frontend progress sharing
- It does **not** include training code changes, checkpoints, or UE environment binaries
- `Hybrid` remains placeholder-only
- Real AI API / voice API integration is not bundled here

