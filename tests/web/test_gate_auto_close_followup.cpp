#include "../../components/home_io_control/device_gate_auto_close_followup.h"

#include <cassert>
#include <cstdint>
#include <iostream>

using namespace esphome::home_io_control;
using A = GateAutoCloseFollowup::Action;
using O = GateObservation;

int main() {
  constexpr float unknown = 212.0F;
  assert(classify_gate_observation(true, true, 0, 0, false) == O::OPEN);
  assert(classify_gate_observation(true, true, 100, 100, false) == O::CLOSED);
  assert(classify_gate_observation(true, true, 100, 100, true) == O::OPEN);
  assert(classify_gate_observation(true, true, 0, 0, true) == O::CLOSED);
  assert(classify_gate_observation(true, true, 33, 33, false) == O::OTHER_STOPPED);
  assert(classify_gate_observation(true, true, unknown, 0, false) == O::OTHER_STOPPED);
  assert(classify_gate_observation(true, false, 100, 0, false) == O::OTHER_STOPPED);
  assert(classify_gate_observation(false, false, 100, 100, false) == O::MOVING);
  assert(classify_gate_observation(false, false, unknown, unknown, false) == O::MOVING);
  assert(classify_gate_observation(false, false, unknown, 0, false) == O::OPENING);
  assert(classify_gate_observation(false, false, unknown, 100, false) == O::CLOSING);
  assert(classify_gate_observation(false, false, unknown, 100, true) == O::OPENING);
  assert(classify_gate_observation(false, false, unknown, 0, true) == O::CLOSING);
  assert(classify_gate_automatic_cycle(O::CLOSING, true) == O::AUTOMATIC_CLOSING);
  assert(classify_gate_automatic_cycle(O::CLOSING, false) == O::CLOSING);
  assert(classify_gate_automatic_cycle(O::OPENING, true) == O::OPENING);
  assert(classify_gate_automatic_cycle(O::MOVING, true) == O::MOVING);
  assert(classify_gate_automatic_cycle(O::UNKNOWN, true) == O::UNKNOWN);

  GateAutoCloseFollowup policy;
  constexpr uint32_t duration = 60000;
  assert(policy.tick(1000, 0, O::OPEN, 1000) == A::NONE);
  assert(policy.tick(1000, 14999, O::OPEN, 1000) == A::NONE);
  assert(policy.tick(1000, 120001, O::OPEN, 1000) == A::NONE);
  assert(policy.tick(1000, duration, O::UNKNOWN, 0) == A::NONE);
  assert(policy.tick(2000, duration, O::CLOSED, 2000) == A::NONE);
  assert(policy.tick(3000, duration, O::MOVING, 3000) == A::NONE);
  assert(policy.tick(4000, duration, O::CLOSING, 4000) == A::NONE);

  // Replay the missed-open case: the first useful opening report starts the window,
  // regular movement polls suppress extra reads, and a long gap requests a fresh status.
  assert(policy.tick(5000, duration, O::OPENING, 5000) == A::STARTED);
  assert(policy.tick(9000, duration, O::OPENING, 9000) == A::NONE);
  assert(policy.tick(13000, duration, O::OPENING, 13000) == A::NONE);
  assert(policy.tick(17000, duration, O::OPENING, 17000) == A::NONE);
  assert(policy.tick(21999, duration, O::OPENING, 17000) == A::NONE);
  assert(policy.tick(22000, duration, O::OPENING, 17000) == A::READ);
  assert(policy.tick(24000, duration, O::AUTOMATIC_CLOSING, 24000) == A::NONE);
  assert(policy.tick(29000, duration, O::AUTOMATIC_CLOSING, 24000) == A::READ);
  assert(policy.tick(34000, duration, O::UNKNOWN, 24000) == A::READ);
  assert(policy.tick(36000, duration, O::CLOSED, 36000) == A::CLOSED);
  assert(policy.tick(40000, duration, O::CLOSED, 36000) == A::NONE);

  // Fallback when no opening report was seen, including at boot.
  assert(policy.tick(50000, duration, O::AUTOMATIC_CLOSING, 50000) == A::STARTED);
  assert(policy.tick(55000, duration, O::AUTOMATIC_CLOSING, 50000) == A::READ);
  assert(policy.tick(56000, duration, O::CLOSED, 56000) == A::CLOSED);

  // A 60-second window permits at most 11 extra requests, including when moving.
  assert(policy.tick(100000, duration, O::OPENING, 100000) == A::STARTED);
  int reads = 0;
  for (uint32_t t = 101000; t < 160000; t += 1000)
    reads += policy.tick(t, duration, t < 120000 ? O::OPENING : O::OPEN, 100000) == A::READ;
  assert(reads == 11);
  assert(policy.tick(160000, duration, O::OPEN, 100000) == A::EXPIRED);
  assert(policy.tick(165000, duration, O::OPEN, 165000) == A::NONE);
  assert(policy.tick(170000, duration, O::OTHER_STOPPED, 170000) == A::NONE);
  assert(policy.tick(175000, duration, O::OPENING, 175000) == A::NONE);
  assert(policy.tick(180000, duration, O::AUTOMATIC_CLOSING, 180000) == A::NONE);
  assert(policy.tick(185000, duration, O::UNKNOWN, 180000) == A::NONE);
  assert(policy.tick(190000, duration, O::CLOSED, 190000) == A::NONE);
  assert(policy.tick(195000, duration, O::OPEN, 195000) == A::STARTED);
  assert(policy.tick(200000, duration, O::OTHER_STOPPED, 195000) == A::READ);
  assert(policy.tick(205000, duration, O::UNKNOWN, 200000) == A::READ);
  assert(policy.tick(255000, duration, O::UNKNOWN, 200000) == A::EXPIRED);

  GateAutoCloseFollowup wrap;
  constexpr uint32_t start = UINT32_MAX - 2000;
  assert(wrap.tick(start, 15000, O::OPEN, start) == A::STARTED);
  assert(wrap.tick(start + 4999u, 15000, O::OPEN, start) == A::NONE);
  assert(wrap.tick(start + 5000u, 15000, O::OPEN, start) == A::READ);
  assert(wrap.tick(start + 15000u, 15000, O::OPEN, start) == A::EXPIRED);
  std::cout << "Gate auto-close follow-up tests passed\n";
}
