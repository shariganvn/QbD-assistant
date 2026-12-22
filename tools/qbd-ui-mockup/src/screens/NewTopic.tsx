import { Button, Checkbox, Paper, Select, Stack, TextInput } from "@mantine/core";
import { useState } from "react";
import { PageHead } from "../ui";

const FORMS = ["Viên nén bao phim", "Viên nén", "Viên nén sủi bọt", "Viên nang cứng"];

export default function NewTopic(props: { onCreate: (name: string, substance: string, form: string, market: string) => void }) {
  const [name, setName] = useState("");
  const [substance, setSubstance] = useState("Hoạt chất mẫu C");
  const [form, setForm] = useState(FORMS[0]);
  const [market, setMarket] = useState("Cả hai");
  const [busy, setBusy] = useState(false);
  const cqa = ["Định lượng", "Đồng đều hàm lượng", "Độ hòa tan", "Tạp phân hủy"];
  if (form === "Viên nén sủi bọt") cqa.push("Thời gian rã sủi, độ ẩm");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setTimeout(() => props.onCreate(name.trim() || substance, substance, form, market), 900);
  };
  return (
    <>
      <PageHead title="Đề tài mới" sub="Chọn dạng bào chế trước, danh sách CQA theo đúng dạng đó." />
      <Paper withBorder p="xl" maw={640} component="form" onSubmit={submit}>
        <Stack gap="md">
          <TextInput label="Tên đề tài" placeholder="Ví dụ: Viên bao phim mẫu 20 mg" value={name} onChange={(e) => setName(e.currentTarget.value)} />
          <TextInput label="Hoạt chất" required value={substance} onChange={(e) => setSubstance(e.currentTarget.value)} />
          <Select label="Dạng bào chế" data={FORMS} value={form} allowDeselect={false} onChange={(v) => v && setForm(v)} />
          <Select label="Thị trường" data={["Cả hai", "EU", "Trong nước"]} value={market} allowDeselect={false} onChange={(v) => v && setMarket(v)} />
          <fieldset>
            <legend>CQA cần xác nhận</legend>
            {cqa.map((c) => <Checkbox key={c} label={c} defaultChecked />)}
          </fieldset>
          <Button type="submit" loading={busy} disabled={!substance.trim()}>Xác nhận và dựng bản P.2</Button>
        </Stack>
      </Paper>
    </>
  );
}
