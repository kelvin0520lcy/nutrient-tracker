import { Directory, File } from "expo-file-system";
import { digestStringAsync, CryptoDigestAlgorithm } from "expo-crypto";
import { openDatabaseSync } from "expo-sqlite";
import { type Archive } from "../book";
import { type Connection, migrate } from "./database";
import { csv, dump, maxBytes, prepare, restore } from "./backup";
import { backupSchema } from "./schema";

const digest = (data: string) =>
  digestStringAsync(CryptoDigestAlgorithm.SHA256, data);
export function archive(db: Connection, reset: () => Promise<void>): Archive {
  return {
    reset,
    async exportFile(format) {
      const snapshot = dump(db);
      let data: string;
      if (format === "json") {
        backupSchema.parse(snapshot);
        const checksum = await digest(JSON.stringify(snapshot));
        data = JSON.stringify({ checksum, snapshot });
        if (new TextEncoder().encode(data).length > maxBytes)
          throw Error("Backup exceeds 5 MB.");
      } else data = csv(snapshot);
      const directory = await Directory.pickDirectoryAsync();
      const filename = "DailyPlate-" + Date.now() + "." + format;
      const file = directory.createFile(
        filename,
        format === "json" ? "application/json" : "text/csv",
      );
      await file.write(data);
      if ((await file.text()) !== data) throw Error("Check export");
      return true;
    },
    async pick() {
      const selected = await File.pickFileAsync({});
      if (selected.canceled) return null;
      const file = selected.result;
      if (!file.size || file.size > maxBytes) throw Error("File size");
      const envelope = JSON.parse(await file.text());
      const text = JSON.stringify(envelope.snapshot);
      if (!text || (await digest(text)) !== envelope.checksum)
        throw Error("Corrupt backup");
      const scratch = openDatabaseSync(":memory:", { useNewConnection: true });
      try {
        scratch.execSync("PRAGMA temp_store=MEMORY");
        migrate(scratch);
        const data = prepare(text, scratch);
        return {
          count: data.meals.length,
          orders: new Set(data.orders.map((o) => o.id)).size,
          goals: data.goals.length,
          apply: () => restore(db, data),
        };
      } finally {
        scratch.closeSync();
      }
    },
  };
}
