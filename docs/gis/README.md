# GIS Documentation

AgriMap AI provides geospatial capabilities for agricultural land mapping and measurement.

## API

`POST /measurements/field` — accepts a GeoJSON Polygon/MultiPolygon and returns area, perimeter, and centroid.

## Internal Python geospatial service

`apps/python-ai` (FastAPI) validates GeoJSON geometries, measures area/perimeter on the WGS84 ellipsoid, and transforms coordinates between EPSG reference systems.

Run locally:

```powershell
py -3.14 -m venv apps\python-ai\.venv
Push-Location apps\python-ai
& .\.venv\Scripts\python.exe -m pip install -e ".[dev]"
& .\.venv\Scripts\python.exe -m pytest -q
Pop-Location

& .\apps\python-ai\.venv\Scripts\python.exe -m uvicorn agrimap_ai.main:app --app-dir apps\python-ai\src --host 127.0.0.1 --port 8000
```

API: `http://127.0.0.1:8000` | OpenAPI: `http://127.0.0.1:8000/docs`

## Web dashboard map

The Next.js dashboard uses MapLibre GL JS with OpenStreetMap standard street tiles (attribution required). The map starts centered on Jakarta as a navigation default.

OSM tiles are not satellite imagery and are not a production tile-hosting service; configure a separately licensed provider before production or high-volume use.

## Limitations

- GIS results are deterministic calculations, not cadastral/legal survey results
- No raster/satellite ingestion, NDVI, trained models, or recommendations in this phase
- Displayed field quotas are not enforced
- Do not expose the internal Python AI API publicly without adding authentication and authorization

## Coordinate reference systems

Default: EPSG:4326 (WGS84). Transformations between EPSG reference systems are supported by the Python service.
