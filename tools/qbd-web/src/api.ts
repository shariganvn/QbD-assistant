// Every call goes to this server with its session cookie; posts carry the form token.
export type Session = {
  token: string; label: string;
  user: { name: string; role: "researcher" | "head"; roleText: string } | null;
};
export type Version = {
  runId: string; no: number; createdAt: string; createdBy: string;
  state: Record<string, "covered" | "partial" | "gap">; signed: boolean;
};
export type Failure = { runId: string; message: string; finished?: boolean };
export type TopicRow = {
  id: string; name: string; substances: string[]; form: string; market: string;
  versions: Version[]; failures: Failure[];
};
export type Topics = { topics: TopicRow[]; broken: Failure[] };
export type Block =
  | { type: "paragraph" | "heading2" | "heading3"; text: string; bold?: boolean; italic?: boolean }
  | { type: "table"; headers: string[]; rows: string[][] };
export type Guidance = { supply: string; department: string; confirmed: boolean; approvedBy: string };
export type Section = {
  id: string; title: string; status: string; gapReason: string; blocks: Block[];
  partial: boolean; ai: boolean; guidance: Guidance;
};
export type Run = {
  runId: string; name: string;
  outline: { id: string; title: string; container: boolean }[];
  sections: Section[]; sources: string[];
  checklist: { no: number; text: string; status: string; statusText: string; detail: string }[];
  a13: { records: number; matches: boolean; signedBy: string; signedOn: string; note: string };
  canSign: boolean; hashes: Record<string, string>;
};
export type Options = {
  forms: { id: string; name: string; group: string }[];
  markets: [string, string][];
};
export type Proposal = { group: string; candidates: string[]; combination: boolean };
export type System = {
  providers: { name: string; state: string; models: string }[];
  agents: { id: string; name: string; kind: string; state: string; note: string }[];
};

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

let token = "";
let user = "";

/** Fired when the server no longer accepts this sign-in. */
export const SIGNED_OUT = "qbd-signed-out";

async function call(path: string, init: RequestInit) {
  try {
    return await fetch(`/api/${path}`, init);
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Kiểm tra máy chủ còn chạy rồi thử lại.", 0);
  }
}

async function read<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (response.status === 401 && !response.url.endsWith("/api/login")) window.dispatchEvent(new Event(SIGNED_OUT));
  if (!response.ok || data === null) {
    throw new ApiError(data?.error ?? "Máy chủ từ chối yêu cầu. Tải lại trang rồi thử lại.", response.status);
  }
  return data as T;
}

export const get = async <T>(path: string) => read<T>(await call(path, { cache: "no-store" }));

export async function post<T>(path: string, fields: Record<string, string | string[]> = {}) {
  const body = new URLSearchParams({ token, as: user });
  for (const [key, value] of Object.entries(fields)) {
    for (const item of [value].flat()) body.append(key, item);
  }
  return read<T>(await call(path, { method: "POST", body }));
}

export async function session() {
  const found = await get<Session>("session");
  token = found.token;
  user = found.user?.name ?? "";
  return found;
}
