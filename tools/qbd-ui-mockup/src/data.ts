import { OUTLINE } from "./outline";

export type Status = "ok" | "gap";
export type Role = "researcher" | "head";
export type Version = { no: number; when: string; state: Record<string, Status>; signed: string | null };
export type FileItem = { name: string; status: "Mới thêm" | "Chờ xác nhận chữ" | "Đã đọc" };
export type Note = { section: string; text: string; done: boolean };
export type Topic = {
  id: string; name: string; substance: string; form: string; market: string;
  versions: Version[]; files: FileItem[]; notes: Note[];
};

export const TODAY = "23/12/2026";
export const LEAVES = OUTLINE.filter((r) => !r[2]).map((r) => r[0]);
export const titleOf = (id: string) => OUTLINE.find((r) => r[0] === id)?.[1] ?? id;

export const CHAPTERS = OUTLINE.filter((r) => r[0].split(".").length === 3).map(([id, title]) => ({
  id,
  title,
  rows: OUTLINE.filter((r) => r[0] === id || r[0].startsWith(id + ".")),
  leaves: LEAVES.filter((x) => x === id || x.startsWith(id + ".")),
}));

export const doneIn = (state: Record<string, Status>, ids: string[] = LEAVES) =>
  ids.filter((id) => state[id] === "ok").length;

const filled = (n: number) =>
  Object.fromEntries(LEAVES.map((id, i) => [id, (i * 7) % LEAVES.length < n ? "ok" : "gap"])) as Record<string, Status>;

export const newTopic = (id: string, name: string, substance: string, form: string, market: string): Topic => ({
  id, name, substance, form, market,
  versions: [{ no: 1, when: TODAY, state: filled(4), signed: null }], files: [], notes: [],
});

export const nextVersion = (topic: Topic, wanted: string): Topic => {
  const last = topic.versions[topic.versions.length - 1];
  const state = { ...last.state };
  const extra = [wanted, ...LEAVES].filter((id) => state[id] === "gap").slice(0, 5);
  extra.forEach((id) => (state[id] = "ok"));
  return {
    ...topic,
    versions: [...topic.versions, { no: last.no + 1, when: TODAY, state, signed: null }],
    files: topic.files.map((f) => (f.status === "Mới thêm" ? { ...f, status: "Đã đọc" } : f)),
  };
};

export const SEED: Topic[] = [
  {
    id: "t1", name: "Viên bao phim mẫu 20 mg", substance: "Hoạt chất mẫu A", form: "Viên nén bao phim", market: "Cả hai",
    versions: [
      { no: 1, when: "02/12/2026", state: filled(9), signed: null },
      { no: 2, when: "18/12/2026", state: filled(24), signed: null },
    ],
    files: [{ name: "bao-cao-thu-nghiem-mau.docx", status: "Đã đọc" }],
    notes: [{ section: LEAVES[3], text: "Bổ sung nguồn cho giới hạn cỡ hạt.", done: false }],
  },
  {
    id: "t2", name: "Viên nén mẫu 10 mg", substance: "Hoạt chất mẫu B", form: "Viên nén", market: "EU",
    versions: [{ no: 1, when: "11/12/2026", state: filled(6), signed: null }], files: [], notes: [],
  },
];
