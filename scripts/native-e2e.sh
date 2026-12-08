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

metro=""
trap '[ -n "$metro" ] && kill "$metro" 2>/dev/null || true' EXIT

# `expo start --<platform>` installs Expo Go when the device has none, then
# opens the project in it. On a fresh simulator the first launch of Expo Go
# can outlast the time the command waits for it, and the command then exits;
# the next attempt finds Expo Go installed and warm.
for attempt in 1 2 3; do
  EXPO_PUBLIC_STORYBOOK_ENABLED=true EXPO_NO_TELEMETRY=1 \
    npx expo start "--$platform" --port "$port" >"$output/metro-$attempt.log" 2>&1 &
  metro=$!

  echo "Waiting for the first bundle (attempt $attempt)..."
  for _ in $(seq 1 180); do
    if grep -q "Bundled" "$output/metro-$attempt.log"; then
      bundled=1
      break
    fi
    if ! kill -0 "$metro" 2>/dev/null; then
      break
    fi
    sleep 5
  done

  if [ -n "${bundled:-}" ]; then
    break
  fi

  echo "Metro stopped before it served a bundle. The end of its log:" >&2
  tail -n 20 "$output/metro-$attempt.log" >&2
  kill "$metro" 2>/dev/null || true
  metro=""
done

if [ -z "${bundled:-}" ]; then
  exit 1
fi

for flow in warmup interactions; do
  maestro test \
    --test-output-dir "$output" \
    -e "APP_ID=$app_id" \
    -e "BASE=$base" \
    "e2e/native/$flow.yaml"
done
