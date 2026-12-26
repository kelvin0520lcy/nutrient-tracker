import * as SQLite from "expo-sqlite";
import { File } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import { getRandomBytesAsync } from "expo-crypto";
import { getKey, unlock } from "./encryption";
import { migrate, repository } from "./database";

import { library, targets } from "./records";
import { archive } from "./files";
import type { Book } from "../book";

const sessionSlot = "daily-plate.scan.refresh.v1";
export const scanVault = {
  read: () => SecureStore.getItem(sessionSlot),
  write: (value: string) =>
    SecureStore.setItem(sessionSlot, value, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    }),
};
const name = "daily-plate.db";
const slot = "daily-plate.database.v1";
export async function openDiary(): Promise<Book> {
  const file = new File(
    "file://" + SQLite.defaultDatabaseDirectory + "/" + name,
  );
  const exists = file.exists;
  if (!exists) scanVault.write("");
  const bytes = exists ? null : await getRandomBytesAsync(32);
  const key = await getKey(exists, {
    read: () => SecureStore.getItemAsync(slot),
    generate: () =>
      Array.from(bytes!, (b) => b.toString(16).padStart(2, "0")).join(""),
    store: (key) =>
      SecureStore.setItemAsync(slot, key, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
  });
  const db = SQLite.openDatabaseSync(name, { useNewConnection: true });
  try {
    unlock(db, key);
    migrate(db);
    return {
      diary: repository(db),
      library: library(db),
      goals: targets(db),
      archive: archive(db, async () => {
        try {
          scanVault.write("");
        } finally {
          db.closeSync();
        }
        SQLite.deleteDatabaseSync(name);
        await SecureStore.deleteItemAsync(slot);
      }),
    };
  } catch (error) {
    db.closeSync();
    throw error;
  }
}
