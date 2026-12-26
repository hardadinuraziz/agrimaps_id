from ai_platform.services.geospatial import GeospatialAIService


def test_geospatial_measure():
    svc = GeospatialAIService.__new__(GeospatialAIService)
    res = svc.measure({"type": "Polygon"})
    assert res["valid"] is True
