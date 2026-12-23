import { Alert, FloatingIndicator, Loader, Tabs, Tooltip } from "@mantine/core";
import { useState } from "react";

export function PageHead(props: { title: string; sub: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="pagehead">
      <div>
        <h1>{props.title}</h1>
        <p>{props.sub}</p>
      </div>
      {props.children}
    </header>
  );
}

export function Waiting({ error }: { error?: string }) {
  return error ? <Alert color="red" role="alert">{error}</Alert> : <Loader aria-label="Đang tải" />;
}

export const chapterOf = (id: string) => id.split(".").slice(0, 3).join(".");

export type Chapter = { id: string; title: string; leaves: string[] };

/** Each P.2 chapter as a block sized by its number of sections, filled by how many have data. */
export function ChapterMap(props: {
  state: Record<string, string>; chapters?: Chapter[]; onPick?: (id: string) => void;
}) {
  const chapters: Chapter[] =
    props.chapters ??
    [...new Set(Object.keys(props.state).map(chapterOf))].map((id) => ({
      id, title: "", leaves: Object.keys(props.state).filter((x) => chapterOf(x) === id),
    }));
  return (
    <div className={props.onPick ? "chapters" : "chapters mini"}>
      {chapters.map((c) => {
        const done = c.leaves.filter((id) => props.state[id] === "covered").length;
        const body = (
          <>
            <span className="bar"><span style={{ width: `${(done / c.leaves.length) * 100}%` }} /></span>
            {props.onPick && (
              <>
                <b>{c.title}</b>
                <span className="of">{done}/{c.leaves.length} mục đủ</span>
              </>
            )}
          </>
        );
        const style = { flexGrow: Math.max(c.leaves.length, 3) };
        if (!props.onPick) return <div key={c.id} style={style}>{body}</div>;
        const target = c.leaves.find((id) => props.state[id] !== "covered") ?? c.leaves[0];
        return (
          <Tooltip key={c.id} label={done === c.leaves.length ? "Đủ dữ liệu" : "Mở mục còn thiếu đầu tiên"} withArrow>
            <button type="button" style={style} onClick={() => props.onPick!(target)}>{body}</button>
          </Tooltip>
        );
      })}
    </div>
  );
}

export function SlidingTabs(props: {
  value: string; onChange: (v: string) => void; items: [string, string][]; children?: React.ReactNode;
}) {
  const [list, setList] = useState<HTMLDivElement | null>(null);
  const [tabs, setTabs] = useState<Record<string, HTMLButtonElement>>({});
  return (
    <Tabs variant="none" value={props.value} onChange={(v) => v && props.onChange(v)}>
      <Tabs.List ref={setList} className="tablist">
        {props.items.map(([value, label]) => (
          <Tabs.Tab
            key={value}
            value={value}
            className="tab"
            ref={(node: HTMLButtonElement | null) => {
              if (node && tabs[value] !== node) setTabs((t) => ({ ...t, [value]: node }));
            }}
          >
            {label}
          </Tabs.Tab>
        ))}
        <FloatingIndicator target={tabs[props.value]} parent={list} className="tabmark" />
      </Tabs.List>
      {props.children}
    </Tabs>
  );
}
