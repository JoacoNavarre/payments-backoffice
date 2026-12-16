import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { featureFlags } from "@/db/schema";
import type { SessionUser } from "@/lib/session-token";
import { writeAudit } from "./audit";

export function listFlags(db: Db) {
  return db.select().from(featureFlags).orderBy(asc(featureFlags.key));
}

export const FlagUpdate = z.object({
  key: z.string().min(1),
  enabled: z.boolean(),
  rollout: z.number().int().min(0).max(100),
});

export class FlagNotFoundError extends Error {}

export async function updateFlag(db: Db, input: z.infer<typeof FlagUpdate>, actor: SessionUser) {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(featureFlags)
      .where(eq(featureFlags.key, input.key))
      .for("update");
    if (!current) throw new FlagNotFoundError(`Unknown flag ${input.key}`);
    if (current.enabled === input.enabled && current.rollout === input.rollout) return current;

    const [updated] = await tx
      .update(featureFlags)
      .set({ enabled: input.enabled, rollout: input.rollout, updatedAt: new Date(), updatedBy: actor.email })
      .where(eq(featureFlags.key, input.key))
      .returning();
    await writeAudit(tx, {
      actor,
      action: "flag.updated",
      targetType: "feature_flag",
      targetId: input.key,
      before: { enabled: current.enabled, rollout: current.rollout },
      after: { enabled: input.enabled, rollout: input.rollout },
    });
    return updated!;
  });
}
