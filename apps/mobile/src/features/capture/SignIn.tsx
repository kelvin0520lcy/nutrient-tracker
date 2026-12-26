import { useEffect, useState, useRef } from "react";
import { TextInput, Text, View } from "react-native";
import type { Login, Scanner } from "./model";
import { Action, styles as s } from "../../ui/controls";
export function SignIn({
  login,
  done,
}: {
  login: Login;
  done: (scan: Scanner) => void;
}) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  const [busy, lock] = useState(false),
    [failed, fail] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  async function submit() {
    if (active.current) return;
    const op = new AbortController();
    active.current = op;
    lock(true);
    fail(false);
    const timeout = setTimeout(() => op.abort(), 10000);
    try {
      const scan = await login(email, password, op.signal);
      if (!op.signal.aborted) done(scan);
    } catch {
      fail(true);
    } finally {
      clearTimeout(timeout);
      active.current = null;
      setPassword("");
      lock(false);
    }
  }
  return (
    <View style={s.card}>
      <Text style={s.heading}>Pilot sign-in</Text>
      <Text style={s.note}>
        Stay signed in on this device. Meal photos will be sent automatically to
        OpenAI via Supabase. Labels still require confirmation. Sign out in
        Settings.
      </Text>
      <TextInput
        style={s.field}
        keyboardType="email-address"
        accessibilityLabel="Email"
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCorrect={false}
        autoCapitalize="none"
      />
      <TextInput
        style={s.field}
        secureTextEntry
        accessibilityLabel="Password"
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
      />
      {failed && (
        <Text accessibilityRole="alert" style={s.note}>
          Couldn’t sign in. Check your connection or account.
        </Text>
      )}
      <Action
        title={busy ? "Signing in…" : "Sign in"}
        disabled={busy || !email.trim() || !password}
        onPress={submit}
      />
    </View>
  );
}
