import asyncio

from httpx import ASGITransport, AsyncClient

from agrimap_ai.main import app


def request(method: str, url: str, **kwargs: object):
    async def send():
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            return await client.request(method, url, **kwargs)

    return asyncio.run(send())


SQUARE_AT_EQUATOR = {
    "type": "Polygon",
    "coordinates": [[[0, 0], [0.001, 0], [0.001, 0.001], [0, 0.001], [0, 0]]],
}


def test_health_reports_deterministic_service() -> None:
    response = request("GET", "/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "agrimap-ai-geospatial",
        "mode": "deterministic",
    }


def test_validates_polygon_and_multipolygon() -> None:
    polygon = request("POST", "/v1/geometry/validate", json={"geometry": SQUARE_AT_EQUATOR})
    multipolygon = request(
        "POST",
        "/v1/geometry/validate",
        json={
            "geometry": {
                "type": "MultiPolygon",
                "coordinates": [[SQUARE_AT_EQUATOR["coordinates"][0]]],
            }
        },
    )

    assert polygon.status_code == 200
    assert polygon.json() == {
        "valid": True,
        "geometryType": "Polygon",
        "vertexCount": 5,
        "crs": "EPSG:4326",
    }
    assert multipolygon.status_code == 200
    assert multipolygon.json()["geometryType"] == "MultiPolygon"


def test_rejects_self_intersecting_and_out_of_bounds_polygons() -> None:
    invalid_geometries = [
        {
            "type": "Polygon",
            "coordinates": [[[0, 0], [1, 1], [1, 0], [0, 1], [0, 0]]],
        },
        {
            "type": "Polygon",
            "coordinates": [[[181, 0], [1, 0], [1, 1], [181, 0]]],
        },
        {"type": "Point", "coordinates": [0, 0]},
    ]

    for geometry in invalid_geometries:
        response = request("POST", "/v1/geometry/validate", json={"geometry": geometry})
        assert response.status_code == 422


def test_measures_known_reference_polygon_geodesically() -> None:
    response = request(
        "POST",
        "/v1/geometry/measure",
        json={"geometry": SQUARE_AT_EQUATOR},
    )

    assert response.status_code == 200
    result = response.json()
    assert abs(result["areaSqMeters"] - 12_308.78) < 1
    assert abs(result["areaHectares"] - 1.230878) < 0.0001
    assert 443.7 < result["perimeterMeters"] < 444.0
    assert result["crs"] == "EPSG:4326"
    assert result["method"] == "WGS84 ellipsoidal geodesic area and perimeter"


def test_area_is_independent_of_exterior_ring_orientation() -> None:
    reversed_ring = {
        "type": "Polygon",
        "coordinates": [list(reversed(SQUARE_AT_EQUATOR["coordinates"][0]))],
    }

    forward = request(
        "POST",
        "/v1/geometry/measure",
        json={"geometry": SQUARE_AT_EQUATOR},
    ).json()
    reversed_result = request(
        "POST",
        "/v1/geometry/measure",
        json={"geometry": reversed_ring},
    ).json()

    assert abs(forward["areaSqMeters"] - reversed_result["areaSqMeters"]) < 0.001


def test_transforms_wgs84_origin_to_web_mercator() -> None:
    response = request(
        "POST",
        "/v1/coordinates/transform",
        json={
            "coordinates": [0, 0],
            "source_crs": "EPSG:4326",
            "target_crs": "EPSG:3857",
        },
    )

    assert response.status_code == 200
    assert response.json()["coordinates"] == [0, 0]
    assert response.json()["sourceCrs"] == "EPSG:4326"
    assert response.json()["targetCrs"] == "EPSG:3857"


def test_rejects_unknown_crs() -> None:
    response = request(
        "POST",
        "/v1/coordinates/transform",
        json={
            "coordinates": [0, 0],
            "source_crs": "EPSG:99999",
            "target_crs": "EPSG:3857",
        },
    )

    assert response.status_code == 422
