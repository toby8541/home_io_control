#pragma once

#include <cstdint>

namespace esphome {
namespace home_io_control {

/// Snapshot of a trusted two-way position report, not a command prediction or a tracking timeout.
enum class GateObservation : uint8_t { UNKNOWN, MOVING, OPENING, CLOSING, AUTOMATIC_CLOSING, OPEN, CLOSED, OTHER_STOPPED };

inline GateObservation classify_gate_observation(bool reported_stopped, bool settled, float position, float target,
                                                  bool inverted) {
  if (!reported_stopped) {
    // Equal endpoints can be the pre-command target. Never infer a direction from them.
    if (position != target) {
      if (target == (inverted ? 100.0F : 0.0F))
        return GateObservation::OPENING;
      if (target == (inverted ? 0.0F : 100.0F))
        return GateObservation::CLOSING;
    }
    return GateObservation::MOVING;
  }
  if (!settled)
    return GateObservation::OTHER_STOPPED;
  if (position == (inverted ? 100.0F : 0.0F))
    return GateObservation::OPEN;
  if (position == (inverted ? 0.0F : 100.0F))
    return GateObservation::CLOSED;
  return GateObservation::OTHER_STOPPED;
}

/// Only metadata belonging to this same trusted position report can establish an automatic cycle.
inline GateObservation classify_gate_automatic_cycle(GateObservation observation, bool automatic_cycle) {
  return observation == GateObservation::CLOSING && automatic_cycle ? GateObservation::AUTOMATIC_CLOSING : observation;
}

/// A bounded read-only window starting on the first observed opening/open/automatic closing.
/// Never rearm it until a new real closed report has been received.
/// All times use unsigned elapsed arithmetic (including across millis() wrap).
class GateAutoCloseFollowup {
 public:
  static constexpr uint32_t READ_INTERVAL_MS = 5000;
  static constexpr uint32_t MIN_DURATION_MS = 15000;
  static constexpr uint32_t MAX_DURATION_MS = 120000;
  enum class Action : uint8_t { NONE, STARTED, READ, CLOSED, EXPIRED };

  Action tick(uint32_t now, uint32_t duration, GateObservation observation, uint32_t last_status) {
    if (duration < MIN_DURATION_MS || duration > MAX_DURATION_MS) {
      *this = {};
      return Action::NONE;
    }
    if (observation == GateObservation::CLOSED) {
      const bool was_active = this->active_;
      *this = {};
      return was_active ? Action::CLOSED : Action::NONE;
    }
    // A missed fully-open report must not prevent following the same automatic cycle.
    // Once started, even after expiry, only confirmed closure permits another window.
    if (!this->cycle_seen_ &&
        (observation == GateObservation::OPENING || observation == GateObservation::OPEN ||
         observation == GateObservation::AUTOMATIC_CLOSING)) {
      this->cycle_seen_ = true;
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
    // Native movement tracking normally supplies fresh reports. If it slows down, queue
    // a read even during movement (or during an untrusted ACK). Never send a motion command.
    if (now - last_status < READ_INTERVAL_MS || now - this->last_read_ < READ_INTERVAL_MS)
      return Action::NONE;
    this->last_read_ = now;
    return Action::READ;
  }

 private:
  bool active_{false};
  bool cycle_seen_{false};
  uint32_t started_{0};
  uint32_t last_read_{0};
};

}  // namespace home_io_control
}  // namespace esphome
