@echo off
setlocal
rem Never run a git or sh that the open project ships.
set "NoDefaultCurrentDirectoryInExePath=1"
set "PRODUCK_SH="
for %%S in (sh.exe) do set "PRODUCK_SH=%%~$PATH:S"
if not defined PRODUCK_SH for /f "delims=" %%G in ('git --exec-path 2^>nul') do set "PRODUCK_SH=%%G/../../../bin/sh.exe"
if not exist "%PRODUCK_SH%" (echo Produck: Git Bash not found. Install Git for Windows, then restart your terminal. 1>&2 & exit /b 1)
"%PRODUCK_SH%" %*
