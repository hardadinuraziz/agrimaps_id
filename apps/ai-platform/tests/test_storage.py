from ai_platform.storage.paths import tenant_path


def test_tenant_path():
    assert tenant_path("org1", "inputs", "a.png") == "tenants/org1/inputs/a.png"
