# Makes the library a component of ESP-IDF: put this folder in 'components', or add it with the component manager.
file(GLOB sources src/epixo/*.cpp src/epixo/parts/*.cpp src/epixo/inputs/*.cpp)
if(ESP_PLATFORM)
  idf_component_register(SRCS ${sources} INCLUDE_DIRS src REQUIRES esp_timer esp_lcd)
else()
  # Anywhere else it is a plain library. Give it a clock: extern "C" uint32_t epx_millis();
  cmake_minimum_required(VERSION 3.13)
  project(Epixo CXX)
  add_library(epixo ${sources})
  target_include_directories(epixo PUBLIC src)
  target_compile_features(epixo PUBLIC cxx_std_11)
endif()
