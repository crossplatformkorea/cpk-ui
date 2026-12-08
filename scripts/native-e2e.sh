#!/usr/bin/env bash

# Native End-to-End Run
#
# Starts the on-device Storybook in Expo Go on the emulator or simulator that
# is already booted, and runs the Maestro flow in e2e/native against it. CI
# uses it (.github/workflows/native-e2e.yml); it works the same on a
# development machine.
#
# Usage: bash scripts/native-e2e.sh <android|ios>
#   NATIVE_E2E_OUTPUT  Where the logs and the screenshots go
#                      (default: native-e2e-output).
# Requires: a booted emulator or simulator, and Maestro on the PATH.

set -euo pipefail

platform="${1:-}"
output="${NATIVE_E2E_OUTPUT:-native-e2e-output}"
port=8081

case "$platform" in
  android)
    app_id=host.exp.exponent
    # The emulator reaches the machine that runs Metro at this address.
    base="exp://10.0.2.2:$port/--/"
    ;;
  ios)
    app_id=host.exp.Exponent
    base="exp://127.0.0.1:$port/--/"
    ;;
  *)
    echo "Usage: bash scripts/native-e2e.sh <android|ios>" >&2
    exit 2
    ;;
esac

mkdir -p "$output"

# `expo start --<platform>` installs Expo Go when the device has none, then
# opens the project in it.
EXPO_PUBLIC_STORYBOOK_ENABLED=true EXPO_NO_TELEMETRY=1 \
  npx expo start "--$platform" --port "$port" >"$output/metro.log" 2>&1 &
metro=$!
trap 'kill "$metro" 2>/dev/null || true' EXIT

echo "Waiting for the first bundle..."
for _ in $(seq 1 180); do
  if grep -q "Bundled" "$output/metro.log"; then
    bundled=1
    break
  fi
  if ! kill -0 "$metro" 2>/dev/null; then
    break
  fi
  sleep 5
done

if [ -z "${bundled:-}" ]; then
  echo "Metro did not serve a bundle. The end of its log:" >&2
  tail -n 60 "$output/metro.log" >&2
  exit 1
fi

for flow in warmup interactions; do
  maestro test \
    --test-output-dir "$output" \
    -e "APP_ID=$app_id" \
    -e "BASE=$base" \
    "e2e/native/$flow.yaml"
done
