from dataclasses import dataclass
from typing import Any
import numpy as np
import pandas as pd
from scipy.signal import butter, sosfiltfilt


@dataclass
class SignalProcessingConfig:
    min_fft_samples: int = 64
    rms_suspicious_ratio: float = 2.2
    peak_suspicious_ratio: float = 2.5
    zscore_suspicious_threshold: float = 3.0
    spectral_shift_hz_threshold: float = 45.0
    enable_signal_filter: bool = True
    highpass_cutoff_hz: float = 15.0


@dataclass
class BaselineStats:
    baseline_rms: float
    baseline_std: float
    baseline_peak: float
    baseline_peak_to_peak: float
    baseline_dominant_freq_hz: float | None
    baseline_spectral_centroid_hz: float | None
    rms_std_spread: float


def _apply_highpass_filter(
    centered: np.ndarray,
    sampling_rate: int,
    cutoff_hz: float,
) -> tuple[np.ndarray, str | None]:
    nyquist = sampling_rate / 2.0
    if len(centered) < 18 or cutoff_hz <= 0 or cutoff_hz >= nyquist * 0.9:
        return centered, None

    normalized_cutoff = cutoff_hz / nyquist
    sos = butter(N=2, Wn=normalized_cutoff, btype="highpass", output="sos")
    filtered = sosfiltfilt(sos, centered)
    return filtered, f"2nd-order Butterworth high-pass @ {cutoff_hz:.1f} Hz"


def _compute_fft_spectrum(
    signal_arr: np.ndarray,
    sampling_rate: int,
    max_bins: int = 128,
) -> tuple[list[dict[str, float]], float | None, float | None, dict[str, float]]:
    n = len(signal_arr)
    window = np.hanning(n)
    window_sum = float(np.sum(window))
    if window_sum <= 0:
        window_sum = float(n)

    windowed = signal_arr * window
    fft_vals = np.fft.rfft(windowed)
    freqs = np.fft.rfftfreq(n, d=1.0 / sampling_rate)

    # Single-sided amplitude spectrum
    magnitudes = (2.0 / window_sum) * np.abs(fft_vals)
    if len(magnitudes) > 0:
        magnitudes[0] = np.abs(fft_vals[0]) / window_sum

    # Ignore DC (index 0) when computing dominant frequency & spectral centroid
    if len(freqs) > 1:
        ac_freqs = freqs[1:]
        ac_mags = magnitudes[1:]
    else:
        ac_freqs = freqs
        ac_mags = magnitudes

    mag_sum = float(np.sum(ac_mags))
    if len(ac_mags) > 0 and mag_sum > 0:
        dom_idx = int(np.argmax(ac_mags))
        dominant_freq_hz = float(ac_freqs[dom_idx])
        spectral_centroid_hz = float(np.sum(ac_freqs * ac_mags) / mag_sum)
    else:
        dominant_freq_hz = None
        spectral_centroid_hz = None

    # Frequency band distribution using Pandas
    df = pd.DataFrame({"freq_hz": ac_freqs, "magnitude": ac_mags})
    total_energy = float((df["magnitude"] ** 2).sum()) if not df.empty else 0.0
    if total_energy > 0:
        low_pct = float(
            (df.loc[df["freq_hz"] < 100.0, "magnitude"] ** 2).sum() / total_energy * 100.0
        )
        mid_pct = float(
            (
                df.loc[(df["freq_hz"] >= 100.0) & (df["freq_hz"] < 350.0), "magnitude"]
                ** 2
            ).sum()
            / total_energy
            * 100.0
        )
        high_pct = float(
            (df.loc[df["freq_hz"] >= 350.0, "magnitude"] ** 2).sum() / total_energy * 100.0
        )
    else:
        low_pct = mid_pct = high_pct = 0.0

    band_distribution = {
        "low_lt_100hz_pct": round(low_pct, 2),
        "mid_100_350hz_pct": round(mid_pct, 2),
        "high_gte_350hz_pct": round(high_pct, 2),
    }

    # Downsample spectrum evenly if exceeding max_bins while preserving peaks
    spectrum_rows = []
    if len(ac_freqs) <= max_bins:
        for f, m in zip(ac_freqs, ac_mags):
            spectrum_rows.append(
                {"freq_hz": round(float(f), 3), "magnitude": round(float(m), 6)}
            )
    else:
        step = len(ac_freqs) / max_bins
        for i in range(max_bins):
            start = int(i * step)
            end = max(start + 1, int((i + 1) * step))
            chunk_mags = ac_mags[start:end]
            local_max = int(np.argmax(chunk_mags))
            idx = start + local_max
            spectrum_rows.append(
                {
                    "freq_hz": round(float(ac_freqs[idx]), 3),
                    "magnitude": round(float(ac_mags[idx]), 6),
                }
            )

    return spectrum_rows, dominant_freq_hz, spectral_centroid_hz, band_distribution


