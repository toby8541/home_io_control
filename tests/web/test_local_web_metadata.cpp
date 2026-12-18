#include "../../components/home_io_control/local_web_metadata.h"

#include <cassert>
#include <thread>

using esphome::home_io_control::LocalWebMetadata;

int main() {
  int cover = 0, load = 0;
  LocalWebMetadata data;
  assert(data.snapshot() == "{\"schema\":1,\"entries\":[]}");
  data.update(&cover, "text_sensor/Salon/Volet \"Nord\" HIOC Cover Kind", "hioc-cover-v2:roller_shutter:0:shutter:solo:pending:unknown");
  const auto pending = data.snapshot();
  assert(pending.find("Volet \\\"Nord\\\" HIOC Cover Kind") != std::string::npos);
  data.update(&cover, "text_sensor/Salon/Volet \"Nord\" HIOC Cover Kind", "hioc-cover-v2:roller_shutter:0:shutter:solo:seen:closed|123:0:0:0:0");
  assert(data.snapshot().find("pending") == std::string::npos);
  data.update(&load, "text_sensor/Éclairage HIOC Load Kind", "text\n\\");
  assert(data.snapshot().find("text\\u000a\\\\") != std::string::npos);

  // The HTTP thread receives complete, owned strings even during frequent status refreshes.
  std::thread writer([&]() {
    for (int i = 0; i < 1000; ++i)
      data.update(&cover, "text_sensor/Salon/Volet \"Nord\" HIOC Cover Kind", std::to_string(i));
  });
  for (int i = 0; i < 1000; ++i) {
    const auto snapshot = data.snapshot();
    assert(snapshot.find("{\"schema\":1,\"entries\":[") == 0);
    assert(snapshot.substr(snapshot.size()-2) == "]}");
  }
  writer.join();

  int duplicate = 0;
  data.update(&duplicate, "text_sensor/Éclairage HIOC Load Kind", "other");
  assert(data.snapshot().empty());  // reject, never silently merge ambiguous identities
  LocalWebMetadata changed;
  changed.update(&cover, "first", "one");
  changed.update(&cover, "second", "two");
  assert(changed.snapshot().empty());
  LocalWebMetadata oversized;
  oversized.update(&cover, std::string(LocalWebMetadata::MAX_ID+1, 'x'), "v");
  assert(oversized.snapshot().empty());
  LocalWebMetadata too_many;
  int ids[LocalWebMetadata::MAX_ENTRIES+1]{};
  for (size_t i = 0; i < LocalWebMetadata::MAX_ENTRIES; ++i)
    too_many.update(&ids[i], "id"+std::to_string(i), "value");
  assert(!too_many.snapshot().empty());
  too_many.update(&ids[LocalWebMetadata::MAX_ENTRIES], "extra", "value");
  assert(too_many.snapshot().empty());
}
