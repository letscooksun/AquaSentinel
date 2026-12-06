from datetime import datetime, timedelta, timezone
import numpy as np


def _make_batch(freq_hz: float, amplitude: float, n: int = 256, sr: int = 1000):
    t = np.arange(n) / sr
    return [round(float(2048.0 + amplitude * np.sin(2 * np.pi * freq_hz * x)), 3) for x in t]


def test_health_endpoint(test_client):
    res = test_client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["data_source_mode"] in ("hardware", "demo")


def test_sensor_registration_and_retrieval(test_client):
    payload = {
        "device_id": "AS-101",
        "name": "Vault 1 Piezo",
        "pipeline_id": "PIPE-101",
        "sampling_rate_hz": 1000,
        "signal_unit": "raw_adc_counts",
        "is_calibrated": False,
        "data_source": "hardware",
    }
    res = test_client.post("/api/sensors/register", json=payload)
    assert res.status_code == 201
    created = res.json()
    assert created["device_id"] == "AS-101"
    assert created["is_online"] is False  # No readings received yet!

    list_res = test_client.get("/api/sensors?data_source=hardware")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    detail_res = test_client.get("/api/sensors/AS-101")
    assert detail_res.status_code == 200
    assert detail_res.json()["pipeline_id"] == "PIPE-101"


def test_reading_ingestion_baseline_alert_and_history(test_client):
    test_client.post(
        "/api/sensors/register",
        json={
            "device_id": "AS-001",
            "name": "Main Piezo",
            "pipeline_id": "PIPE-001",
            "sampling_rate_hz": 1000,
            "data_source": "hardware",
        },
    )

    ts1 = (datetime.now(timezone.utc) - timedelta(seconds=20)).isoformat()
    normal_samples = _make_batch(freq_hz=110.0, amplitude=12.0, n=256)

    # First reading without baseline -> UNCERTAIN
    r1 = test_client.post(
        "/api/readings",
        json={
            "device_id": "AS-001",
            "pipeline_id": "PIPE-001",
            "timestamp": ts1,
            "sampling_rate": 1000,
            "samples": normal_samples,
        },
    )
    assert r1.status_code == 201
    assert r1.json()["reading"]["classification"] == "UNCERTAIN"
    assert r1.json()["reading"]["signal_unit"] == "raw_adc_counts"
    assert r1.json()["reading"]["is_calibrated"] is False

    # Sensor should now be online because last_seen_at was updated
    sensor_state = test_client.get("/api/sensors/AS-001").json()
    assert sensor_state["is_online"] is True

    # Capture normal baseline
    cap = test_client.post(
        "/api/baselines/AS-001/capture",
        json={"data_source": "hardware"},
    )
    assert cap.status_code == 200
    assert cap.json()["baseline_rms"] > 0

    base_res = test_client.get("/api/baselines/AS-001?data_source=hardware")
    assert base_res.status_code == 200

    # Second normal reading -> NORMAL
    ts2 = (datetime.now(timezone.utc) - timedelta(seconds=10)).isoformat()
    r2 = test_client.post(
        "/api/readings",
        json={
            "device_id": "AS-001",
            "pipeline_id": "PIPE-001",
            "timestamp": ts2,
            "sampling_rate": 1000,
            "samples": normal_samples,
        },
    )
    assert r2.status_code == 201
    assert r2.json()["reading"]["classification"] == "NORMAL"
    assert r2.json()["alert"] is None

    # Suspicious reading -> SUSPICIOUS + Alert created
    ts3 = datetime.now(timezone.utc).isoformat()
    anomaly_samples = _make_batch(freq_hz=330.0, amplitude=55.0, n=256)
    r3 = test_client.post(
        "/api/readings",
        json={
            "device_id": "AS-001",
            "pipeline_id": "PIPE-001",
            "timestamp": ts3,
            "sampling_rate": 1000,
            "samples": anomaly_samples,
        },
    )
    assert r3.status_code == 201
    assert r3.json()["reading"]["classification"] == "SUSPICIOUS"
    alert = r3.json()["alert"]
    assert alert is not None
    assert alert["investigation_status"] == "Suspicious"

    # Acknowledge & resolve alert
    ack = test_client.patch(
        f"/api/alerts/{alert['id']}",
        json={
            "investigation_status": "Resolved after investigation",
            "investigation_notes": "Transient valve water hammer inspected on site.",
            "acknowledged": True,
        },
    )
    assert ack.status_code == 200
    assert ack.json()["investigation_status"] == "Resolved after investigation"

    # Historical retrieval & latest & analysis & pipelines
    hist = test_client.get("/api/readings?device_id=AS-001&data_source=hardware")
    assert hist.status_code == 200
    assert len(hist.json()) == 3

    latest = test_client.get("/api/readings/latest/AS-001?data_source=hardware")
    assert latest.status_code == 200
    assert latest.json()["classification"] == "SUSPICIOUS"

    analysis = test_client.get("/api/analysis/AS-001?window=24h&data_source=hardware")
    assert analysis.status_code == 200
    assert analysis.json()["reading_count"] == 3

    pipelines = test_client.get("/api/pipelines?data_source=hardware")
    assert pipelines.status_code == 200
    assert len(pipelines.json()) == 1


