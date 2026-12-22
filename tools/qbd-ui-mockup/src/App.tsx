import { FloatingIndicator, Notification, SegmentedControl, Transition, UnstyledButton } from "@mantine/core";
import { useCallback, useEffect, useRef, useState } from "react";
import { newTopic, SEED, type Role, type Topic } from "./data";
import NewTopic from "./screens/NewTopic";
import System from "./screens/System";
import TopicView from "./screens/Topic";
import Topics from "./screens/Topics";

const NAV: [string, string][] = [["topics", "Đề tài"], ["new", "Đề tài mới"], ["system", "Hệ thống"]];
const readHash = () => location.hash.slice(1) || "topics";

export default function App() {
  const [hash, setHash] = useState(readHash);
  const [topics, setTopics] = useState<Topic[]>(SEED);
  const [role, setRole] = useState<Role>("researcher");
  const [message, setMessage] = useState("");
  const timer = useRef(0);
  const [nav, setNav] = useState<HTMLElement | null>(null);
  const [links, setLinks] = useState<Record<string, HTMLButtonElement>>({});

  useEffect(() => {
    const onHash = () => { setHash(readHash()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const toast = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 2600);
  }, []);
  const update = useCallback(
    (id: string, change: (t: Topic) => Topic) => setTopics((all) => all.map((t) => (t.id === id ? change(t) : t))),
    [],
  );

  const [screen, id] = hash.split("/");
  const topic = screen === "topic" ? topics.find((t) => t.id === id) : undefined;
  const active = screen === "new" || screen === "system" ? screen : "topics";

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
        <div className="role">
          <span>Xem với vai</span>
          <SegmentedControl
            orientation="vertical"
            fullWidth
            value={role}
            onChange={(v) => setRole(v as Role)}
            data={[{ value: "researcher", label: "Nghiên cứu viên" }, { value: "head", label: "Trưởng bộ phận" }]}
          />
          <small>Bản mẫu để duyệt thiết kế. Không lưu gì.</small>
        </div>
      </aside>

      <main key={topic ? topic.id : active} className="enter">
        {topic ? (
          <TopicView topic={topic} role={role} update={update} toast={toast} />
        ) : active === "new" ? (
          <NewTopic
            onCreate={(name, substance, form, market) => {
              const created = `t${topics.length + 1}`;
              setTopics((all) => [newTopic(created, name, substance, form, market), ...all]);
              location.hash = `topic/${created}`;
            }}
          />
        ) : active === "system" ? (
          <System />
        ) : (
          <Topics topics={topics} />
        )}
      </main>

      <Transition mounted={!!message} transition="slide-up" duration={200}>
        {(style) => (
          <Notification className="toast" style={style} withCloseButton={false} withBorder role="status">
            {message}
          </Notification>
        )}
      </Transition>
    </div>
  );
}
