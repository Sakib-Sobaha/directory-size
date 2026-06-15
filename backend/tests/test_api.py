from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint():
    client = TestClient(app)
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_partitions_endpoint():
    client = TestClient(app)
    response = client.get("/api/partitions")
    assert response.status_code == 200
    partitions = response.json()
    assert isinstance(partitions, list)
    if partitions:
        assert "mount_point" in partitions[0]
        assert "drive_type" in partitions[0]


def test_entries_endpoint_for_tmp():
    client = TestClient(app)
    response = client.get(
        "/api/entries",
        params={"path": "/tmp", "sort": "name", "order": "asc"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["path"] == "/tmp"
    assert isinstance(payload["entries"], list)
