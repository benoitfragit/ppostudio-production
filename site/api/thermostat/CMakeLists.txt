cmake_minimum_required(VERSION 3.21)
project(Thermostat LANGUAGES CXX)
find_package(PPOStudio CONFIG REQUIRED)

add_executable(thermostat main.cpp)
target_link_libraries(thermostat PRIVATE PPOKit::Host)

# The program goes beside task.json, with every generator of CMake.
set_target_properties(thermostat PROPERTIES RUNTIME_OUTPUT_DIRECTORY "$<1:${CMAKE_CURRENT_SOURCE_DIR}>")
if (WIN32)
    # Windows looks for the DLLs beside the program.
    add_custom_command(TARGET thermostat POST_BUILD
        COMMAND "${CMAKE_COMMAND}" -E copy_if_different
            $<TARGET_RUNTIME_DLLS:thermostat> $<TARGET_FILE_DIR:thermostat>
        COMMAND_EXPAND_LISTS)
endif()
