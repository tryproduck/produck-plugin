#!/usr/bin/env node
import { install } from "./install.mjs";

process.exitCode = await install({
  args: process.argv.slice(2),
  directory: process.cwd(),
  // oxlint-disable-next-line local/no-restricted-syntax -- the installer runs before any configuration exists
  env: process.env,
  input: process.stdin,
  output: process.stdout,
});
