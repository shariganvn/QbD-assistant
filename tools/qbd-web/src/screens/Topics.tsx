import { Badge, Button, RingProgress, TextInput } from "@mantine/core";
import { useState } from "react";
import type { Topics as Data, TopicRow } from "../api";
import { useData } from "../use-data";
import { ChapterMap, PageHead, Waiting } from "../ui";

export const MARKET: Record<string, string> = { eu: "EU", domestic: "Trong nước", both: "Cả hai" };
export const describe = (t: TopicRow) =>
  [t.substances.join(", "), t.form, MARKET[t.market] ?? t.market].filter(Boolean).join(", ");
export const day = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

export default function Topics() {
  const { data, error } = useData<Data>("topics");
  const [query, setQuery] = useState("");
  const shown = (data?.topics ?? []).filter((t) =>
    `${t.name} ${t.substances.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <PageHead title="Đề tài" sub="Mỗi đề tài một dòng, các lần dựng nằm bên trong.">
        <Button component="a" href="#new">Tạo đề tài</Button>
      </PageHead>
      {!data ? <Waiting error={error} /> : (
        <>
          <TextInput className="search" type="search" aria-label="Tìm đề tài" placeholder="Tìm theo tên đề tài hoặc hoạt chất" value={query} onChange={(e) => setQuery(e.currentTarget.value)} />
          <ul className="topics">
            {shown.map((t) => <Row key={t.id} topic={t} />)}
          </ul>
          {shown.length === 0 && (
            <p className="muted">
              {data.topics.length ? "Không có đề tài khớp. Xóa ô tìm kiếm." : "Chưa có đề tài. Bấm Tạo đề tài để bắt đầu."}
            </p>
          )}
          {data.broken.map((b) => <p key={b.runId} className="failed">{b.runId}: {b.message}</p>)}
        </>
      )}
    </>
  );
}

function Row({ topic }: { topic: TopicRow }) {
  const version = topic.versions[0];
  const ids = version ? Object.keys(version.state) : [];
  const done = ids.filter((id) => version!.state[id] === "covered").length;
  const percent = ids.length ? Math.round((done / ids.length) * 100) : 0;
  return (
    <li>
      <a href={`#topic/${topic.id}`}>
        <RingProgress size={72} thickness={7} roundCaps sections={[{ value: percent, color: "brand" }]} label={<div className="pct">{percent}%</div>} />
        <div className="who">
          <h2>{topic.name || "Đề tài chưa dựng được"}</h2>
          <p>{describe(topic)}</p>
          {version ? (
            <p>Chưa hoàn tất {ids.length - done} trên {ids.length} mục. Phiên bản {version.no}, {day(version.createdAt)}.</p>
          ) : (
            <p className="failed">{topic.failures[0]?.message}</p>
          )}
        </div>
        <div className="spread">{version && <ChapterMap state={version.state} />}</div>
        <div className="flag">
          {version?.signed && <Badge variant="light" color="teal" tt="none">Đã ký</Badge>}
          {topic.failures.length > 0 && <Badge variant="light" color="red" tt="none">{topic.failures.length} lần chưa có bản</Badge>}
        </div>
      </a>
    </li>
  );
}
