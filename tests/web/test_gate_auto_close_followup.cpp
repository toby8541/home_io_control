#include "../../components/home_io_control/device_gate_auto_close_followup.h"

#include <cassert>
#include <cstdint>
#include <iostream>

using namespace esphome::home_io_control;
using A = GateAutoCloseFollowup::Action;
using O = GateObservation;

int main() {
  assert(classify_gate_observation(true, 0, false) == O::OPEN);
  assert(classify_gate_observation(true, 100, false) == O::CLOSED);
  assert(classify_gate_observation(true, 100, true) == O::OPEN);
  assert(classify_gate_observation(true, 0, true) == O::CLOSED);
  assert(classify_gate_observation(true, 33, false) == O::OTHER_STOPPED);
  assert(classify_gate_observation(true, -1, false) == O::OTHER_STOPPED);
  assert(classify_gate_observation(false, 0, false) == O::MOVING);

  GateAutoCloseFollowup policy;
  constexpr uint32_t duration = 60000;
  assert(policy.tick(1000, 0, O::OPEN, true, 1000) == A::NONE);
  assert(policy.tick(1000, 14999, O::OPEN, true, 1000) == A::NONE);
  assert(policy.tick(1000, 120001, O::OPEN, true, 1000) == A::NONE);
  assert(policy.tick(1000, duration, O::UNKNOWN, true, 0) == A::NONE);
  assert(policy.tick(2000, duration, O::CLOSED, true, 2000) == A::NONE);
  assert(policy.tick(3000, duration, O::MOVING, false, 3000) == A::NONE);
  assert(policy.tick(4000, duration, O::OPEN, false, 4000) == A::NONE);
  assert(policy.tick(5000, duration, O::OPEN, true, 5000) == A::STARTED);
  assert(policy.tick(9999, duration, O::OPEN, true, 5000) == A::NONE);
  assert(policy.tick(10000, duration, O::OPEN, true, 5000) == A::READ);
  assert(policy.tick(14999, duration, O::OPEN, true, 5000) == A::NONE);
  // A normal status reply borrows the cadence; no duplicate query.
  assert(policy.tick(15000, duration, O::OPEN, true, 13000) == A::NONE);
  assert(policy.tick(18000, duration, O::OPEN, true, 13000) == A::READ);
  assert(policy.tick(23000, duration, O::MOVING, false, 18000) == A::NONE);
  assert(policy.tick(28000, duration, O::MOVING, true, 18000) == A::NONE);  // Synthetic rest is not a report.
  assert(policy.tick(33000, duration, O::CLOSED, true, 33000) == A::CLOSED);
  assert(policy.tick(40000, duration, O::CLOSED, true, 33000) == A::NONE);

  // Permanently open: 11 additional requests at most in a 60-second window.
  assert(policy.tick(100000, duration, O::OPEN, true, 100000) == A::STARTED);
  int reads = 0;
  for (uint32_t t = 101000; t < 160000; t += 1000)
    reads += policy.tick(t, duration, O::OPEN, true, 100000) == A::READ;
  assert(reads == 11);
  assert(policy.tick(160000, duration, O::OPEN, true, 100000) == A::EXPIRED);
  assert(policy.tick(165000, duration, O::OPEN, true, 165000) == A::NONE);
  assert(policy.tick(170000, duration, O::OTHER_STOPPED, true, 170000) == A::NONE);
  assert(policy.tick(175000, duration, O::OPEN, true, 175000) == A::NONE);
  // A later real cycle can start a new window.
  assert(policy.tick(180000, duration, O::MOVING, false, 180000) == A::NONE);
  assert(policy.tick(185000, duration, O::CLOSED, true, 185000) == A::NONE);
  assert(policy.tick(190000, duration, O::OPEN, true, 190000) == A::STARTED);
  assert(policy.tick(195000, duration, O::OTHER_STOPPED, true, 190000) == A::READ);
  assert(policy.tick(200000, duration, O::UNKNOWN, true, 195000) == A::NONE);
  assert(policy.tick(250000, duration, O::UNKNOWN, true, 195000) == A::EXPIRED);

  GateAutoCloseFollowup wrap;
  constexpr uint32_t start = UINT32_MAX - 2000;
  assert(wrap.tick(start, 15000, O::OPEN, true, start) == A::STARTED);
  assert(wrap.tick(start + 4999u, 15000, O::OPEN, true, start) == A::NONE);
  assert(wrap.tick(start + 5000u, 15000, O::OPEN, true, start) == A::READ);
  assert(wrap.tick(start + 15000u, 15000, O::OPEN, true, start) == A::EXPIRED);
  std::cout << "Gate auto-close follow-up tests passed\n";
}
