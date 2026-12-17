import { redirect } from "next/navigation";
import { DEFAULT_REPLAY_DAY } from "../links";

export default function ReplayIndex() {
  redirect(`/replay/${DEFAULT_REPLAY_DAY}`);
}
