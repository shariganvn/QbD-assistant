import { Badge, FloatingIndicator, Tabs, Tooltip } from "@mantine/core";
import { useState } from "react";
import { CHAPTERS, doneIn, type Status } from "./data";

export function FakeData() {
  return <Badge variant="light" color="yellow" tt="none">Dữ liệu giả</Badge>;
}

export function PageHead(props: { title: string; sub: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="pagehead">
      <div>
        <h1>{props.title}</h1>
        <p>{props.sub} <FakeData /></p>
      </div>
      {props.children}
    </header>
  );
}

/** Each P.2 chapter as a block sized by its number of sections, filled by how many have data. */
export function ChapterMap(props: { state: Record<string, Status>; onPick?: (id: string) => void }) {
  return (
    <div className={props.onPick ? "chapters" : "chapters mini"}>
      {CHAPTERS.map((c) => {
        const done = doneIn(props.state, c.leaves);
        const body = (
          <>
            <span className="bar"><span style={{ width: `${(done / c.leaves.length) * 100}%` }} /></span>
            {props.onPick && (
              <>
                <b>{c.title}</b>
                <span className="of">{done}/{c.leaves.length} mục</span>
              </>
            )}
          </>
        );
        const style = { flexGrow: Math.max(c.leaves.length, 3) };
        if (!props.onPick) return <div key={c.id} style={style}>{body}</div>;
        const target = c.leaves.find((id) => props.state[id] === "gap") ?? c.leaves[0];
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
