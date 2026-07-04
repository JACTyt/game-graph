import app.config as config


def test_anthropic_key_read_from_env(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-ant-test")
    config.get_settings.cache_clear()

    settings = config.get_settings()

    assert settings.anthropic_api_key == "sk-ant-test"


def test_anthropic_key_defaults_to_empty(monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    config.get_settings.cache_clear()

    settings = config.get_settings()

    assert settings.anthropic_api_key == ""
