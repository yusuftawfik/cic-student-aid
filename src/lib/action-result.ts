// What an owner action tells the screen. Errors are short codes; the screen turns them into words.
export type ActionError = "unauthorized" | "invalid" | "not_found" | "failed";

export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: ActionError };
