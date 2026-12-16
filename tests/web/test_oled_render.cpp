#include "../../config/examples/hioc-oled-render.h"
#include <cassert>
#include <set>
#include <utility>
#include <string>
using namespace hioc_oled;
int main() {
  assert(valid_ipv4("192.168.100.100"));
  assert(valid_ipv4("255.255.255.255"));
  for (auto ip : {"", "0.0.0.0", "999.1.1.1", "1.2.3", "1.2.3.4.5", "1..2.3", "fe80::1", "SECRET", "1.2.3.4\n"})
    assert(!valid_ipv4(ip));
  const auto boot = snapshot("1.0.0-rc.11", false, "SECRET", false, false, false, 0);
  assert(boot.find("IP -") != std::string::npos && boot.find("RADIO INIT") != std::string::npos);
  assert(boot.find("SECRET") == std::string::npos);
  const auto live = snapshot("1.0.0-rc.11", true, "192.168.100.100", true, true, false, 12);
  assert(live.find("IP 192.168.100.100") != std::string::npos);
  assert(live.find("WIFI OK  API OK") != std::string::npos);
  assert(live.find("RADIO PRETE") != std::string::npos && live.find("IO REGISTRES: 12") != std::string::npos);
  assert(snapshot("1", true, "1.2.3.4", false, true, true, 1).find("RADIO DEFAUT") != std::string::npos);
  assert(snapshot("1", true, "invalid", false, false, true, 0).find("RADIO DEFAUT") != std::string::npos);
  std::set<std::pair<int,int>> points;
  draw(live,[&](int x,int y){assert(x>=0&&x<128&&y>=0&&y<64);points.emplace(x,y);});
  assert(points.size()>250);
  assert(points.count({1,10})==1);
  draw(std::string(500,'W')+"\n"+std::string(500,'X')+"\n\n\n\n\n\nextra",
       [&](int x,int y){assert(x>=0&&x<128&&y>=0&&y<64);});
  assert(glyph('a')==glyph('A'));
}
