import { Alert, Button, Checkbox, Group, Paper, Select, Stack, TextInput } from "@mantine/core";
import { useRef, useState } from "react";
import { get, post, type Options, type Proposal, type Topics } from "../api";
import { useData } from "../use-data";
import { PageHead, Waiting } from "../ui";

const today = () => new Date().toLocaleDateString("sv-SE");

export default function NewTopic({ me }: { me: string }) {
  const { data: options, error: loadError } = useData<Options>("options");
  const [name, setName] = useState("");
  const [substances, setSubstances] = useState(["", "", ""]);
  const [form, setForm] = useState<string | null>(null);
  const [market, setMarket] = useState("both");
  const [proposal, setProposal] = useState<Proposal>();
  const [picked, setPicked] = useState<string[]>([]);
  const [confirmedOn, setConfirmedOn] = useState(today);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const asked = useRef(0);

  const fields = () => ({
    name, market, form: form ?? "",
    substance: substances.map((s) => s.trim()).filter(Boolean),
  });
  // Any change to the intake withdraws the candidates proposed for the earlier one.
  const edit = <T,>(set: (v: T) => void) => (value: T) => { asked.current += 1; set(value); setProposal(undefined); setPicked([]); };
  const run = (work: () => Promise<void>) => {
    setBusy(true);
    setError("");
    work().catch((e: Error) => setError(e.message)).finally(() => setBusy(false));
  };
  const propose = (e: React.FormEvent) => {
    e.preventDefault();
    const mine = ++asked.current;
    // A reply for an intake that has since been edited is dropped.
    run(async () => {
      const found = await post<Proposal>("propose", fields());
      if (mine === asked.current) setProposal(found);
    });
  };
  const build = () =>
    run(async () => {
      const { runId } = await post<{ runId: string }>("run", { ...fields(), cqa: picked, confirmed_on: confirmedOn });
      const { topics } = await get<Topics>("topics");
      const topic = topics.find((t) => [...t.versions, ...t.failures].some((r) => r.runId === runId));
      const failed = topic?.failures.find((f) => f.runId === runId);
      if (failed || !topic) return setError(failed?.message ?? "Lần dựng thất bại.");
      location.hash = `topic/${topic.id}/${runId}`;
    });

  if (!options) return <><PageHead title="Đề tài mới" sub="" /><Waiting error={loadError} /></>;
  return (
    <>
      <PageHead title="Đề tài mới" sub="Chọn dạng bào chế trước, danh sách CQA theo đúng dạng đó." />
      <Paper withBorder p="xl" maw={640} component="form" onSubmit={propose}>
        <Stack gap="md">
          <TextInput label="Tên đề tài (tùy chọn)" value={name} onChange={(e) => setName(e.currentTarget.value)} />
          {substances.map((value, i) => (
            <TextInput
              key={i}
              label={i === 0 ? "Hoạt chất" : undefined}
              aria-label={`Hoạt chất ${i + 1}`}
              description={i === 0 ? "Tối đa 3; tổ hợp nằm ngoài SOP." : undefined}
              required={i === 0}
              value={value}
              onChange={(e) => edit(setSubstances)(substances.map((s, j) => (j === i ? e.currentTarget.value : s)))}
            />
          ))}
          <Select label="Dạng bào chế" required searchable value={form} onChange={edit(setForm)} data={options.forms.map((f) => ({ value: f.name, label: `${f.id} - ${f.name}` }))} />
          <Select label="Thị trường" allowDeselect={false} value={market} onChange={(v) => v && edit(setMarket)(v)} data={options.markets.map(([value, label]) => ({ value, label }))} />
          {!proposal && <Button type="submit" loading={busy} disabled={!form}>Đề xuất CQA</Button>}
          {proposal && (
            <>
              {proposal.combination && <Alert color="orange">Có nhiều hoạt chất: tổ hợp nằm ngoài SOP, lần dựng sẽ bị từ chối.</Alert>}
              <fieldset>
                <legend>CQA ứng viên, nhóm {proposal.group}</legend>
                <p className="muted">Chỉ CQA bạn tích mới được dùng; người xác nhận là {me}.</p>
                {proposal.candidates.map((c) => (
                  <Checkbox key={c} label={c} checked={picked.includes(c)} onChange={(e) => setPicked(e.currentTarget.checked ? [...picked, c] : picked.filter((x) => x !== c))} />
                ))}
              </fieldset>
              <TextInput type="date" label="Ngày xác nhận" value={confirmedOn} onChange={(e) => setConfirmedOn(e.currentTarget.value)} />
              <Group>
                <Button onClick={build} loading={busy} disabled={picked.length === 0}>Xác nhận và dựng bản P.2</Button>
                {picked.length === 0 && <span className="muted">Tích ít nhất một CQA.</span>}
              </Group>
            </>
          )}
          {error && <Alert color="red" role="alert">{error}</Alert>}
        </Stack>
      </Paper>
    </>
  );
}
