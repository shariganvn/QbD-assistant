import { Alert, Button, Paper, PasswordInput, Stack, TextInput } from "@mantine/core";
import { useState } from "react";
import { post } from "../api";

export default function Login({ label, onDone }: { label: string; onDone: () => void }) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    post("login", { name, password })
      .then(onDone, (failed: Error) => setError(failed.message))
      .finally(() => setBusy(false));
  };
  return (
    <main className="login enter">
      <h1>QbD P.2</h1>
      <Paper withBorder p="xl" mt="md" component="form" onSubmit={submit}>
        <Stack>
          {error && <Alert color="red" role="alert">{error}</Alert>}
          <TextInput label="Tên" autoComplete="username" required value={name} onChange={(e) => setName(e.currentTarget.value)} />
          <PasswordInput label="Mật khẩu" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.currentTarget.value)} />
          <Button type="submit" loading={busy}>Đăng nhập</Button>
          <p className="muted">Tài khoản do quản trị tạo bằng lệnh user-add.</p>
        </Stack>
      </Paper>
      <p className="label">{label}</p>
    </main>
  );
}
