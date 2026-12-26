from ai_platform.services.model_adapter import MockAdapter, OpenAICompatibleAdapter


def test_mock_adapter():
    a = MockAdapter()
    r = a.infer("hello world", "m1")
    assert r.provider == "mock"
    assert "hello" in r.text


def test_unconfigured_adapter():
    a = OpenAICompatibleAdapter(base_url="", api_key="")
    assert not a.is_configured()
