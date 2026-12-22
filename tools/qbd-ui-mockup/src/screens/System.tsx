import { Badge, Paper, Table } from "@mantine/core";
import { PageHead } from "../ui";

const ROWS: [string, string, string, string][] = [
  ["Mô hình AI", "Đang tắt", "gray", "Người quản trị bật bên ngoài trang web."],
  ["Nơi chạy", "Máy này", "teal", "Không mở ra mạng công ty."],
  ["Nhận dạng chữ", "Thiếu dữ liệu", "orange", "Cần cài thêm dữ liệu tiếng Việt."],
];

export default function System() {
  return (
    <>
      <PageHead title="Hệ thống" sub="Chỉ xem." />
      <Paper withBorder maw={760}>
        <Table verticalSpacing="md" horizontalSpacing="lg">
          <Table.Tbody>
            {ROWS.map(([name, state, color, note]) => (
              <Table.Tr key={name}>
                <Table.Th>{name}</Table.Th>
                <Table.Td><Badge variant="light" color={color} tt="none">{state}</Badge></Table.Td>
                <Table.Td>{note}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Paper>
    </>
  );
}
