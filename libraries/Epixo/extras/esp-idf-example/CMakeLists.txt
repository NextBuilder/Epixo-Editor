cmake_minimum_required(VERSION 3.16)
# The library sits two folders up. In your own project, put it in 'components' instead.
set(EXTRA_COMPONENT_DIRS ${CMAKE_CURRENT_LIST_DIR}/../..)
include($ENV{IDF_PATH}/tools/cmake/project.cmake)
project(epixo_example)