def analyze_signal_batch(
    samples: list[float],
    sampling_rate: int,
    config: SignalProcessingConfig,
    baseline: BaselineStats | None = None,
) -> dict[str, Any]:
    raw_arr = np.asarray(samples, dtype=np.float64)
    if raw_arr.ndim != 1 or raw_arr.size == 0:
        raise ValueError("Sample batch must be a non-empty 1D numeric sequence.")
    if not np.all(np.isfinite(raw_arr)):
        raise ValueError("Sample batch contains NaN or infinite values.")
    if sampling_rate <= 0:
        raise ValueError("Sampling rate must be positive.")

    raw_mean = float(np.mean(raw_arr))
    raw_peak_to_peak = float(np.max(raw_arr) - np.min(raw_arr))
    centered = raw_arr - raw_mean

    filter_applied = None
    processed = centered
    if config.enable_signal_filter:
        processed, filter_applied = _apply_highpass_filter(
            centered, sampling_rate, config.highpass_cutoff_hz
        )

    rms = float(np.sqrt(np.mean(processed ** 2)))
    std_dev = float(np.std(processed))
    peak_amplitude = float(np.max(np.abs(processed)))

    insufficient_fft = len(processed) < config.min_fft_samples
    if insufficient_fft:
        fft_spectrum: list[dict[str, float]] = []
        dominant_freq_hz = None
        spectral_centroid_hz = None
        band_distribution = {
            "low_lt_100hz_pct": 0.0,
            "mid_100_350hz_pct": 0.0,
            "high_gte_350hz_pct": 0.0,
        }
    else:
        (
            fft_spectrum,
            dominant_freq_hz,
            spectral_centroid_hz,
            band_distribution,
        ) = _compute_fft_spectrum(processed, sampling_rate)

    features = {
        "mean": round(raw_mean, 6),
        "rms": round(rms, 6),
        "std_dev": round(std_dev, 6),
        "peak_amplitude": round(peak_amplitude, 6),
        "peak_to_peak": round(raw_peak_to_peak, 6),
        "dominant_frequency_hz": (
            round(dominant_freq_hz, 3) if dominant_freq_hz is not None else None
        ),
        "spectral_centroid_hz": (
            round(spectral_centroid_hz, 3) if spectral_centroid_hz is not None else None
        ),
        "frequency_distribution": band_distribution,
    }

    # Baseline comparison & explainable classification
    baseline_comparison: dict[str, Any] = {
        "has_baseline": baseline is not None,
        "rms_ratio": None,
        "peak_ratio": None,
        "rms_zscore": None,
        "dominant_freq_shift_hz": None,
        "triggered_rules": [],
    }

    if insufficient_fft:
        classification = "UNCERTAIN"
        explanation = (
            f"Sample batch has {len(processed)} samples, below the configured minimum "
            f"FFT window ({config.min_fft_samples} samples). Available data is insufficient "
            "for reliable spectral and baseline evaluation."
        )
        observed_anomaly = "Insufficient sample window"
        severity = "low"
    elif baseline is None:
        classification = "UNCERTAIN"
        explanation = (
            "No normal operating baseline profile is established for this device yet. "
            "Capture or establish a baseline before interpreting deviations as suspicious."
        )
        observed_anomaly = "Missing baseline profile"
        severity = "low"
    else:
        rms_denom = max(baseline.baseline_rms, 1e-6)
        peak_denom = max(baseline.baseline_peak, 1e-6)
        spread_denom = max(baseline.rms_std_spread, 0.05 * rms_denom, 1e-6)

        rms_ratio = rms / rms_denom
        peak_ratio = peak_amplitude / peak_denom
        rms_zscore = (rms - baseline.baseline_rms) / spread_denom
        freq_shift = (
            abs(dominant_freq_hz - baseline.baseline_dominant_freq_hz)
            if (
                dominant_freq_hz is not None
                and baseline.baseline_dominant_freq_hz is not None
            )
            else None
        )

        triggered_rules: list[str] = []
        if rms_ratio >= config.rms_suspicious_ratio:
            triggered_rules.append(
                f"RMS ratio {rms_ratio:.2f}x >= configured {config.rms_suspicious_ratio:.2f}x"
            )
        if peak_ratio >= config.peak_suspicious_ratio:
            triggered_rules.append(
                f"Peak ratio {peak_ratio:.2f}x >= configured {config.peak_suspicious_ratio:.2f}x"
            )
        if rms_zscore >= config.zscore_suspicious_threshold:
            triggered_rules.append(
                f"RMS Z-score {rms_zscore:.2f}σ >= configured {config.zscore_suspicious_threshold:.2f}σ"
            )
        if (
            freq_shift is not None
            and freq_shift >= config.spectral_shift_hz_threshold
        ):
            triggered_rules.append(
                f"Dominant frequency shift {freq_shift:.1f} Hz >= configured {config.spectral_shift_hz_threshold:.1f} Hz"
            )

        baseline_comparison = {
            "has_baseline": True,
            "rms_ratio": round(rms_ratio, 4),
            "peak_ratio": round(peak_ratio, 4),
            "rms_zscore": round(rms_zscore, 4),
            "dominant_freq_shift_hz": (
                round(freq_shift, 2) if freq_shift is not None else None
            ),
            "triggered_rules": triggered_rules,
        }

        if triggered_rules:
            classification = "SUSPICIOUS"
            severity = "high" if len(triggered_rules) >= 2 or rms_ratio >= config.rms_suspicious_ratio * 1.5 else "medium"
            observed_anomaly = "; ".join(triggered_rules[:2])
            explanation = (
                "Unusual vibration pattern detected relative to device baseline: "
                + "; ".join(triggered_rules)
                + ". Requires independent field inspection; vibration anomalies alone do not confirm a leak."
            )
        else:
            classification = "NORMAL"
            severity = "none"
            observed_anomaly = "Within operating baseline"
            explanation = (
                f"Measurements remain within configured operating baseline bounds "
                f"(RMS ratio {rms_ratio:.2f}x, Z-score {rms_zscore:.2f}σ)."
            )

    return {
        "filtered_samples": [round(float(x), 6) for x in processed.tolist()],
        "filter_applied": filter_applied,
        "features": features,
        "fft_spectrum": fft_spectrum,
        "baseline_comparison": baseline_comparison,
        "classification": classification,
        "anomaly_explanation": explanation,
        "observed_anomaly": observed_anomaly,
        "severity": severity,
    }
