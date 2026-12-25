#!/bin/sh
set -eu
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
source_dir=node_modules/expo-sqlite/vendor/sqlcipher
case $(uname) in
  Darwin) set -- -DSQLCIPHER_CRYPTO_CC -framework Security -framework Foundation ;;
  Linux) set -- -DSQLCIPHER_CRYPTO_OPENSSL -lcrypto -lpthread -ldl -lm ;;
  *) echo "Run on macOS or Linux"; exit 1 ;;
esac
cc -I"$source_dir" -DSQLITE_TEMP_STORE=2 -DSQLITE_HAS_CODEC=1 -DNDEBUG \
  -DSQLITE_EXTRA_INIT=sqlcipher_extra_init -DSQLITE_EXTRA_SHUTDOWN=sqlcipher_extra_shutdown \
  "$source_dir/sqlite3.c" tools/test-cipher.c "$@" -o "$dir/test"
"$dir/test" "$dir/synthetic.db"
