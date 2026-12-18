#pragma once

#include <cstdint>

namespace esphome {
namespace home_io_control {

/// Snapshot of a trusted two-way position report, not a command prediction or a tracking timeout.
enum class GateObservation : uint8_t { UNKNOWN, MOVING, OPEN, CLOSED, OTHER_STOPPED };

inline GateObservation classify_gate_observation(bool stopped, float position, bool inverted) {
  if (!stopped)
    return GateObservation::MOVING;
  if (position == (inverted ? 100.0F : 0.0F))
    return GateObservation::OPEN;
  if (position == (inverted ? 0.0F : 100.0F))
    return GateObservation::CLOSED;
  return GateObservation::OTHER_STOPPED;
}

/// A bounded read-only window after a gate is observed fully open at rest.
/// All times use unsigned elapsed arithmetic (including across millis() wrap).
class GateAutoCloseFollowup {
 public:
  static constexpr uint32_t READ_INTERVAL_MS = 5000;
  static constexpr uint32_t MIN_DURATION_MS = 15000;
  static constexpr uint32_t MAX_DURATION_MS = 120000;
  enum class Action : uint8_t { NONE, STARTED, READ, CLOSED, EXPIRED };

  Action tick(uint32_t now, uint32_t duration, GateObservation observation, bool stopped, uint32_t last_status) {
    if (duration < MIN_DURATION_MS || duration > MAX_DURATION_MS) {
      *this = {};
      return Action::NONE;
    }
    if (observation == GateObservation::CLOSED) {
      const bool was_active = this->active_;
      *this = {};
      return was_active ? Action::CLOSED : Action::NONE;
    }
    // A real motion report marks the end of the last open episode. UNKNOWN and repeated open
    // reports must not continuously restart a window after its expiry.
    if (observation == GateObservation::MOVING)
      this->open_seen_ = false;
    if (observation == GateObservation::OPEN && stopped && !this->open_seen_) {
      this->open_seen_ = true;
      this->active_ = true;
      this->started_ = now;
      this->last_read_ = now;
      return Action::STARTED;
    }
    if (!this->active_)
      return Action::NONE;
    if (now - this->started_ >= duration) {
      this->active_ = false;
      return Action::EXPIRED;
    }
    // Let the hub's existing movement tracking poll while the gate is moving. Also avoid
    // redundant reads immediately after a regular poll or a command reply.
    if (!stopped || observation == GateObservation::MOVING || observation == GateObservation::UNKNOWN ||
        now - last_status < READ_INTERVAL_MS || now - this->last_read_ < READ_INTERVAL_MS)
      return Action::NONE;
    this->last_read_ = now;
    return Action::READ;
  }

 private:
  bool active_{false};
  bool open_seen_{false};
  uint32_t started_{0};
  uint32_t last_read_{0};
};

}  // namespace home_io_control
}  // namespace esphome
