from math import isfinite
import re
from typing import Any

from pyproj import CRS, Geod, Transformer
from pyproj.exceptions import CRSError
from shapely import get_coordinates, orient_polygons
from shapely.geometry import shape
from shapely.geometry.base import BaseGeometry
from shapely.validation import explain_validity

GEOD = Geod(ellps="WGS84")
EPSG_PATTERN = re.compile(r"^EPSG:\d{1,5}$")


class GeometryValidationError(ValueError):
    """Raised when a GeoJSON geometry cannot be safely processed."""


def parse_polygon(geojson: dict[str, Any]) -> BaseGeometry:
    if not isinstance(geojson, dict):
        raise GeometryValidationError("A GeoJSON geometry object is required.")

    try:
        geometry = shape(geojson)
    except (TypeError, ValueError) as error:
        raise GeometryValidationError(f"Invalid GeoJSON geometry: {error}") from error

    if geometry.geom_type not in {"Polygon", "MultiPolygon"}:
        raise GeometryValidationError("Only Polygon and MultiPolygon geometries are supported.")
    if geometry.is_empty:
        raise GeometryValidationError("The polygon geometry cannot be empty.")

    coordinates = get_coordinates(geometry)
    if coordinates.shape[1] != 2:
        raise GeometryValidationError("Polygon vertices must be two-dimensional longitude/latitude pairs.")
    if not all(isfinite(float(value)) for point in coordinates for value in point):
        raise GeometryValidationError("Polygon coordinates must be finite numbers.")
    if (
        (coordinates[:, 0] < -180).any()
        or (coordinates[:, 0] > 180).any()
        or (coordinates[:, 1] < -90).any()
        or (coordinates[:, 1] > 90).any()
    ):
        raise GeometryValidationError("Coordinates must be within WGS84 longitude/latitude bounds.")
    if not geometry.is_valid:
        raise GeometryValidationError(f"Invalid polygon topology: {explain_validity(geometry)}")

    return geometry


def validate_polygon(geojson: dict[str, Any]) -> dict[str, Any]:
    geometry = parse_polygon(geojson)
    return {
        "valid": True,
        "geometryType": geometry.geom_type,
        "vertexCount": len(get_coordinates(geometry)),
        "crs": "EPSG:4326",
    }


def measure_polygon(geojson: dict[str, Any]) -> dict[str, Any]:
    geometry = parse_polygon(geojson)
    oriented_geometry = orient_polygons(geometry, exterior_cw=False)
    signed_area, perimeter = GEOD.geometry_area_perimeter(oriented_geometry)
    centroid = geometry.centroid

    return {
        "valid": True,
        "geometryType": geometry.geom_type,
        "areaSqMeters": abs(signed_area),
        "areaHectares": abs(signed_area) / 10_000,
        "perimeterMeters": perimeter,
        "centroid": {"longitude": centroid.x, "latitude": centroid.y},
        "crs": "EPSG:4326",
        "method": "WGS84 ellipsoidal geodesic area and perimeter",
    }


def transform_coordinate(
    coordinates: tuple[float, float],
    source_crs: str,
    target_crs: str,
) -> dict[str, Any]:
    if not EPSG_PATTERN.fullmatch(source_crs) or not EPSG_PATTERN.fullmatch(target_crs):
        raise ValueError("Coordinate reference systems must use an EPSG:<code> identifier.")

    try:
        source = CRS.from_user_input(source_crs)
        target = CRS.from_user_input(target_crs)
        transformer = Transformer.from_crs(source, target, always_xy=True)
        x, y = transformer.transform(*coordinates, errcheck=True)
    except (CRSError, ValueError) as error:
        raise ValueError(f"Coordinate transformation failed: {error}") from error

    if not isfinite(x) or not isfinite(y):
        raise ValueError("Coordinate transformation produced a non-finite result.")

    return {
        "coordinates": [x, y],
        "sourceCrs": source.to_string(),
        "targetCrs": target.to_string(),
    }
