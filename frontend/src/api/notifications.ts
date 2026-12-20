import { MOCKS } from "@/config";
import { request } from "@/lib/http";
import { db, delay, me } from "@/mocks/db";
import type { AppNotification } from "@/types";

type NotificationsApi = {
  list: () => Promise<AppNotification[]>;
  unreadCount: () => Promise<number>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  // Long polling. Only the real service has it: waits until the unread number is no longer `known`.
  waitForChange?: (known: number) => Promise<number>;
};

// The notifications that belong to the signed-in user.
function myNotifications(): AppNotification[] {
  return db.notifications.filter((n) => n.userId === me());
}

const mockNotifications: NotificationsApi = {
  async list() {
    await delay();
    return myNotifications().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async unreadCount() {
    await delay(40);
    return myNotifications().filter((n) => !n.read).length;
  },

  async markRead(id) {
    await delay(40);
    const note = myNotifications().find((n) => n.id === id);
    if (note) {
      note.read = true;
    }
  },

  async markAllRead() {
    await delay(40);
    for (const note of myNotifications()) {
      note.read = true;
    }
  },
};

const realNotifications: NotificationsApi = {
  list() {
    return request<AppNotification[]>("notifications", "/notifications");
  },

  async unreadCount() {
    const result = await request<{ count: number }>("notifications", "/notifications/unread-count");
    return result.count;
  },

  async markRead(id) {
    await request("notifications", "/notifications/" + id + "/read", { method: "POST" });
  },

  async markAllRead() {
    await request("notifications", "/notifications/read-all", { method: "POST" });
  },

  async waitForChange(known) {
    const result = await request<{ count: number }>("notifications", "/notifications/unread-count/wait", { query: { known: known } });
    return result.count;
  },
};

export const notifications: NotificationsApi = MOCKS.notifications ? mockNotifications : realNotifications;
