import math
import numpy as np
import pytest

from app.signal_processing import (
    BaselineStats,
    SignalProcessingConfig,
    analyze_signal_batch,
)


def _sine_wave(freq_hz: float, amplitude: float, sr: int = 1000, n: int = 256, offset: float = 2048.0):
    t = np.arange(n) / sr
    return (offset + amplitude * np.sin(2.0 * np.pi * freq_hz * t)).tolist()


def test_fft_dominant_frequency_and_time_features():
    samples = _sine_wave(freq_hz=150.0, amplitude=20.0, sr=1000, n=512, offset=100.0)
    cfg = SignalProcessingConfig(enable_signal_filter=False, min_fft_samples=64)
    res = analyze_signal_batch(samples, sampling_rate=1000, config=cfg, baseline=None)

    assert res["classification"] == "UNCERTAIN"  # No baseline yet
    assert abs(res["features"]["mean"] - 100.0) < 0.5
    assert res["features"]["rms"] > 10.0
    assert res["features"]["dominant_frequency_hz"] is not None
    assert abs(res["features"]["dominant_frequency_hz"] - 150.0) < 3.0
    assert len(res["fft_spectrum"]) > 0


def test_insufficient_samples_yields_uncertain():
    samples = _sine_wave(freq_hz=120.0, amplitude=10.0, sr=1000, n=32)
    cfg = SignalProcessingConfig(min_fft_samples=64)
    baseline = BaselineStats(
        baseline_rms=7.0,
        baseline_std=7.0,
        baseline_peak=10.0,
        baseline_peak_to_peak=20.0,
        baseline_dominant_freq_hz=120.0,
        baseline_spectral_centroid_hz=120.0,
        rms_std_spread=0.5,
    )
    res = analyze_signal_batch(samples, sampling_rate=1000, config=cfg, baseline=baseline)

    assert res["classification"] == "UNCERTAIN"
    assert res["fft_spectrum"] == []
    assert "insufficient" in res["anomaly_explanation"].lower()


def test_normal_and_suspicious_baseline_comparison():
    cfg = SignalProcessingConfig(
        min_fft_samples=64,
        rms_suspicious_ratio=2.2,
        peak_suspicious_ratio=2.5,
        zscore_suspicious_threshold=3.0,
        spectral_shift_hz_threshold=45.0,
        enable_signal_filter=True,
        highpass_cutoff_hz=15.0,
    )
    normal_samples = _sine_wave(freq_hz=120.0, amplitude=15.0, sr=1000, n=256)
    seed = analyze_signal_batch(normal_samples, sampling_rate=1000, config=cfg, baseline=None)

    baseline = BaselineStats(
        baseline_rms=seed["features"]["rms"],
        baseline_std=seed["features"]["std_dev"],
        baseline_peak=seed["features"]["peak_amplitude"],
        baseline_peak_to_peak=seed["features"]["peak_to_peak"],
        baseline_dominant_freq_hz=seed["features"]["dominant_frequency_hz"],
        baseline_spectral_centroid_hz=seed["features"]["spectral_centroid_hz"],
        rms_std_spread=max(0.5, seed["features"]["rms"] * 0.05),
    )

    normal_res = analyze_signal_batch(normal_samples, sampling_rate=1000, config=cfg, baseline=baseline)
    assert normal_res["classification"] == "NORMAL"

    suspicious_samples = _sine_wave(freq_hz=320.0, amplitude=65.0, sr=1000, n=256)
    suspicious_res = analyze_signal_batch(suspicious_samples, sampling_rate=1000, config=cfg, baseline=baseline)
    assert suspicious_res["classification"] == "SUSPICIOUS"
    assert len(suspicious_res["baseline_comparison"]["triggered_rules"]) >= 2
    assert "do not confirm a leak" in suspicious_res["anomaly_explanation"].lower()


def test_invalid_samples_rejected():
    cfg = SignalProcessingConfig()
    with pytest.raises(ValueError):
        analyze_signal_batch([], sampling_rate=1000, config=cfg)
    with pytest.raises(ValueError):
        analyze_signal_batch([1.0, math.nan, 2.0], sampling_rate=1000, config=cfg)
    with pytest.raises(ValueError):
        analyze_signal_batch([1.0, 2.0], sampling_rate=0, config=cfg)
