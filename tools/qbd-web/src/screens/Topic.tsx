import { Alert, Badge, Button, Group, Paper, Select, Table, Tabs, Textarea } from "@mantine/core";
import { useState } from "react";
import { get, post, type Block, type Run, type Section, type TopicRow, type Topics } from "../api";
import { useData } from "../use-data";
import { ChapterMap, chapterOf, PageHead, SlidingTabs, Waiting, type Chapter } from "../ui";
import { day, describe } from "./Topics";

export default function TopicView({ id, run }: { id: string; run?: string }) {
  const { data, error, set } = useData<Topics>("topics");
  const topic = data?.topics.find((t) => t.id === id);
  if (!data || !topic) return <Waiting error={error ?? (data && "Không tìm thấy đề tài.")} />;
  const version = topic.versions.find((v) => v.runId === run) ?? topic.versions[0];
  return (
    <>
      <PageHead title={topic.name || "Đề tài chưa dựng được"} sub={describe(topic)}>
        {version && (
          <Select
            label="Phiên bản"
            w={250}
            allowDeselect={false}
            value={version.runId}
            onChange={(v) => v && (location.hash = `topic/${id}/${v}`)}
            data={topic.versions.map((v) => ({
              value: v.runId,
              label: `${v.no}, ngày ${day(v.createdAt)}${v.signed ? " (đã ký)" : ""}`,
            }))}
          />
        )}
      </PageHead>
      <Failures topic={topic} />
      {version ? <Build key={version.runId} runId={version.runId} topic={topic} onSigned={() => get<Topics>("topics").then(set)} /> : (
        <p className="muted">Chưa có phiên bản nào dựng được. <a href="#new">Dựng lại</a> với đầu vào đã sửa.</p>
      )}
    </>
  );
}

function Failures({ topic }: { topic: TopicRow }) {
  if (!topic.failures.length) return null;
  return (
    <Alert color="red" mb="md" title="Lần dựng chưa có bản dùng được, không tính là phiên bản">
      {topic.failures.map((f) => (
        <p key={f.runId}>
          {f.message}{" "}
          {f.finished ? <a href={`/runs/${f.runId}`} target="_blank" rel="noreferrer">Xem nhật ký {f.runId}</a> : f.runId}
        </p>
      ))}
    </Alert>
  );
}

