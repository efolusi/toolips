// A real run of the command line in Meridian's Terminal: the lines as typed and as printed (src/lib/cli.ts, RUNS).

import { Terminal } from "@efolusi/meridian/code/Terminal.js";

import { CHECKED_RELEASE, type RunLine } from "~/lib/cli";

const TYPE = { c: "cmd", o: "out", s: "success", d: "danger", i: "info" } as const;

export function Run({
  lines,
  host = `toolips ${CHECKED_RELEASE}`,
  size,
  className,
}: {
  lines: readonly RunLine[];
  host?: string;
  size?: "display";
  className?: string;
}) {
  return <Terminal host={host} size={size} className={className} lines={lines.map(([type, text]) => ({ type: TYPE[type], text }))} />;
}
