#!/usr/bin/env bash
# Build core Rust ke WASM dan taruh di site/. Butuh rustup target wasm32-unknown-unknown.
set -euo pipefail
cd "$(dirname "$0")"
[ -f "$HOME/.cargo/env" ] && . "$HOME/.cargo/env"
cargo build --manifest-path core/Cargo.toml --release --target wasm32-unknown-unknown
cp core/target/wasm32-unknown-unknown/release/unicornticlite_core.wasm site/core.wasm
ls -l site/core.wasm
