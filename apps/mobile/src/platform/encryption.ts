interface Vault {
  read(): Promise<string | null>;
  generate(): string;
  store(key: string): Promise<void>;
}
function checked(key: string | null) {
  if (!key || !/^[a-f0-9]{64}$/.test(key)) throw Error("Diary key unavailable");
  return key;
}
export async function getKey(exists: boolean, vault: Vault) {
  if (exists) return checked(await vault.read());
  const key = checked(vault.generate());
  await vault.store(key);
  return key;
}
interface CipherConnection {
  execSync(sql: string): void;
  getFirstSync(sql: string): unknown;
}
export function unlock(db: CipherConnection, key: string) {
  const hex = checked(key);
  const row = db.getFirstSync("PRAGMA cipher_version") as {
    cipher_version?: string;
  } | null;
  if (!row?.cipher_version) throw Error("SQLCipher unavailable");
  // PRAGMA does not support bindings. Only a strictly validated 32-byte hex key is accepted.
  db.execSync(`PRAGMA key = "x'${hex}'"`);
  db.getFirstSync("SELECT count(*) FROM sqlite_master");
}
