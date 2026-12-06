# AquaSentinel — ESP32 Firmware Integration Guide

This directory documents the hardware-to-backend integration contract for an **ESP32** microcontroller coupled to a **piezoelectric vibration sensor** (e.g., conditioned via voltage divider / op-amp bias stage into an ESP32 ADC channel).

> **Engineering Constraints**
> - Do **not** label raw ADC counts (`0–4095` on 12-bit ESP32 ADC) or uncalibrated voltages as physical velocity (`mm/s`). Always transmit `"signal_unit": "raw_adc_counts"` and `"is_calibrated": false` unless the sensor chain has been experimentally calibrated against a reference accelerometer/vibrometer.
> - Synchronize the ESP32 RTC via NTP before sending timestamps, or ensure UTC ISO-8601 timestamps are accurate within ±10 minutes of server time.

---

## 1. REST Ingestion Endpoint

- **Method & Path:** `POST /api/readings`
- **Content-Type:** `application/json`
- **Optional Auth Header:** `X-Device-API-Key: <DEVICE_INGEST_API_KEY>` (required only if configured in `backend/.env`)

### Example JSON Payload

```json
{
  "device_id": "AS-001",
  "pipeline_id": "PIPE-001",
  "timestamp": "2026-12-06T12:00:00Z",
  "sampling_rate": 1000,
  "sample_count": 256,
  "signal_unit": "raw_adc_counts",
  "is_calibrated": false,
  "firmware_version": "esp32-piezo-v1.0",
  "samples": [2048.0, 2051.0, 2044.0, 2049.0]
}
```

### Validation Rules Enforced by FastAPI

1. `samples` must be a non-empty array (1 to 16,384 finite numeric values; `NaN`/`Inf` rejected with `422`).
2. `sampling_rate` must be between `10` and `100000` Hz.
3. If `sample_count` is provided, it must match `len(samples)`.
4. `timestamp` must be valid ISO-8601 and not more than 10 minutes in the future.
5. Duplicate `(device_id, timestamp)` batches return `409 Conflict`.
6. Minimum `64` samples (configurable via `MIN_FFT_SAMPLES`) are required for FFT frequency-domain analysis; shorter batches are stored and flagged `UNCERTAIN`.

---

## 2. Illustrative Arduino IDE (C++) Sketch Structure

> Adapt pin numbers, Wi-Fi credentials, and sampling timer intervals to your physical circuit.

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <time.h>

const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
const char* API_URL   = "http://<BACKEND_HOST>:8000/api/readings";

const int PIEZO_ADC_PIN = 34;       // ADC1 channel (safe while Wi-Fi is active)
const int SAMPLING_RATE_HZ = 1000;  // 1 ms period
const int BATCH_SIZE = 256;

int samples[BATCH_SIZE];

String getIsoTimestampUtc() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo)) {
    return "";
  }
  char buf[32];
  strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
  return String(buf);
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12); // 0..4095 raw ADC counts

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
  }
  configTime(0, 0, "pool.ntp.org", "time.nist.gov");
}

void loop() {
  const unsigned long intervalUs = 1000000UL / SAMPLING_RATE_HZ;
  for (int i = 0; i < BATCH_SIZE; i++) {
    unsigned long startUs = micros();
    samples[i] = analogRead(PIEZO_ADC_PIN);
    while (micros() - startUs < intervalUs) {
      // Wait for exact sample period (use hardware timer / I2S ADC for higher rates)
    }
  }

  String ts = getIsoTimestampUtc();
  if (ts.length() == 0 || WiFi.status() != WL_CONNECTED) {
    delay(1000);
    return;
  }

  String json = "{";
  json += "\"device_id\":\"AS-001\",";
  json += "\"pipeline_id\":\"PIPE-001\",";
  json += "\"timestamp\":\"" + ts + "\",";
  json += "\"sampling_rate\":" + String(SAMPLING_RATE_HZ) + ",";
  json += "\"sample_count\":" + String(BATCH_SIZE) + ",";
  json += "\"signal_unit\":\"raw_adc_counts\",";
  json += "\"is_calibrated\":false,";
  json += "\"samples\":[";
  for (int i = 0; i < BATCH_SIZE; i++) {
    json += String(samples[i]);
    if (i < BATCH_SIZE - 1) json += ",";
  }
  json += "]}";

  HTTPClient http;
  http.begin(API_URL);
  http.addHeader("Content-Type", "application/json");
  int code = http.POST(json);
  Serial.printf("POST /api/readings -> HTTP %d\n", code);
  http.end();

  delay(2000);
}
```
