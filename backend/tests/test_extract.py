from types import SimpleNamespace

from app.ai.extract import extract_intent
from app.ai.intent import Operation, QueryIntent


class FakeMessages:
    def __init__(self, intent):
        self._intent = intent
        self.last_kwargs = None

    def parse(self, **kwargs):
        self.last_kwargs = kwargs
        return SimpleNamespace(parsed_output=self._intent)


class FakeClient:
    def __init__(self, intent):
        self.messages = FakeMessages(intent)


def test_extract_intent_returns_parsed_output():
    expected = QueryIntent(operation=Operation.NEIGHBORS_OF, entities=["game:doom"])
    client = FakeClient(expected)

    result = extract_intent("show me games connected to DOOM", client=client)

    assert result is expected


def test_extract_intent_uses_opus_model_and_question():
    client = FakeClient(QueryIntent(operation=Operation.UNSUPPORTED))

    extract_intent("anything", client=client)

    kwargs = client.messages.last_kwargs
    assert kwargs["model"] == "claude-opus-4-8"
    # the user's question must be in the messages payload
    serialized = str(kwargs["messages"])
    assert "anything" in serialized
