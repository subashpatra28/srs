from app.api.endpoints.documents import _matches_file_signature


def test_document_signature_matches_declared_type():
    assert _matches_file_signature("application/pdf", b"%PDF-1.7\nbody")
    assert _matches_file_signature("image/png", b"\x89PNG\r\n\x1a\nbody")
    assert _matches_file_signature("image/jpeg", b"\xff\xd8\xff\xe0body")


def test_document_signature_rejects_mismatched_content():
    assert not _matches_file_signature("application/pdf", b"not a pdf")
    assert not _matches_file_signature("image/png", b"%PDF-1.7")
