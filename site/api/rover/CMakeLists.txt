# SPDX-FileCopyrightText: 2026 benoitfragit
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# The rover, built against an installed PPOStudio:
#   cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH=<where PPOStudio is installed>
#   cmake --build build --config Release
cmake_minimum_required(VERSION 3.21)
project(Rover LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

# The game: a library that ppokit-run loads. It knows nothing about PPO.
add_library(rover_environment SHARED environment.cpp)
target_link_libraries(rover_environment PRIVATE PPOKit::Core)
set_target_properties(rover_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
# Writes rover_layout.hpp from task.json, again whenever task.json changes.
ppokit_bind_task_contract(TARGET rover_environment TASK task.json HEADER rover_layout.hpp)

# ppokit-run and Studio look for the libraries beside project.json.
add_custom_target(rover_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different "$<TARGET_FILE:rover_environment>"
        "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS rover_environment
    COMMENT "Copying the libraries beside project.json"
    VERBATIM)
