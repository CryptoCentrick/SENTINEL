export interface ParsedCommand {
  name: string;
  args: string[];
  raw: string;
}

export function parseCommand(text: string): ParsedCommand {
  const trimmed = text.trim();
  const [head, ...args] = trimmed.split(/\s+/);
  const name = (head ?? "").replace(/^\//, "").split("@")[0]?.toLowerCase() ?? "";
  return { name, args, raw: trimmed };
}
