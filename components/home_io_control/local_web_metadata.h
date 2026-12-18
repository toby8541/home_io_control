#pragma once

// The browser's metadata are not public ESPHome entities. Only explicitly generated HIOC
// companion objects can supply this bounded, boot-local, read-only snapshot.
#include <cstddef>
#include <mutex>
#include <string>
#include <vector>

namespace esphome {
namespace home_io_control {

class LocalWebMetadata {
 public:
  static constexpr size_t MAX_ENTRIES = 64;
  static constexpr size_t MAX_ID = 272;
  static constexpr size_t MAX_VALUE = 240;

  void update(const void *owner, const std::string &id, const std::string &value) {
    std::lock_guard<std::mutex> guard(this->mutex_);
    if (!this->valid_)
      return;
    if (owner == nullptr || id.empty() || id.size() > MAX_ID || value.empty() || value.size() > MAX_VALUE) {
      this->valid_ = false;
      return;
    }
    for (auto &row : this->rows_) {
      if (row.owner == owner) {
        if (row.id != id) {
          this->valid_ = false;
          return;
        }
        row.value = value;
        return;
      }
    }
    // Never collapse duplicate names, even if the configured attributes happen to match.
    for (const auto &row : this->rows_) {
      if (row.id == id) {
        this->valid_ = false;
        return;
      }
    }
    if (this->rows_.size() >= MAX_ENTRIES) {
      this->valid_ = false;
      return;
    }
    this->rows_.push_back({owner, id, value});
  }

  // The HTTP task receives an owned copy; it never reads the hub registry or mutable entity state.
  // Empty means refuse the whole snapshot, rather than silently dropping a conflicting device.
  std::string snapshot() {
    std::vector<Row> copy;
    {
      std::lock_guard<std::mutex> guard(this->mutex_);
      if (!this->valid_)
        return {};
      copy = this->rows_;
    }
    std::string out = "{\"schema\":1,\"entries\":[";
    bool first = true;
    for (const auto &row : copy) {
      if (!first)
        out += ',';
      first = false;
      out += "{\"id\":";
      append_json_string_(out, row.id);
      out += ",\"state\":";
      append_json_string_(out, row.value);
      out += '}';
    }
    out += "]}";
    return out;
  }

 private:
  struct Row {
    const void *owner;
    std::string id;
    std::string value;
  };

  static void append_json_string_(std::string &out, const std::string &value) {
    constexpr char HEX[] = "0123456789abcdef";
    out += '"';
    for (unsigned char c : value) {
      if (c == '"' || c == '\\') {
        out += '\\';
        out += static_cast<char>(c);
      } else if (c < 0x20) {
        out += "\\u00";
        out += HEX[c >> 4];
        out += HEX[c & 0x0F];
      } else {
        out += static_cast<char>(c);
      }
    }
    out += '"';
  }

  std::mutex mutex_;
  std::vector<Row> rows_;
  bool valid_{true};
};

}  // namespace home_io_control
}  // namespace esphome
