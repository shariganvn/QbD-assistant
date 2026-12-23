import { Paper, Table } from "@mantine/core";
import type { System } from "../api";
import { useData } from "../use-data";
import { PageHead, Waiting } from "../ui";

export default function SystemView() {
  const { data, error } = useData<System>("system");
  return (
    <>
      <PageHead title="Hệ thống" sub="Chỉ xem. Bật nhà cung cấp mô hình là việc của người quản trị, sửa providers.json bằng tay." />
      {!data ? <Waiting error={error} /> : (
        <>
          <Paper withBorder mb="md" className="scroll">
            <Table verticalSpacing="sm">
              <Table.Thead><Table.Tr><Table.Th>Nhà cung cấp</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Model được duyệt</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {data.providers.map((p) => (
                  <Table.Tr key={p.name}><Table.Td>{p.name}</Table.Td><Table.Td>{p.state}</Table.Td><Table.Td>{p.models}</Table.Td></Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>
          <Paper withBorder className="scroll">
            <Table verticalSpacing="xs">
              <Table.Thead><Table.Tr><Table.Th>Mã</Table.Th><Table.Th>Agent</Table.Th><Table.Th>Loại</Table.Th><Table.Th>Trạng thái</Table.Th><Table.Th>Ghi chú</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {data.agents.map((a) => (
                  <Table.Tr key={a.id}><Table.Td>{a.id}</Table.Td><Table.Td>{a.name}</Table.Td><Table.Td>{a.kind}</Table.Td><Table.Td>{a.state}</Table.Td><Table.Td>{a.note}</Table.Td></Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>
        </>
      )}
    </>
  );
}
