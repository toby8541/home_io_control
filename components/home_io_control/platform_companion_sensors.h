#pragma once

/// @file platform_companion_sensors.h
/// @brief The auto-generated per-device diagnostic companion sensors.
/// @ingroup hioc_platforms
///
/// Every device-bound platform (cover, light, switch, lock) gets the same read-only companions
/// generated alongside it by platform_common.py: smoothed RSSI, seconds since last contact,
/// cumulative exchange-failure and unconfirmed-exchange counts, the stored device name, the
/// currently outstanding CMD_ERROR_RESP reason, and the last-command record's
/// commander/originator. They share the DeviceBoundCompanion binding (observe-only: no
/// add_device(), no polling) and an all-but-identical setup()/dump_config() skeleton, so they
/// live together here rather than in a file pair each.
///
/// What each one still owns is its dump_config() label and whatever its setup() has to do beyond
/// binding; everything they share sits in the three bases below.

#include "esphome/components/sensor/sensor.h"
#include "esphome/components/text_sensor/text_sensor.h"
#include "esphome/core/component.h"
#include "platform_entity_base.h"

namespace esphome {
namespace home_io_control {

/// @brief Shared base for the numeric per-device diagnostic companions.
///
/// Carries the three-base inheritance and the setup priority every one of them needs. DATA keeps
/// them behind the hub, so `device_port_` is usable by the time their setup() runs.
/// @ingroup hioc_platforms
class IOHomeCompanionSensor : public sensor::Sensor, public Component, public DeviceBoundCompanion {
 public:
  /// @brief Get setup priority so the parent hub is available first.
  /// @return setup_priority::DATA.
  [[nodiscard]] float get_setup_priority() const override { return setup_priority::DATA; }
};

/// @brief Shared base for the textual per-device diagnostic companions.
///
/// The text-sensor counterpart of IOHomeCompanionSensor; same reasoning.
/// @ingroup hioc_platforms
class IOHomeCompanionTextSensor : public text_sensor::TextSensor, public Component, public DeviceBoundCompanion {
 public:
  /// @brief Get setup priority so the parent hub is available first.
  /// @return setup_priority::DATA.
  [[nodiscard]] float get_setup_priority() const override { return setup_priority::DATA; }
};

/// Copy a generated marker to the dedicated local web endpoint, when available.
void update_local_web_metadata(const text_sensor::TextSensor &sensor, const std::string &value);

/// Read-only classification of a configured two-way cover for the local web UI.
/// This is configuration metadata with a registry/contact consistency check, NOT a proof
/// of the physical product identity. It sends no radio commands and never publishes keys.
class IOHomeCoverKindTextSensor : public IOHomeCompanionTextSensor {
 public:
  void set_declared_kind(const std::string &kind, uint16_t type, uint8_t subtype) {
    this->declared_kind_ = kind;
    this->declared_type_ = type;
    this->declared_subtype_ = subtype;
  }

  void set_cover_observation(bool enabled) { this->cover_observation_ = enabled; }

  void setup() override {
    this->publish_kind_("pending", "unknown");
    this->register_companion_binding_([this](const IoDevice &dev) {
      if (dev.last_seen_ms == 0) {
        this->publish_kind_("pending", "unknown");
      } else if (static_cast<uint16_t>(dev.type) != this->declared_type_ || dev.subtype != this->declared_subtype_) {
        this->publish_kind_("conflict", "unknown");
      } else {
        const char *observation = "unknown";
        if (this->cover_observation_) {
          if (!dev.is_stopped) {
            observation = "moving";
          } else if (dev.position >= 0.0F && dev.position <= 100.0F) {
            const bool invert = dev.invert_override.value_or(dev.inverted);
            const float closed = invert ? 0.0F : 100.0F;
            observation = dev.position == closed ? "closed" : "not_closed";
          }
        }
        // Device-level evidence only, not a command-specific acknowledgement.
        // Timestamps and counters are boot-local and may wrap; no radio addresses or keys.
        const std::string evidence = "|" + std::to_string(dev.last_status) + ":" +
            std::to_string(dev.last_result_at_ms) + ":" +
            std::to_string(dev.last_result_code) + ":" +
            std::to_string(dev.exchange_timeout_count) + ":" +
            std::to_string(dev.exchange_unconfirmed_count);
        this->publish_kind_("seen", observation, evidence);
      }
    });
  }

 protected:
  void publish_kind_(const char *status, const char *observation, const std::string &evidence = {}) {
    const std::string value = this->declared_kind_ + ":" + status +
        (this->cover_observation_ ? std::string(":") + observation : std::string()) + evidence;
    if (value != this->last_metadata_) {
      this->last_metadata_ = value;
      update_local_web_metadata(*this, value);
      this->publish_state(value);
    }
  }

