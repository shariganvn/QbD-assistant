import { Badge, Button, RingProgress, TextInput } from "@mantine/core";
import { useState } from "react";
import { doneIn, LEAVES, type Topic } from "../data";
import { ChapterMap, FakeData, PageHead } from "../ui";

export default function Topics({ topics }: { topics: Topic[] }) {
  const [query, setQuery] = useState("");
  const shown = topics.filter((t) => `${t.name} ${t.substance}`.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <PageHead title="Đề tài" sub="Mỗi đề tài một dòng, các lần dựng nằm bên trong.">
        <Button component="a" href="#new">Tạo đề tài</Button>
      </PageHead>
      <TextInput
        className="search"
        type="search"
        aria-label="Tìm đề tài"
        placeholder="Tìm theo tên đề tài hoặc hoạt chất"
        value={query}
        onChange={(e) => setQuery(e.currentTarget.value)}
      />
      <ul className="topics">
        {shown.map((t) => {
          const v = t.versions[t.versions.length - 1];
          const done = doneIn(v.state);
          const percent = Math.round((done / LEAVES.length) * 100);
          const open = t.notes.filter((n) => !n.done).length;
          return (
            <li key={t.id}>
              <a href={`#topic/${t.id}`}>
                <RingProgress
                  size={72}
                  thickness={7}
                  roundCaps
                  sections={[{ value: percent, color: "brand" }]}
                  label={<div className="pct">{percent}%</div>}
                />
                <div className="who">
                  <h2>{t.name}</h2>
                  <p>{t.substance}, {t.form}, {t.market}</p>
                  <p>Còn thiếu {LEAVES.length - done} trên {LEAVES.length} mục. Phiên bản {v.no}, {v.when}.</p>
                </div>
                <div className="spread"><ChapterMap state={v.state} /></div>
                <div className="flag">{open > 0 && <Badge variant="light" color="grape" tt="none">{open} góp ý mở</Badge>}</div>
              </a>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && (
        <p className="muted">Không có đề tài khớp. Xóa ô tìm kiếm hoặc tạo đề tài mới. <FakeData /></p>
      )}
    </>
  );
}
