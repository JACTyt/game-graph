from app.ai.intent import Operation, QueryIntent


def test_intent_defaults():
    intent = QueryIntent(operation=Operation.NEIGHBORS_OF, entities=["game:doom"])
    assert intent.operation is Operation.NEIGHBORS_OF
    assert intent.entities == ["game:doom"]
    assert intent.genre is None
    assert intent.country is None
    assert intent.node_types == []


def test_unsupported_is_valid_operation():
    intent = QueryIntent(operation=Operation.UNSUPPORTED)
    assert intent.operation is Operation.UNSUPPORTED
