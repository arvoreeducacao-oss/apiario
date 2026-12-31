import { signOut } from "@/account/account";
import { unlinkDevice } from "@/notices/device";
import { forgetHiveKey } from "@/notices/hiveKey";
import { emptyInbox } from "@/notices/useInbox";
import { forgetShared } from "@/share/shared";
import { forgetVisits } from "@/storage/storage";

import { clearWebSession } from "../../modules/web-session";

const UNLINK_LIMIT_MS = 6000;

function atMost(task: Promise<unknown>, limit: number): Promise<unknown> {
  return Promise.race([
    task.catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, limit)),
  ]);
}

export async function leavePhone(): Promise<void> {
  emptyInbox();
  forgetShared();
  await Promise.all([clearWebSession(), forgetHiveKey(), forgetVisits()]);
  await atMost(unlinkDevice(), UNLINK_LIMIT_MS);
  await signOut();
}
