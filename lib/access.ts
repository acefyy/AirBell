export function authorize(role: string, op: string) {
  if (
    role === "admin" ||
    (role === "teacher" &&
      ["read", "save", "remove", "decide", "undo"].includes(op))
  )
    return;
  throw Error("Administrator access required");
}
