import { createPostApi, downloadApiFile, uploadApiFile } from "@/api";
import { CodeLanguage } from "@/interfaces/CodeLanguage";
import { UserMeta } from "@/interfaces/UserMeta";

export interface HackRecord {
  id: number;
  targetSubmissionId: number;
  state: string;
  verdict?: string;
  createdAt: string;
  revokedAt?: string;
  recheckFailed?: boolean;
  challengerId?: number;
  challenger?: Pick<UserMeta, "username" | "nickname">;
  canCancel: boolean;
  canDownload: boolean;
  canRevoke: boolean;
  hasInput?: boolean;
  inputFile?: boolean;
  input?: string;
}

export interface HackTarget {
  id: number;
  language: string;
  time: string;
}

export interface Program {
  language: CodeLanguage;
  code: string;
  compileAndRunOptions: Record<string, string>;
}

export interface HackProfile {
  problemId: number;
  enabled: boolean;
  extraTestsEnabled?: boolean;
  inputLimit: number;
  validator?: Program;
  reference?: Program & { useStandardIo?: boolean };
}

export interface ExtraTestList {
  tests: { id: number; sourceHackId: number; sourceSubmissionId?: number; active: boolean }[];
  rejudging: boolean;
  failures: number;
}

export const BYTES_PER_HACK_MB = 1024 * 1024;

export function saveHackFile(name: string, file: Blob) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const hackApi = {
  targets: createPostApi<
    { problemId: number; contestId?: number; before?: number },
    { enabled: boolean; inputLimit?: number; targets: HackTarget[] }
  >("hack/targets", false),
  target: createPostApi<{ id: number; contestId?: number }, { target: (HackTarget & { inputLimit: number }) | null }>(
    "hack/target",
    false
  ),
  create: createPostApi<{ id: number; input: string }, HackRecord>("hack/create", false),
  upload: (id: number, file: File) => uploadApiFile<HackRecord>(`hack/upload/${id}`, file),
  mine: createPostApi<{ id?: number; before?: number }, HackRecord[]>("hack/mine", false),
  history: createPostApi<{ id: number; before?: number }, HackRecord[]>("hack/history", false),
  downloadFile: (id: number, input: boolean, own = false) =>
    downloadApiFile(`hack/file/${id}/${input ? "input" : "output"}`, own ? { own } : undefined),
  downloadExtraTestFile: (problemId: number, id: number, input: boolean) =>
    downloadApiFile(`hack/extraTestFile/${problemId}/${id}/${input ? "input" : "output"}`),
  cancel: createPostApi<{ id: number }, { success: boolean }>("hack/cancel", false),
  revoke: createPostApi<{ id: number; reason: string }, { success: boolean }>("hack/revoke", false),
  profile: createPostApi<{ id: number }, HackProfile>("hack/profile", false),
  saveProfile: createPostApi<HackProfile, { success: boolean }>("hack/saveProfile", false),
  extraTests: createPostApi<{ problemId: number; before?: number }, ExtraTestList>("hack/extraTests", false),
  removeExtraTest: createPostApi<{ problemId: number; id: number; reason: string }, { success: boolean }>(
    "hack/removeExtraTest",
    false
  )
};
