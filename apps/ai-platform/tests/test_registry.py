from ai_platform.registry.models import ModelRegistry, ModelStatus, ModelVersion


def test_lifecycle():
    reg = ModelRegistry()
    reg.register(ModelVersion(model_id="m1", version="1.0"))
    assert not reg.transition("m1", "1.0", ModelStatus.DEPLOYED)  # not approved
    assert reg.transition("m1", "1.0", ModelStatus.VALIDATING)
    assert reg.transition("m1", "1.0", ModelStatus.APPROVED)
    assert reg.transition("m1", "1.0", ModelStatus.DEPLOYED)
    assert reg.latest_deployed("m1").version == "1.0"


def test_rollback():
    reg = ModelRegistry()
    reg.register(ModelVersion(model_id="m1", version="1.0"))
    reg.register(ModelVersion(model_id="m1", version="2.0"))
    reg.transition("m1", "1.0", ModelStatus.VALIDATING)
    reg.transition("m1", "1.0", ModelStatus.APPROVED)
    reg.transition("m1", "1.0", ModelStatus.DEPLOYED)
    reg.transition("m1", "2.0", ModelStatus.VALIDATING)
    reg.transition("m1", "2.0", ModelStatus.APPROVED)
    reg.transition("m1", "2.0", ModelStatus.DEPLOYED)
    assert reg.rollback("m1", "1.0")
    assert reg.latest_deployed("m1").version == "1.0"
