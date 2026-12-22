import { Alert, Badge, Button, Group, Paper, Select, Table, Tabs, Textarea, Timeline } from "@mantine/core";
import { useState } from "react";
import { CHAPTERS, doneIn, LEAVES, nextVersion, titleOf, TODAY, type FileItem, type Role, type Status, type Topic } from "../data";
import { ChapterMap, PageHead, SlidingTabs } from "../ui";

type Props = {
  topic: Topic; role: Role;
  update: (id: string, change: (t: Topic) => Topic) => void;
  toast: (text: string) => void;
};

const SAMPLES: [string, string, FileItem["status"]][] = [
  ["Thêm báo cáo .docx mẫu", "bao-cao-do-on-dinh-mau.docx", "Mới thêm"],
  ["Thêm bảng Excel mẫu", "so-lieu-hoa-tan-mau.xlsx", "Mới thêm"],
  ["Thêm bản scan mẫu", "phieu-kiem-nghiem-mau-scan.pdf", "Chờ xác nhận chữ"],
];

export default function TopicView({ topic, role, update, toast }: Props) {
  const [tab, setTab] = useState("read");
  const [picked, setPicked] = useState<number | null>(null);
  const [sel, setSel] = useState(LEAVES[0]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const index = picked ?? topic.versions.length - 1;
  const version = topic.versions[index];
  const gaps = LEAVES.length - doneIn(version.state);
  const openNotes = topic.notes.filter((n) => !n.done).length;
  const ready = topic.files.some((f) => f.status === "Mới thêm");
  const change = (fn: (t: Topic) => Topic) => update(topic.id, fn);
  const go = (id: string) => { setSel(id); setTab("read"); };

  const rebuild = () => {
    setBusy(true);
    setTimeout(() => {
      change((t) => nextVersion(t, sel));
      setPicked(null);
      setBusy(false);
      toast(`Đã dựng phiên bản ${topic.versions.length + 1}`);
    }, 900);
  };
  const addNote = () => {
    if (!draft.trim()) return toast("Nhập nội dung góp ý trước khi gửi");
    change((t) => ({ ...t, notes: [...t.notes, { section: sel, text: draft.trim(), done: false }] }));
    setDraft("");
    toast("Đã gửi góp ý");
  };
  const sign = () => {
    change((t) => ({ ...t, versions: t.versions.map((v, i) => (i === index ? { ...v, signed: TODAY } : v)) }));
    toast(`Đã ký phiên bản ${version.no}`);
  };

  return (
    <>
      <PageHead title={topic.name} sub={`${topic.substance}, ${topic.form}, ${topic.market}.`}>
        <Select
          label="Phiên bản"
          w={230}
          allowDeselect={false}
          value={String(index)}
          onChange={(v) => v && setPicked(Number(v))}
          data={topic.versions.map((v, i) => ({ value: String(i), label: `${v.no}, ngày ${v.when}${v.signed ? " (đã ký)" : ""}` }))}
        />
      </PageHead>

      <Paper withBorder p="md" mb="md">
        <p className="summary">
          {gaps === 0 ? "Đã đủ dữ liệu cho cả " + LEAVES.length + " mục." : `Còn thiếu ${gaps} trên ${LEAVES.length} mục. Bấm một chương để mở chỗ còn thiếu.`}
        </p>
        <ChapterMap state={version.state} onPick={go} />
      </Paper>

      <SlidingTabs
        value={tab}
        onChange={setTab}
        items={[["read", "Bản P.2"], ["docs", "Tài liệu"], ["notes", openNotes ? `Góp ý (${openNotes})` : "Góp ý"], ["sign", "Phiên bản và ký duyệt"]]}
      >
        <Tabs.Panel value="read" className="enter">
          <div className="reader">
            <Tree state={version.state} sel={sel} onPick={setSel} notes={topic.notes.filter((n) => !n.done).map((n) => n.section)} />
            <Section key={sel + index} id={sel} status={version.state[sel]} />
            <Paper withBorder p="md" component="aside" className="side">
              {version.state[sel] === "gap" ? (
                <>
                  <h3>Việc cần làm</h3>
                  <p><b>Cần nộp:</b> số liệu hoặc báo cáo cho mục này.</p>
                  <p><b>Bộ phận cung cấp:</b> Phát triển công thức.</p>
                  <p className="unconfirmed">Hướng dẫn nháp, chưa được người chuyên môn xác nhận.</p>
                  <Button onClick={() => setTab("docs")}>Thêm tài liệu</Button>
                </>
              ) : (
                <>
                  <h3>Nguồn của mục này</h3>
                  <p>bao-cao-thu-nghiem-mau.docx, bảng 2.</p>
                </>
              )}
              <h3>Góp ý</h3>
              {topic.notes.filter((n) => n.section === sel).map((n, i) => (
                <p key={i} className="note">{n.text} {n.done && <Badge variant="light" color="teal" tt="none">Đã xử lý</Badge>}</p>
              ))}
              {!topic.notes.some((n) => n.section === sel) && <p className="muted">Chưa có góp ý.</p>}
              {role === "head" && (
                <>
                  <Textarea aria-label="Nội dung góp ý" placeholder="Nội dung góp ý cho mục này" autosize minRows={2} value={draft} onChange={(e) => setDraft(e.currentTarget.value)} />
                  <Button variant="default" mt="xs" onClick={addNote}>Gửi góp ý</Button>
                </>
              )}
            </Paper>
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="docs" className="enter">
          <Paper withBorder p="lg">
            <div className="drop">
              <h3>Thêm tài liệu cho đề tài</h3>
              <p className="muted">Tài liệu nội bộ, không gửi ra ngoài máy. Bản mẫu chỉ thêm tệp giả.</p>
              <Group justify="center">
                {SAMPLES.map(([label, name, status]) => (
                  <Button key={name} variant="default" onClick={() => change((t) => ({ ...t, files: [...t.files, { name, status }] }))}>{label}</Button>
                ))}
              </Group>
            </div>
            {topic.files.length === 0 && <p className="muted">Chưa có tài liệu. Thêm một tệp mẫu để thử.</p>}
            <Table verticalSpacing="sm">
              <Table.Tbody>
                {topic.files.map((f, i) => (
                  <Table.Tr key={i}>
                    <Table.Td>{f.name}</Table.Td>
                    <Table.Td><Badge variant="light" tt="none" color={f.status === "Đã đọc" ? "teal" : f.status === "Mới thêm" ? "brand" : "orange"}>{f.status}</Badge></Table.Td>
                    <Table.Td ta="right">
                      {f.status === "Chờ xác nhận chữ" && (
                        <Button size="xs" variant="light" onClick={() => change((t) => ({ ...t, files: t.files.map((x, j) => (j === i ? { ...x, status: "Mới thêm" } : x)) }))}>
                          Đã kiểm tra, xác nhận
                        </Button>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            <Group mt="md">
              <Button onClick={rebuild} loading={busy} disabled={!ready}>Dựng phiên bản mới</Button>
              <span className="muted">{ready ? "Phiên bản cũ được giữ nguyên." : "Thêm hoặc xác nhận một tệp mới để dựng phiên bản."}</span>
            </Group>
          </Paper>
        </Tabs.Panel>

        <Tabs.Panel value="notes" className="enter">
          <Paper withBorder p="lg">
            {topic.notes.length === 0 && <p className="muted">Chưa có góp ý. Trưởng bộ phận gửi góp ý ngay trên từng mục của bản P.2.</p>}
            {topic.notes.map((n, i) => (
              <div key={i} className="noterow">
                <div>
                  <button type="button" className="link" onClick={() => go(n.section)}>{titleOf(n.section)}</button>
                  <p>{n.text}</p>
                </div>
                {n.done ? <Badge variant="light" color="teal" tt="none">Đã xử lý</Badge> : (
                  <Button size="xs" variant="default" onClick={() => change((t) => ({ ...t, notes: t.notes.map((x, j) => (j === i ? { ...x, done: true } : x)) }))}>
                    Đánh dấu đã xử lý
                  </Button>
                )}
              </div>
            ))}
          </Paper>
        </Tabs.Panel>

        <Tabs.Panel value="sign" className="enter">
          <Paper withBorder p="lg" maw={720}>
            <Timeline active={topic.versions.length} bulletSize={16} lineWidth={2}>
              {[...topic.versions].reverse().map((v) => (
                <Timeline.Item key={v.no} title={`Phiên bản ${v.no}`}>
                  <p className="muted">{v.when}, còn thiếu {LEAVES.length - doneIn(v.state)} mục. {v.signed ? `Đã ký ${v.signed}.` : "Chưa ký."}</p>
                </Timeline.Item>
              ))}
            </Timeline>
            {version.signed ? (
              <Alert color="teal" mt="md">Phiên bản đang chọn đã được ký.</Alert>
            ) : (
              <>
                <Button mt="md" onClick={sign} disabled={role !== "head"}>Ký duyệt phiên bản {version.no} (A13)</Button>
                {role !== "head" && <p className="muted">Chỉ Trưởng bộ phận R&amp;D ký được. Đổi vai ở cột trái để thử.</p>}
              </>
            )}
          </Paper>
        </Tabs.Panel>
      </SlidingTabs>
    </>
  );
}

function Tree(props: { state: Record<string, Status>; sel: string; notes: string[]; onPick: (id: string) => void }) {
  return (
    <Paper withBorder component="nav" className="tree" aria-label="Mục lục P.2">
      {CHAPTERS.map((chapter) =>
        chapter.rows.map(([id, title, container]) => {
          const depth = id.split(".").length - 3;
          const style = { paddingLeft: 12 + 12 * depth };
          if (container) return <p key={id} style={style}>{title}</p>;
          return (
            <button key={id} type="button" style={style} data-status={props.state[id]} data-on={props.sel === id || undefined} onClick={() => props.onPick(id)}>
              <span className="dot" aria-label={props.state[id] === "ok" ? "Có dữ liệu" : "Còn thiếu"} />
              <span>{title}</span>
              {props.notes.includes(id) && <span className="hasnote" title="Có góp ý mở" />}
            </button>
          );
        }),
      )}
    </Paper>
  );
}

function Section({ id, status }: { id: string; status: Status }) {
  return (
    <Paper withBorder component="article" className="paper enter">
      <Group justify="space-between">
        <span className="num">Mục {id}</span>
        <Badge variant="light" tt="none" color={status === "ok" ? "teal" : "orange"}>{status === "ok" ? "Có dữ liệu" : "Còn thiếu"}</Badge>
      </Group>
      <h2>{titleOf(id)}</h2>
      {status === "ok" ? (
        <>
          <p>Đoạn nội dung giả để xem cách trình bày. Công thức mẫu được chọn sau ba mẻ khảo sát, so sánh độ hòa tan và độ cứng giữa các tỷ lệ tá dược.</p>
          <Table withTableBorder withColumnBorders>
            <Table.Thead><Table.Tr><Table.Th>Chỉ tiêu</Table.Th><Table.Th>Kết quả giả</Table.Th></Table.Tr></Table.Thead>
            <Table.Tbody>
              <Table.Tr><Table.Td>Độ cứng</Table.Td><Table.Td>85 N</Table.Td></Table.Tr>
              <Table.Tr><Table.Td>Thời gian rã</Table.Td><Table.Td>6 phút</Table.Td></Table.Tr>
            </Table.Tbody>
          </Table>
        </>
      ) : (
        <div className="missing">
          <b>Mục này chưa có dữ liệu.</b>
          <p>Xem việc cần làm ở khung hướng dẫn rồi thêm tài liệu.</p>
        </div>
      )}
    </Paper>
  );
}
