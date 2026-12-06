"""Initial AquaSentinel schema

Revision ID: 0001_initial_schema
Revises: 
Create Date: 2026-12-06 21:35:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=200), nullable=False),
        sa.Column("role", sa.String(length=80), nullable=False),
        sa.Column("notify_on_suspicious", sa.Boolean(), nullable=False),
        sa.Column("notify_on_uncertain", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "system_config",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("data_source_mode", sa.String(length=20), nullable=False),
        sa.Column("heartbeat_timeout_seconds", sa.Integer(), nullable=False),
        sa.Column("min_fft_samples", sa.Integer(), nullable=False),
        sa.Column("rms_suspicious_ratio", sa.Float(), nullable=False),
        sa.Column("peak_suspicious_ratio", sa.Float(), nullable=False),
        sa.Column("zscore_suspicious_threshold", sa.Float(), nullable=False),
        sa.Column("spectral_shift_hz_threshold", sa.Float(), nullable=False),
        sa.Column("enable_signal_filter", sa.Boolean(), nullable=False),
        sa.Column("highpass_cutoff_hz", sa.Float(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "pipelines",
        sa.Column("pipeline_id", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("material", sa.String(length=80), nullable=False),
        sa.Column("diameter_mm", sa.Float(), nullable=True),
        sa.Column("installation_notes", sa.Text(), nullable=True),
        sa.Column("data_source", sa.String(length=20), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("pipeline_id"),
    )
    op.create_index("ix_pipelines_data_source", "pipelines", ["data_source"])

    op.create_table(
        "sensors",
        sa.Column("device_id", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("pipeline_id", sa.String(length=64), nullable=False),
        sa.Column("sampling_rate_hz", sa.Integer(), nullable=False),
        sa.Column("signal_unit", sa.String(length=40), nullable=False),
        sa.Column("is_calibrated", sa.Boolean(), nullable=False),
        sa.Column("location_description", sa.String(length=255), nullable=True),
        sa.Column("firmware_version", sa.String(length=64), nullable=True),
        sa.Column("data_source", sa.String(length=20), nullable=False),
        sa.Column("last_seen_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["pipeline_id"], ["pipelines.pipeline_id"]),
        sa.PrimaryKeyConstraint("device_id"),
    )
    op.create_index("ix_sensors_data_source", "sensors", ["data_source"])
    op.create_index("ix_sensors_last_seen_at", "sensors", ["last_seen_at"])
    op.create_index("ix_sensors_pipeline_id", "sensors", ["pipeline_id"])

    op.create_table(
        "baseline_profiles",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("device_id", sa.String(length=64), nullable=False),
        sa.Column("data_source", sa.String(length=20), nullable=False),
        sa.Column("baseline_rms", sa.Float(), nullable=False),
        sa.Column("baseline_std", sa.Float(), nullable=False),
        sa.Column("baseline_peak", sa.Float(), nullable=False),
        sa.Column("baseline_peak_to_peak", sa.Float(), nullable=False),
        sa.Column("baseline_dominant_freq_hz", sa.Float(), nullable=True),
        sa.Column("baseline_spectral_centroid_hz", sa.Float(), nullable=True),
        sa.Column("rms_std_spread", sa.Float(), nullable=False),
        sa.Column("sample_batches_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["device_id"], ["sensors.device_id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("device_id"),
    )
    op.create_index("ix_baseline_profiles_data_source", "baseline_profiles", ["data_source"])
    op.create_index("ix_baseline_profiles_device_id", "baseline_profiles", ["device_id"])

    op.create_table(
        "sensor_readings",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("device_id", sa.String(length=64), nullable=False),
        sa.Column("pipeline_id", sa.String(length=64), nullable=False),
        sa.Column("timestamp", sa.DateTime(timezone=True), nullable=False),
        sa.Column("received_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("sampling_rate", sa.Integer(), nullable=False),
        sa.Column("sample_count", sa.Integer(), nullable=False),
        sa.Column("signal_unit", sa.String(length=40), nullable=False),
        sa.Column("is_calibrated", sa.Boolean(), nullable=False),
        sa.Column("raw_samples_json", sa.JSON(), nullable=False),
        sa.Column("filtered_samples_json", sa.JSON(), nullable=True),
        sa.Column("filter_applied", sa.String(length=120), nullable=True),
        sa.Column("features_json", sa.JSON(), nullable=False),
        sa.Column("fft_spectrum_json", sa.JSON(), nullable=False),
        sa.Column("baseline_comparison_json", sa.JSON(), nullable=False),
        sa.Column("classification", sa.String(length=24), nullable=False),
        sa.Column("anomaly_explanation", sa.Text(), nullable=False),
        sa.Column("data_source", sa.String(length=20), nullable=False),
        sa.ForeignKeyConstraint(["device_id"], ["sensors.device_id"]),
        sa.ForeignKeyConstraint(["pipeline_id"], ["pipelines.pipeline_id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_readings_device_ts", "sensor_readings", ["device_id", "timestamp"])
    op.create_index("ix_readings_source_ts", "sensor_readings", ["data_source", "timestamp"])
    op.create_index("ix_sensor_readings_classification", "sensor_readings", ["classification"])
    op.create_index("ix_sensor_readings_data_source", "sensor_readings", ["data_source"])
    op.create_index("ix_sensor_readings_device_id", "sensor_readings", ["device_id"])
    op.create_index("ix_sensor_readings_pipeline_id", "sensor_readings", ["pipeline_id"])
    op.create_index("ix_sensor_readings_timestamp", "sensor_readings", ["timestamp"])

    op.create_table(
        "alerts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("reading_id", sa.Integer(), nullable=True),
        sa.Column("device_id", sa.String(length=64), nullable=False),
        sa.Column("pipeline_id", sa.String(length=64), nullable=False),
        sa.Column("detected_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("severity", sa.String(length=20), nullable=False),
        sa.Column("classification", sa.String(length=24), nullable=False),
        sa.Column("observed_anomaly", sa.String(length=160), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("investigation_status", sa.String(length=48), nullable=False),
        sa.Column("investigation_notes", sa.Text(), nullable=True),
        sa.Column("acknowledged", sa.Boolean(), nullable=False),
        sa.Column("acknowledged_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("data_source", sa.String(length=20), nullable=False),
        sa.ForeignKeyConstraint(["device_id"], ["sensors.device_id"]),
        sa.ForeignKeyConstraint(["pipeline_id"], ["pipelines.pipeline_id"]),
        sa.ForeignKeyConstraint(["reading_id"], ["sensor_readings.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_alerts_data_source", "alerts", ["data_source"])
    op.create_index("ix_alerts_detected_at", "alerts", ["detected_at"])
    op.create_index("ix_alerts_device_id", "alerts", ["device_id"])
    op.create_index("ix_alerts_investigation_status", "alerts", ["investigation_status"])
    op.create_index("ix_alerts_pipeline_id", "alerts", ["pipeline_id"])


def downgrade() -> None:
    op.drop_table("alerts")
    op.drop_table("sensor_readings")
    op.drop_table("baseline_profiles")
    op.drop_table("sensors")
    op.drop_table("pipelines")
    op.drop_table("system_config")
    op.drop_table("users")
