cmake_minimum_required(VERSION 3.22)

# The WĀV plugin (VST3, and AU on a Mac) and desktop app: a native window around the web app in this repository. See README.md.
set(CMAKE_OSX_DEPLOYMENT_TARGET "11.0" CACHE STRING "")
set(CMAKE_OSX_ARCHITECTURES "arm64;x86_64" CACHE STRING "")
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>") # nothing extra to install on Windows
project(WavPlugin VERSION 0.1.0 LANGUAGES C CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

set(JUCE_VERSION 9.0.7)
set(JUCE_PATH "" CACHE PATH "A JUCE checkout to use instead of downloading one")
if(JUCE_PATH)
    add_subdirectory("${JUCE_PATH}" JUCE EXCLUDE_FROM_ALL)
else()
    include(FetchContent)
    FetchContent_Declare(JUCE GIT_REPOSITORY https://github.com/juce-framework/JUCE.git GIT_TAG ${JUCE_VERSION} GIT_SHALLOW ON)
    FetchContent_MakeAvailable(JUCE)
endif()

# The built web app, packed into one file that is compiled into the plugin, so it opens without a connection.
set(WEB_DIST "${CMAKE_CURRENT_SOURCE_DIR}/../dist")
if(NOT EXISTS "${WEB_DIST}/index.html")
    message(FATAL_ERROR "Build the web app first: run `npm ci` and `npm run build` in the repository's root")
endif()
file(GLOB_RECURSE WEB_FILES CONFIGURE_DEPENDS "${WEB_DIST}/*")
set(WEB_ZIP "${CMAKE_CURRENT_BINARY_DIR}/web.zip")
add_custom_command(OUTPUT "${WEB_ZIP}"
    COMMAND "${CMAKE_COMMAND}" -E tar cf "${WEB_ZIP}" --format=zip .
    WORKING_DIRECTORY "${WEB_DIST}" DEPENDS ${WEB_FILES} VERBATIM)
juce_add_binary_data(WavWeb HEADER_NAME WavWeb.h NAMESPACE WavWeb SOURCES "${WEB_ZIP}")

juce_add_plugin(Wav
    PRODUCT_NAME "WAV Visuals"
    COMPANY_NAME "WAV"
    BUNDLE_ID "app.wav.visuals"
    PLUGIN_MANUFACTURER_CODE Wavv
    PLUGIN_CODE Wvis
    FORMATS VST3 AU Standalone
    IS_SYNTH FALSE
    NEEDS_MIDI_INPUT FALSE
    NEEDS_MIDI_OUTPUT FALSE
    EDITOR_WANTS_KEYBOARD_FOCUS TRUE
    VST3_CATEGORIES Fx Analyzer
    AU_MAIN_TYPE kAudioUnitType_Effect
    ICON_BIG "${CMAKE_CURRENT_SOURCE_DIR}/../public/icon-512.png"
    MICROPHONE_PERMISSION_ENABLED TRUE
    MICROPHONE_PERMISSION_TEXT "WAV listens to the input you choose so the picture can move with it."
    CAMERA_PERMISSION_ENABLED TRUE
    CAMERA_PERMISSION_TEXT "WAV uses the camera when you pick a camera look."
    NEEDS_WEB_BROWSER TRUE
    NEEDS_WEBVIEW2 TRUE)

target_sources(Wav PRIVATE Source/PluginProcessor.cpp Source/PluginEditor.cpp)
target_compile_definitions(Wav PUBLIC
    JUCE_WEB_BROWSER=1
    JUCE_USE_CURL=0
    JUCE_USE_WIN_WEBVIEW2_WITH_STATIC_LINKING=1
    JUCE_VST3_CAN_REPLACE_VST2=0)
target_link_libraries(Wav
    PRIVATE WavWeb juce::juce_audio_utils juce::juce_gui_extra
    PUBLIC juce::juce_recommended_config_flags juce::juce_recommended_lto_flags juce::juce_recommended_warning_flags)

# A small stand-in for a music program that loads the finished VST3 and tests it. See README.md.
option(WAV_BUILD_CHECK "Build the plugin check" OFF)
if(WAV_BUILD_CHECK)
    juce_add_gui_app(WavCheck PRODUCT_NAME "WavCheck")
    target_sources(WavCheck PRIVATE Check/Check.cpp)
    target_compile_definitions(WavCheck PRIVATE JUCE_PLUGINHOST_VST3=1 JUCE_WEB_BROWSER=0 JUCE_USE_CURL=0)
    target_link_libraries(WavCheck PRIVATE juce::juce_audio_processors juce::juce_gui_basics
        PUBLIC juce::juce_recommended_config_flags juce::juce_recommended_warning_flags)
endif()
