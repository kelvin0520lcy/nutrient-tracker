// Compile against Expo's actual SQLCipher amalgamation. Only disposable test data.
#include "sqlite3.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void check(int ok, const char *step) {
  if (!ok) {
    fprintf(stderr, "SQLCipher failure at %s\n", step);
    exit(1);
  }
}

static sqlite3 *open_with(const char *file, char digit) {
  sqlite3 *db = NULL;
  check(exsqlite3_open(file, &db) == SQLITE_OK, "open");
  char hex[65] = {0}, pragma[100];
  memset(hex, digit, 64);
  snprintf(pragma, sizeof(pragma), "PRAGMA key = \"x'%s'\"", hex);
  check(exsqlite3_exec(db, pragma, NULL, NULL, NULL) == SQLITE_OK, "key");
  return db;
}

int main(int argc, char **argv) {
  check(argc == 2, "temporary file");
  sqlite3 *db = open_with(argv[1], 'a');
  check(exsqlite3_exec(db, "CREATE TABLE test (kcal INTEGER); INSERT INTO test VALUES (240)",
                        NULL, NULL, NULL) == SQLITE_OK, "write");
  exsqlite3_close(db);

  db = open_with(argv[1], 'b');
  check(exsqlite3_exec(db, "SELECT count(*) FROM sqlite_master", NULL, NULL, NULL)
        == SQLITE_NOTADB, "wrong key rejection");
  exsqlite3_close(db);

  db = open_with(argv[1], 'a');
  exsqlite3_stmt *stmt = NULL;
  check(exsqlite3_prepare_v2(db, "SELECT kcal FROM test", -1, &stmt, NULL) == SQLITE_OK, "reopen");
  check(exsqlite3_step(stmt) == SQLITE_ROW && exsqlite3_column_int(stmt, 0) == 240, "preservation");
  exsqlite3_finalize(stmt);
  exsqlite3_close(db);
  puts("SQLCipher passed: wrong key rejected, original data recovered.");
  return 0;
}