  std::string declared_kind_;
  std::string last_metadata_;
  uint16_t declared_type_{0};
  uint8_t declared_subtype_{0};
  bool cover_observation_{false};
};

/// @brief Shared base for the companions that publish one cumulative `uint16_t` counter held on
/// IoDevice.
///
/// These differ only in which field they read and what they call themselves, so the binding lives
/// here once and each subclass supplies the field through counter_value(). Zero is a meaningful
/// reading for all of them — "none yet", not "no data" — so unlike RSSI and Last Contact they
/// publish unconditionally on setup.
/// @ingroup hioc_platforms
class IOHomeDeviceCounterSensor : public IOHomeCompanionSensor {
 public:
  /// @brief Register the device-update subscription and publish the initial cached count.
  void setup() final;

 protected:
  /// @brief Return the counter this sensor publishes.
  /// @param dev Device record to read the count from.
  [[nodiscard]] virtual uint16_t counter_value(const IoDevice &dev) const = 0;
};

/// @brief Diagnostic sensor that publishes a device's smoothed (EMA) RSSI in dBm.
///
/// Publishes nothing until the first RX from this device seeds the EMA (see
/// detail::update_link_health() in entity_helpers.h) — Home Assistant shows the entity as
/// unavailable until then, rather than a misleading 0 dBm.
/// @ingroup hioc_platforms
class IOHomeRssiSensor : public IOHomeCompanionSensor {
 public:
  /// @brief Register the device-update subscription and publish the initial cached state.
  void setup() override;

  /// @brief Dump sensor configuration to the log.
  void dump_config() override;
};

/// @brief Diagnostic sensor that publishes seconds elapsed since the last frame received from a
/// device (see detail::update_link_health() in entity_helpers.h).
///
/// This is an age, not a timestamp: it resets to ~0 on every frame from the device — including
/// replies to the hub's own status polls and commands, not just traffic the device sends
/// unprompted — and counts up from there. A periodic heartbeat (see HEARTBEAT_INTERVAL_MS in the
/// .cpp) re-publishes it even when the device stays quiet, so the value keeps advancing in Home
/// Assistant instead of freezing at whatever it was at the last frame. Publishes nothing until
/// the first frame is seen.
/// @ingroup hioc_platforms
class IOHomeLastContactSensor : public IOHomeCompanionSensor {
 public:
  /// @brief Register the device-update subscription, start the heartbeat, and publish the
  /// initial cached state.
  void setup() override;

  /// @brief Dump sensor configuration to the log.
  void dump_config() override;

 protected:
  /// @brief Compute and publish seconds since `dev.last_seen_ms`; no-op before the first frame.
  /// @param dev Device to read `last_seen_ms` from.
  void publish_age_(const IoDevice &dev);
};

/// @brief Diagnostic sensor that publishes a device's cumulative count of outbound exchanges
/// that timed out (no valid response) — see detail::record_exchange_timeout() in
/// hub_internal.h.
///
/// Unlike the RSSI and Last Contact sensors, zero is a meaningful value here (no failures yet),
/// so this publishes on setup unconditionally.
/// @ingroup hioc_platforms
class IOHomeExchangeFailuresSensor : public IOHomeDeviceCounterSensor {
 public:
  /// @brief Dump sensor configuration to the log.
  void dump_config() override;

 protected:
  /// @copydoc IOHomeDeviceCounterSensor::counter_value
  [[nodiscard]] uint16_t counter_value(const IoDevice &dev) const override { return dev.exchange_timeout_count; }
};

/// @brief Diagnostic sensor that publishes a device's cumulative count of exchanges it
/// authenticated and then never closed — see detail::record_exchange_outcome() in
/// hub_internal.h.
///
/// Read it against Exchange Failures: that counter rising alone means the device is not hearing
/// the hub, while this one rising means it hears the hub's request and then either the hub's
/// challenge answer or the device's closing reply is lost. For a movement command this outcome is
/// reported as success, so this sensor is the only place it shows up.
///
/// Zero is meaningful here (none yet), so this publishes on setup unconditionally.
/// @ingroup hioc_platforms
class IOHomeUnconfirmedExchangesSensor : public IOHomeDeviceCounterSensor {
 public:
  /// @brief Dump sensor configuration to the log.
  void dump_config() override;

