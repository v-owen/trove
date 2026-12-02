#!/bin/sh
set -eu

image=/mnt/d/Trove/trove-storage.ext4
mountpoint=/mnt/wsl/trove-ssd

test -f "$image"
mkdir -p "$mountpoint"
if ! mountpoint -q "$mountpoint"; then
  mount -o loop "$image" "$mountpoint"
fi

device=$(findmnt -n -o SOURCE --mountpoint "$mountpoint")
test "$(losetup -n -O BACK-FILE "$device")" = "$image"
mkdir -p "$mountpoint/postgres"
