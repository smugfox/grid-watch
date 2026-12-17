import { redirect } from "next/navigation";

/** The Replay tab opens on today so far. That page falls back to DEFAULT_REPLAY_DAY when there are no readings yet. */
export default function ReplayIndex() {
  redirect("/replay/today");
}