function Build({ runId, topic, onSigned }: { runId: string; topic: TopicRow; onSigned: () => void }) {
  const { data, error, set } = useData<Run>(`runs/${runId}`);
  const [tab, setTab] = useState("read");
  const [sel, setSel] = useState("");
  if (!data) return <Waiting error={error} />;

  const sections = new Map(data.sections.map((s) => [s.id, s]));
  const section = sections.get(sel) ?? data.sections[0];
  const state = Object.fromEntries(data.sections.map((s) => [s.id, s.partial ? "partial" : s.status]));
  const chapters: Chapter[] = data.outline
    .filter((o) => o.id.split(".").length === 3)
    .map((o) => ({ id: o.id, title: o.title, leaves: data.sections.map((s) => s.id).filter((x) => chapterOf(x) === o.id) }));
  const gaps = data.sections.filter((s) => s.status !== "covered").length;
  const open = data.sections.filter((s) => s.partial).length;

  return (
    <>
      <Paper withBorder p="md" mb="md">
        <p className="summary">
          {gaps + open === 0
            ? `Đã đủ dữ liệu cho cả ${data.sections.length} mục.`
            : `Trên ${data.sections.length} mục: ${gaps} mục còn thiếu, ${open} mục còn chỗ trống. Bấm một chương để mở chỗ chưa xong.`}
        </p>
        <ChapterMap state={state} chapters={chapters} onPick={(x) => { setSel(x); setTab("read"); }} />
      </Paper>
      <Group mb="md" gap="xs">
        <Button component="a" variant="default" size="xs" href={`/runs/${runId}/draft`} target="_blank" rel="noreferrer">Mở bản in (HTML)</Button>
        <Button component="a" variant="default" size="xs" href={`/runs/${runId}/gaps.csv`}>Tải CSV mục còn thiếu</Button>
        <Button component="a" variant="default" size="xs" href={`/runs/${runId}/checklist.csv`}>Tải CSV kiểm tra</Button>
      </Group>
      <SlidingTabs value={tab} onChange={setTab} items={[["read", "Bản P.2"], ["quality", "Kiểm tra chất lượng"], ["sign", "Ký duyệt"]]}>
        <Tabs.Panel value="read" className="enter">
          <div className="reader">
            <Paper withBorder component="nav" className="tree" aria-label="Mục lục P.2">
              {data.outline.map((o) => {
                const style = { paddingLeft: 12 + 12 * (o.id.split(".").length - 3) };
                if (o.container) return <p key={o.id} style={style}>{o.title}</p>;
                const status = state[o.id] === "covered" ? "ok" : state[o.id];
                return (
                  <button key={o.id} type="button" style={style} data-status={status} data-on={section.id === o.id || undefined} onClick={() => setSel(o.id)}>
                    <span className="dot" aria-label={status === "ok" ? "Có dữ liệu" : status === "partial" ? "Còn chỗ trống" : "Còn thiếu"} />
                    <span>{o.title}</span>
                  </button>
                );
              })}
            </Paper>
            <Reading key={section.id} section={section} />
            <Help section={section} sources={data.sources} />
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="quality" className="enter">
          <Paper withBorder className="scroll">
            <Table verticalSpacing="sm">
              <Table.Tbody>
                {data.checklist.map((c) => (
                  <Table.Tr key={c.no}>
                    <Table.Td>{c.no}</Table.Td>
                    <Table.Td>{c.text}</Table.Td>
                    <Table.Td>
                      <Badge variant="light" tt="none" color={c.status === "pass" ? "teal" : c.status === "fail" ? "red" : "orange"}>{c.statusText}</Badge>
                    </Table.Td>
                    <Table.Td>{c.detail}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>
        </Tabs.Panel>

        <Tabs.Panel value="sign" className="enter">
          <Sign run={data} version={topic.versions.find((v) => v.runId === runId)!.no} onSigned={(next) => { set(next); onSigned(); }} />
        </Tabs.Panel>
      </SlidingTabs>
    </>
  );
}

function Reading({ section }: { section: Section }) {
  const covered = section.status === "covered";
  return (
    <Paper withBorder component="article" className="paper enter">
      <Group justify="space-between">
        <span className="num">Mục {section.id}</span>
        <Group gap="xs">
          {section.ai && <Badge variant="light" color="grape" tt="none">Có thể gồm đoạn AI soạn, chờ kiểm tra</Badge>}
          <Badge variant="light" tt="none" color={covered && !section.partial ? "teal" : "orange"}>
            {!covered ? "Còn thiếu" : section.partial ? "Có dữ liệu, còn chỗ trống" : "Có dữ liệu"}
          </Badge>
        </Group>
      </Group>
      <h2>{section.title}</h2>
      {covered ? (
        section.blocks.map((b, i) => <Content key={i} block={b} />)
      ) : (
        <div className="missing">
          <b>Mục này chưa có dữ liệu.</b>
          <p className="pre">{section.gapReason}</p>
        </div>
      )}
    </Paper>
  );
}

// Text from documents is only ever placed as text, never as markup.
function Content({ block }: { block: Block }) {
  if (block.type === "table") {
    return (
      <div className="scroll">
        <Table withTableBorder withColumnBorders>
          <Table.Thead><Table.Tr>{block.headers.map((h, i) => <Table.Th key={i}>{h}</Table.Th>)}</Table.Tr></Table.Thead>
          <Table.Tbody>
            {block.rows.map((row, i) => (
              <Table.Tr key={i}>{row.map((c, j) => <Table.Td key={j} className="pre">{c}</Table.Td>)}</Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </div>
    );
  }
  if (block.type !== "paragraph") return <h3>{block.text}</h3>;
  return (
    <p className="block pre" style={{ fontWeight: block.bold ? 650 : undefined, fontStyle: block.italic ? "italic" : undefined }}>
      {block.text}
    </p>
  );
}

function Help({ section, sources }: { section: Section; sources: string[] }) {
  const g = section.guidance;
  return (
    <Paper withBorder p="md" component="aside" className="side">
      <h3>{section.status === "covered" && !section.partial ? "Mục này cần" : "Việc cần làm"}</h3>
      <p><b>Cần nộp:</b> {g.supply}</p>
      <p><b>Bộ phận cung cấp:</b> {g.department}</p>
      <p className={g.confirmed ? "muted" : "unconfirmed"}>
        {g.confirmed ? `Hướng dẫn do ${g.approvedBy} xác nhận.` : "Hướng dẫn nháp, chưa được người chuyên môn xác nhận."}
      </p>
      {section.status === "covered" && sources.length > 0 && (
        <>
          <h3>Tài liệu Kho được dùng trong bản này</h3>
          {sources.map((s) => <p key={s} className="pre">{s}</p>)}
        </>
      )}
    </Paper>
  );
}

function Sign({ run, version, onSigned }: { run: Run; version: number; onSigned: (r: Run) => void }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const a13 = run.a13;
  const sign = () => {
    setBusy(true);
    setError("");
    // The hashes are of what is on screen; the server refuses if the files differ now.
    post<Run>(`runs/${run.runId}/a13`, { note, ...run.hashes })
      .then((next) => { setNote(""); onSigned(next); }, (e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };
  return (
    <Paper withBorder p="lg" maw={720}>
      <p className="muted">Biên bản của người ký, gắn với mã băm của bản nháp. Hệ thống không tự duyệt và không đổi bản nháp.</p>
      {a13.records === 0 ? <Alert color="gray" mt="md">Phiên bản {version} chưa có chữ ký A13.</Alert> : a13.matches ? (
        <Alert color="teal" mt="md">{a13.signedBy} đã ký ngày {day(a13.signedOn)}; mã băm khớp bản hiện tại. {a13.records} bản ghi.</Alert>
      ) : (
        <Alert color="red" mt="md">Bản nháp đã đổi sau chữ ký A13; chữ ký không còn khớp.</Alert>
      )}
      {run.canSign ? (
        <>
          <Textarea mt="md" label={a13.records ? "Ghi chú (bắt buộc khi đã có bản ghi)" : "Ghi chú"} autosize minRows={2} value={note} onChange={(e) => setNote(e.currentTarget.value)} />
          <Button mt="md" onClick={sign} loading={busy} disabled={a13.records > 0 && !note.trim()}>Ký duyệt phiên bản {version} (A13)</Button>
        </>
      ) : (
        <p className="muted">Chỉ Trưởng bộ phận R&amp;D ký được.</p>
      )}
      {error && <Alert color="red" mt="md" role="alert">{error}</Alert>}
    </Paper>
  );
}
