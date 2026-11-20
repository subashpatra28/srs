from app.services.device_auth import hash_device_api_key, valid_device_api_key


def test_device_api_key_requires_both_values():
    assert not valid_device_api_key(None, "key")
    assert not valid_device_api_key("key", None)


def test_device_api_key_matches_exactly():
    assert valid_device_api_key("device-secret", "device-secret")
    assert not valid_device_api_key("device-secret", "device-secret-extra")


def test_hashed_device_api_key_does_not_store_plaintext():
    hashed = hash_device_api_key("device-secret")
    assert hashed != "device-secret"
    assert valid_device_api_key(None, "device-secret", hashed)
    assert not valid_device_api_key(None, "wrong", hashed)
