import { createPostApi } from "@/api";
export interface Lesson {
  id: number;
  title: string;
  published: boolean;
  sizeBytes: number | null;
  updatedAt: string | null;
}
export interface Detail extends Lesson {
  html: string;
}
export const listLessons = createPostApi<{}, Lesson[]>("courseware/list", false);
export const openLesson = createPostApi<{ id: number }, Detail>("courseware/open", false);
export const saveLesson = createPostApi<
  Pick<Lesson, "title" | "published"> & { id?: number; html?: string },
  { id: number }
>("courseware/save", false);
export const removeLesson = createPostApi<{ id: number }, { id: number }>("courseware/remove", false);
