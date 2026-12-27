export function lessonLink(origin: string, lesson: { id: number; title: string }, markdown: boolean) {
  const url = new URL("/courseware/" + lesson.id, origin).href;
  const title = lesson.title.replace(/[\r\n]+/g, " ").replace(/[!#&()*+.:<>?@[\]\\^`_{|}~-]/g, "\\$&");
  return markdown ? "[" + title + "](" + url + ")" : url;
}