 protected:
  /// @copydoc IOHomeDeviceCounterSensor::counter_value
  [[nodiscard]] uint16_t counter_value(const IoDevice &dev) const override { return dev.exchange_unconfirmed_count; }
};

/// @brief Diagnostic text sensor that publishes the cached device name.
///
/// Beyond the shared companion behavior it also queues one boot-time GET_NAME request so the
/// cache gets populated without waiting for unrelated traffic. The hub may drop that request
/// (HubDevicePort::queue_request_device_name()); the sensor then stays empty.
/// @ingroup hioc_platforms
class IOHomeDeviceNameTextSensor : public IOHomeCompanionTextSensor {
 public:
  /// @brief Register the device-update subscription and schedule an initial name fetch.
  void setup() override;

  /// @brief Dump text-sensor configuration to the log.
  void dump_config() override;
};

/// Active Issue value while the hub's radio has stopped responding, in the style of the symbolic
/// result names the sensor otherwise publishes.
inline constexpr const char *ACTIVE_ISSUE_RADIO_STOPPED_RESPONDING = "RADIO_STOPPED_RESPONDING";

/// Active Issue value while a device's status reports execution state 0: it cannot run its last command
/// under the current conditions (example: temperature too high). Shown until its next state 2..5.
inline constexpr const char *ACTIVE_ISSUE_NOT_EXECUTING = "NOT_EXECUTING";
/// Active Issue value while a device's status reports execution state 1: an error occurred during its
/// last move. Shown until its next state 2..5.
inline constexpr const char *ACTIVE_ISSUE_EXECUTION_ERROR = "EXECUTION_ERROR";

/// @brief Diagnostic text sensor that names what is currently limiting a device (e.g.
/// "LIMITATION_BY_RAIN"), letting a "nothing happened" command self-explain instead of only
/// showing up in the log. Shared by every device-bound platform (cover, light, switch, lock, fan,
/// climate, water_heater) via platform_common.py's companion-sensor codegen.
///
/// Four sources, in this order:
///   1. ACTIVE_ISSUE_RADIO_STOPPED_RESPONDING once the hub's radio latched a failure after setup
///      (HubDevicePort::radio_stopped_responding()); sticky until a reboot or a firmware update that
///      makes the radio usable again.
///   2. The symbolic name of the device's latest explicit CMD_ERROR_RESP result. Cleared by the
///      next successful status/command reply (see detail::clear_command_result()).
///   3. "LIMITATION_BY_RAIN" while `IoDevice::limited_by_rain` is set. That flag is derived from
///      the device's own status replies (the last move was ordered by the rain sensor, or a
///      position command was clamped while rain protection was recently active), because windows
///      do not send an error for a rain clamp. It clears itself when the window stops reporting
///      the rain originator and a command is no longer clamped, so it is only as fresh as the
///      last status reply.
///   4. The device's execution state (`IoDevice::execution_state`, byte 0 of its status replies):
///      "NODE_WAITING_FOR_POWER" while it waits for power (state 3), ACTIVE_ISSUE_NOT_EXECUTING after
///      state 0 and ACTIVE_ISSUE_EXECUTION_ERROR after state 1, until its next reply says 2..5.
///      Only a status reply or report shows a waiting state: the acknowledgement of the hub's own
///      command does not (decisions::shown_execution_state()).
///
/// Not a per-operation outcome. Publishes an empty string when no source applies, so a
/// non-empty value always means "this is still going on" rather than "this is what happened
/// last."
/// @ingroup hioc_platforms
class IOHomeActiveIssueTextSensor : public IOHomeCompanionTextSensor {
 public:
  /// @brief Register the device-update subscription and publish the initial cached state.
  void setup() override;

  /// @brief Dump text-sensor configuration to the log.
  void dump_config() override;
};

/// @brief Diagnostic text sensor naming the controller that last commanded this device.
///
/// Read from bytes the device already includes in every status reply — no extra radio traffic and
/// no probe. Last-writer-wins and inherently stale: it only changes when something actually
/// commands the device, and a foreign controller's node ID has no name unless the user recognises
/// it. Publishes an empty string until the first status reply carrying the record arrives.
/// @ingroup hioc_platforms
class IOHomeLastCommandedByTextSensor : public IOHomeCompanionTextSensor {
 public:
  void setup() override;
  void dump_config() override;
};

/// @brief Diagnostic text sensor naming what kind of source issued that last command.
///
/// The device's own Command Originator byte, rendered "name(0xXX)". Field-validated as a clean
/// remote-vs-motor-button split on roller shutters only; other device classes may report values
/// with no ORIGINATOR_* name, which surface as "unknown(0xXX)" rather than being dropped.
/// @ingroup hioc_platforms
class IOHomeLastCommandSourceTextSensor : public IOHomeCompanionTextSensor {
 public:
  void setup() override;
  void dump_config() override;
};

}  // namespace home_io_control
}  // namespace esphome

