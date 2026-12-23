import { Alert, Button, FloatingIndicator, UnstyledButton } from "@mantine/core";
import { useCallback, useEffect, useState } from "react";
import { post, session, SIGNED_OUT, type Session } from "./api";
import Login from "./screens/Login";
import NewTopic from "./screens/NewTopic";
import SystemView from "./screens/System";
import TopicView from "./screens/Topic";
import Topics from "./screens/Topics";
import { Waiting } from "./ui";

const NAV: [string, string][] = [["topics", "Đề tài"], ["new", "Đề tài mới"], ["system", "Hệ thống"]];
const readHash = () => location.hash.slice(1) || "topics";

export default function App() {
  const [hash, setHash] = useState(readHash);
  const [me, setMe] = useState<Session>();
  const [error, setError] = useState("");
  const [nav, setNav] = useState<HTMLElement | null>(null);
  const [links, setLinks] = useState<Record<string, HTMLButtonElement>>({});

  const refresh = useCallback(
    () => session().then((s) => { setMe(s); setError(""); }, (e: Error) => setError(e.message)),
    [],
  );
  useEffect(() => { refresh(); }, [refresh]);
  // Another tab may have signed in or out; ask again when this one is looked at or refused.
  useEffect(() => {
    window.addEventListener("focus", refresh);
    window.addEventListener(SIGNED_OUT, refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener(SIGNED_OUT, refresh);
    };
  }, [refresh]);
  useEffect(() => {
    const onHash = () => { setHash(readHash()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (!me) return <main><Waiting error={error} /></main>;
  if (!me.user) return <Login label={me.label} onDone={refresh} />;

  const [screen, id, run] = hash.split("/");
  const active = screen === "new" || screen === "system" ? screen : "topics";
  const logout = () =>
    post("logout").then(refresh, (e: Error) => setError(`Chưa đăng xuất được. ${e.message}`));

  return (
    <div className="shell">
      <aside className="rail">
        <a className="brand" href="#topics">QbD <b>P.2</b></a>
        <nav ref={setNav} aria-label="Chính">
          {NAV.map(([key, label]) => (
            <UnstyledButton
              key={key}
              className="navitem"
              data-on={active === key || undefined}
              aria-current={active === key ? "page" : undefined}
              ref={(node: HTMLButtonElement | null) => {
                if (node && links[key] !== node) setLinks((l) => ({ ...l, [key]: node }));
              }}
              onClick={() => (location.hash = key)}
            >
              {label}
            </UnstyledButton>
          ))}
          <FloatingIndicator target={links[active]} parent={nav} className="navmark" />
        </nav>
        <div className="who-am-i">
          <span><b>{me.user.name}</b><br />{me.user.roleText}</span>
          <Button variant="default" size="xs" onClick={logout}>Đăng xuất</Button>
        </div>
      </aside>

      <main key={screen === "topic" ? id : active} className="enter">
        {error && <Alert color="red" role="alert" mb="md">{error}</Alert>}
        {screen === "topic" ? (
          <TopicView id={id} run={run} />
        ) : active === "new" ? (
          <NewTopic me={me.user.name} />
        ) : active === "system" ? (
          <SystemView />
        ) : (
          <Topics />
        )}
        <p className="label">{me.label}</p>
      </main>
    </div>
  );
}
