import { onSchedule } from "firebase-functions/v2/scheduler";
import { getAuth } from "firebase-admin/auth";

const GRACE_PERIOD_MS = 15 * 60 * 1000; // 15 minutes

export const deleteUnverifiedUsers = onSchedule(
  "every 15 minutes",
  async () => {
    const auth = getAuth();
    const now = Date.now();

    const deleteBatch = async (nextPageToken) => {
      const result = await auth.listUsers(1000, nextPageToken);

      for (const user of result.users) {
        // Skip verified users
        if (user.emailVerified) continue;

        const creationTime = user.metadata.creationTime || "";
        const createdAt = new Date(creationTime).getTime();

        // Delete if older than grace period
        if (now - createdAt > GRACE_PERIOD_MS) {
          try {
            await auth.deleteUser(user.uid);
            console.log(`🗑 Deleted unverified user: ${user.email}`);
          } catch (err) {
            console.error(`❌ Failed to delete ${user.email}:`, err);
          }
        }
      }

      // Handle pagination
      if (result.pageToken) {
        await deleteBatch(result.pageToken);
      }
    };

    await deleteBatch();
  }
);
