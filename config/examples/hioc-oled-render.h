#pragma once
// Local, original 5x7 bitmap glyphs. No external font or runtime asset.
#include <array>
#include <cstddef>
#include <cstdint>
#include <string>

namespace hioc_oled {
inline constexpr int WIDTH = 128, HEIGHT = 64, MAX_COLS = 21;
using Glyph = std::array<uint8_t, 7>;

inline Glyph glyph(char c) {
  if (c >= 'a' && c <= 'z') c = char(c - 'a' + 'A');
  switch (c) {
    case '0': return {14, 17, 19, 21, 25, 17, 14};
    case '1': return {4, 12, 4, 4, 4, 4, 14};
    case '2': return {14, 17, 1, 2, 4, 8, 31};
    case '3': return {30, 1, 1, 14, 1, 1, 30};
    case '4': return {2, 6, 10, 18, 31, 2, 2};
    case '5': return {31, 16, 16, 30, 1, 1, 30};
    case '6': return {14, 16, 16, 30, 17, 17, 14};
    case '7': return {31, 1, 2, 4, 8, 8, 8};
    case '8': return {14, 17, 17, 14, 17, 17, 14};
    case '9': return {14, 17, 17, 15, 1, 1, 14};
    case 'A': return {14, 17, 17, 31, 17, 17, 17};
    case 'B': return {30, 17, 17, 30, 17, 17, 30};
    case 'C': return {14, 17, 16, 16, 16, 17, 14};
    case 'D': return {30, 17, 17, 17, 17, 17, 30};
    case 'E': return {31, 16, 16, 30, 16, 16, 31};
    case 'F': return {31, 16, 16, 30, 16, 16, 16};
    case 'G': return {14, 17, 16, 23, 17, 17, 14};
    case 'H': return {17, 17, 17, 31, 17, 17, 17};
    case 'I': return {14, 4, 4, 4, 4, 4, 14};
    case 'J': return {7, 2, 2, 2, 18, 18, 12};
    case 'K': return {17, 18, 20, 24, 20, 18, 17};
    case 'L': return {16, 16, 16, 16, 16, 16, 31};
    case 'M': return {17, 27, 21, 21, 17, 17, 17};
    case 'N': return {17, 25, 21, 19, 17, 17, 17};
    case 'O': return {14, 17, 17, 17, 17, 17, 14};
    case 'P': return {30, 17, 17, 30, 16, 16, 16};
    case 'Q': return {14, 17, 17, 17, 21, 18, 13};
    case 'R': return {30, 17, 17, 30, 20, 18, 17};
    case 'S': return {15, 16, 16, 14, 1, 1, 30};
    case 'T': return {31, 4, 4, 4, 4, 4, 4};
    case 'U': return {17, 17, 17, 17, 17, 17, 14};
    case 'V': return {17, 17, 17, 17, 17, 10, 4};
    case 'W': return {17, 17, 17, 21, 21, 21, 10};
    case 'X': return {17, 17, 10, 4, 10, 17, 17};
    case 'Y': return {17, 17, 10, 4, 4, 4, 4};
    case 'Z': return {31, 1, 2, 4, 8, 16, 31};
    case ' ': return {0, 0, 0, 0, 0, 0, 0};
    case '.': return {0, 0, 0, 0, 0, 12, 12};
    case ':': return {0, 12, 12, 0, 12, 12, 0};
    case '-': return {0, 0, 0, 31, 0, 0, 0};
    case '?': return {14, 17, 1, 2, 4, 0, 4};
    case '/': return {1, 2, 2, 4, 8, 8, 16};
    default: return {14,17,1,2,4,0,4};
  }
}

// Reject non-IPv4 strings; no SSID or other arbitrary network text on display.
inline bool valid_ipv4(const std::string &ip) {
  if (ip.empty() || ip.size() > 15) return false;
  unsigned parts = 0, digits = 0, value = 0;
  for (char c : ip) {
    if (c == '.') {
      if (!digits || ++parts > 3) return false;
      digits = value = 0;
    } else if (c >= '0' && c <= '9') {
      if (++digits > 3) return false;
      value = value * 10 + unsigned(c - '0');
      if (value > 255) return false;
    } else return false;
  }
  return parts == 3 && digits > 0 && ip != "0.0.0.0";
}

inline std::string snapshot(const std::string &version, bool wifi_up,
                            const std::string &ip, bool api_up,
                            bool initialized, bool radio_failed, std::size_t count) {
  // "PRETE" means initialized and no latched fault; it does not certify RF reachability.
  const char *radio = radio_failed ? "DEFAUT" : initialized ? "PRETE" : "INIT";
  const std::string addr = wifi_up && valid_ipv4(ip) ? ip : "-";
  return std::string("HOME IO CONTROL\nV ") + version.substr(0, 19) +
      "\nIP " + addr + "\nWIFI " + (wifi_up ? "OK" : "--") +
      "  API " + (api_up ? "OK" : "--") +
      "\nRADIO " + radio + "\nIO REGISTRES: " + std::to_string(count);
}

template<class Pixel>
inline void draw(const std::string &rows, Pixel pixel) {
  constexpr int ys[] = {1, 13, 23, 33, 43, 53};
  int row = 0, col = 0;
  for (char c : rows) {
    if (c == '\n') { if (++row == 6) break; col = 0; continue; }
    if (col >= MAX_COLS) continue;
    const auto bits = glyph(c);
    // Title and status rows remain entirely within 128x64.
    const int x = (row == 0 ? 18 : 1) + col * 6;
    for (int y = 0; y < 7; ++y)
      for (int dx = 0; dx < 5; ++dx)
        if ((bits[y] & (1u << (4 - dx))) && x + dx < WIDTH && ys[row] + y < HEIGHT)
          pixel(x + dx, ys[row] + y);
    ++col;
  }
  for (int x = 1; x < WIDTH - 1; ++x) pixel(x, 10);
}
}  // namespace hioc_oled