def test_invalid_payloads_and_duplicate_timestamp_rejected(test_client):
    ts = datetime.now(timezone.utc).isoformat()

    # Empty samples
    bad1 = test_client.post(
        "/api/readings",
        json={
            "device_id": "AS-ERR",
            "pipeline_id": "PIPE-ERR",
            "timestamp": ts,
            "sampling_rate": 1000,
            "samples": [],
        },
    )
    assert bad1.status_code == 422

    # Mismatched sample_count
    bad2 = test_client.post(
        "/api/readings",
        json={
            "device_id": "AS-ERR",
            "pipeline_id": "PIPE-ERR",
            "timestamp": ts,
            "sampling_rate": 1000,
            "sample_count": 10,
            "samples": [1.0, 2.0, 3.0],
        },
    )
    assert bad2.status_code == 422

    # Duplicate timestamp rejected with 409
    valid_payload = {
        "device_id": "AS-DUP",
        "pipeline_id": "PIPE-DUP",
        "timestamp": ts,
        "sampling_rate": 1000,
        "samples": _make_batch(100.0, 10.0, n=128),
    }
    first = test_client.post("/api/readings", json=valid_payload)
    assert first.status_code == 201
    dup = test_client.post("/api/readings", json=valid_payload)
    assert dup.status_code == 409


def test_demo_isolation_and_websocket_broadcast(test_client):
    # Connect WebSocket client and verify live broadcast on POST /api/readings
    with test_client.websocket_connect("/ws/monitoring") as ws:
        hello = ws.receive_json()
        assert hello["event"] == "connected"

        ts = datetime.now(timezone.utc).isoformat()
        test_client.post(
            "/api/readings",
            json={
                "device_id": "AS-WS-1",
                "pipeline_id": "PIPE-WS-1",
                "timestamp": ts,
                "sampling_rate": 1000,
                "samples": _make_batch(140.0, 14.0, n=128),
            },
        )
        msg = ws.receive_json()
        assert msg["event"] == "reading_processed"
        assert msg["data"]["device_id"] == "AS-WS-1"
        assert msg["data"]["data_source"] == "hardware"

    # Trigger demo batch and verify strict separation from hardware
    demo_res = test_client.post("/api/demo/simulate-batch", json={"scenario": "suspicious"})
    assert demo_res.status_code == 200
    assert demo_res.json()["data_source"] == "demo"

    hw_sensors = test_client.get("/api/sensors?data_source=hardware").json()
    demo_sensors = test_client.get("/api/sensors?data_source=demo").json()
    assert all(s["data_source"] == "hardware" for s in hw_sensors)
    assert all(s["data_source"] == "demo" for s in demo_sensors)
    assert len(demo_sensors) == 1

    clear_res = test_client.delete("/api/demo/clear")
    assert clear_res.status_code == 200
    assert test_client.get("/api/sensors?data_source=demo").json() == []
