from ai_platform.services.satellite import SatelliteAIService


def test_ndvi():
    s = SatelliteAIService()
    assert abs(s.ndvi(0.1, 0.5) - 0.6666666667) < 1e-6
