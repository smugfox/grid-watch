import { redirect } from "next/navigation";

/** The first day replay opens on: the worst day of the September 2022 heat wave. */
export const DEFAULT_REPLAY_DAY = "2022-09-06";

export default function ReplayIndex() {
  redirect(`/replay/${DEFAULT_REPLAY_DAY}`);
}
