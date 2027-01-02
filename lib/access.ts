export function authorize(role: string, op: string) {
  if (
    role === "admin" ||
    (role === "teacher" &&
      [
        "read",
        "copilot",
        "digest",
        "prevention",
        "outcome",
        "save",
        "remove",
        "decide",
        "approveDay",
        "undo",
      ].includes(op))
  )
    return;
  throw Error("Administrator access required");
}
