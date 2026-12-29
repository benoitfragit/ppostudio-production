cmake_minimum_required(VERSION 3.21)
project(Drone LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
find_package(PPOStudio CONFIG REQUIRED)

# The library that PPOStudio loads.
add_library(drone_environment SHARED environment.cpp)
target_link_libraries(drone_environment PRIVATE PPOKit::Core)
set_target_properties(drone_environment PROPERTIES CXX_VISIBILITY_PRESET hidden PREFIX "")
ppokit_bind_task_contract(TARGET drone_environment TASK task.json HEADER drone_layout.hpp)

# The picture. It is optional: without it the AI trains the same, but you cannot watch it.
add_library(drone_visualiser MODULE visualiser.cpp)
target_link_libraries(drone_visualiser PRIVATE PPOKit::ComponentSdk PPOKit::Live)
set_target_properties(drone_visualiser PROPERTIES CXX_VISIBILITY_PRESET hidden VISIBILITY_INLINES_HIDDEN ON PREFIX "")

# PPOStudio looks for the libraries beside project.json.
add_custom_target(drone_libraries ALL
    COMMAND "${CMAKE_COMMAND}" -E copy_if_different "$<TARGET_FILE:drone_environment>"
        "$<TARGET_FILE:drone_visualiser>" "$<TARGET_FILE:ppokit_graph_network>" "${CMAKE_CURRENT_SOURCE_DIR}"
    DEPENDS drone_environment drone_visualiser
    VERBATIM)

# Your own program. It needs agent.h, which the export command writes after the training.
if(EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/agent.h")
    add_executable(fly fly.cpp)
    set_target_properties(fly PROPERTIES RUNTIME_OUTPUT_DIRECTORY "$<1:${CMAKE_CURRENT_SOURCE_DIR}>")
endif()
