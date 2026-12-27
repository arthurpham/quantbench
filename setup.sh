#!/bin/sh
set -eu
dir=.cache/QuantLib
if [ ! -d "$dir" ]; then
    git clone --depth 1 --branch v1.38 https://github.com/lballabio/QuantLib.git "$dir"
fi
test "$(git -C "$dir" rev-parse HEAD)" = 0eef52ee6f33c83d3bb92ffea093f94895aa5826
test -z "$(git -C "$dir" status --porcelain)"
