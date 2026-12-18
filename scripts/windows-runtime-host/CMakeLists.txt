cmake_minimum_required(VERSION 3.20)
# Windows 进程工具集：
#   - quin-runtime-host：CLI 进程组 Job 托管主程序（suspended 创建 + 内核 Job 归属）。
#   - quin-installer-process-helper：安装器按路径核验并关闭旧版本进程。
#   - quin-update-signature：更新安装包验签器（WinVerifyTrust，随包分发、不参与默认构建）。
# 两个 acceptance/fixture 目标不参与默认构建，只在原生验收里显式 --target。
project(quin_windows_runtime_tools LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_MSVC_RUNTIME_LIBRARY "MultiThreaded$<$<CONFIG:Debug>:Debug>")
add_executable(quin-runtime-host main.cpp)
add_executable(quin-runtime-host-acceptance EXCLUDE_FROM_ALL acceptance.cpp)
add_executable(quin-installer-process-helper installer-process-helper.cpp)
add_executable(quin-update-signature EXCLUDE_FROM_ALL update-signature.cpp)
target_link_libraries(quin-update-signature PRIVATE wintrust crypt32)
add_executable(quin-installer-process-fixture EXCLUDE_FROM_ALL installer-process-fixture.cpp)
target_link_libraries(quin-installer-process-fixture PRIVATE advapi32)
foreach(target quin-runtime-host quin-runtime-host-acceptance quin-installer-process-helper quin-installer-process-fixture quin-update-signature)
  if(MSVC)
    target_compile_options(${target} PRIVATE /W4 /utf-8)
  else()
    target_compile_options(${target} PRIVATE -Wall -Wextra)
    target_link_options(${target} PRIVATE -municode -static)
  endif()
endforeach()
