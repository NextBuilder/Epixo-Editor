// Touch from anywhere else: your own code, or a library made for the board.
//   epx::AnyTouch touch([](int& x, int& y) { return board.getTouch(&x, &y); });
#pragma once
#include "../screen.h"

namespace epx {

class AnyTouch : public TouchInput {
 public:
  typedef bool (*Read)(int& x, int& y);
  explicit AnyTouch(Read f) : f_(f) {}
  bool read(int& x, int& y) override { return f_(x, y); }

 private:
  Read f_;
};

}  // namespace epx
