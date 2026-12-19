import { MOCKS } from "@/config";
import { WELCOME_CREDITS } from "@/constants";
import { ApiError, clearToken, getToken, request, setToken } from "@/lib/http";
import { addLedger, db, delay, me, userOf } from "@/mocks/db";
import type { LoginInput, RegisterInput, User } from "@/types";

// Everything the Account service offers. The mock and the real version have the same shape.
type AccountApi = {
  me: () => Promise<User | null>;
  login: (input: LoginInput) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  getUsers: (ids: string[]) => Promise<User[]>;
  updateBio: (bio: string) => Promise<User>;
  // Only the mock has these. They let you test buyer, seller and admin in one browser.
  personas?: () => User[];
  switchPersona?: (id: string) => Promise<User>;
};

const mockAccount: AccountApi = {
  async me() {
    await delay(60);
    const user = userOf(me());
    if (!user) {
      return null;
    }
    return user;
  },

  async login(input) {
    await delay();
    const user = db.users.find((u) => u.email === input.email);
    if (!user) {
      throw new ApiError("No account with that email.", 401);
    }
    if (user.status === "suspended") {
      throw new ApiError("This account is suspended.", 403);
    }
    db.currentUserId = user.id;
    return user;
  },

  async register(input) {
    await delay();
    const taken = db.users.some((u) => u.email === input.email);
    if (taken) {
      throw new ApiError("That email is already registered.", 409);
    }

    const name = input.name.trim();
    const newUser: User = {
      id: "u_" + Date.now(),
      name: name,
      handle: "@" + name.toLowerCase().split(" ").join("_"),
      email: input.email,
      location: input.location,
      bio: "New Bidz member exploring person-to-person finds.",
      joined: String(new Date().getFullYear()),
      rating: 5,
      reviewCount: 0,
      verified: true,
      status: "active",
      role: "member",
    };
    db.users.unshift(newUser);
    db.balances[newUser.id] = 0;
    addLedger(newUser.id, "grant", WELCOME_CREDITS, "New member credit grant");
    db.currentUserId = newUser.id;
    return newUser;
  },

  async logout() {
    await delay(40);
    db.currentUserId = null;
  },

  async getUsers(ids) {
    await delay(40);
    const found: User[] = [];
    for (const id of ids) {
      const user = userOf(id);
      if (user) {
        found.push(user);
      }
    }
    return found;
  },

  async updateBio(bio) {
    await delay();
    const user = userOf(me());
    if (!user) {
      throw new ApiError("Sign in first.", 401);
    }
    user.bio = bio;
    return user;
  },

  personas() {
    return db.users.filter((u) => u.status === "active");
  },

  async switchPersona(id) {
    await delay(40);
    const user = userOf(id);
    if (!user) {
      throw new ApiError("User not found.", 404);
    }
    db.currentUserId = id;
    return user;
  },
};

const realAccount: AccountApi = {
  async me() {
    if (!getToken()) {
      return null;
    }
    try {
      return await request<User>("account", "/users/me");
    } catch (error) {
      return null;
    }
  },

  async login(input) {
    const result = await request<{ accessToken: string }>("account", "/auth/login", {
      method: "POST",
      body: { email: input.email, password: input.password },
    });
    setToken(result.accessToken);
    return request<User>("account", "/users/me");
  },

  async register(input) {
    const result = await request<{ accessToken: string }>("account", "/auth/register", {
      method: "POST",
      body: { name: input.name, email: input.email, password: input.password, location: input.location },
    });
    setToken(result.accessToken);
    return request<User>("account", "/users/me");
  },

  async logout() {
    clearToken();
  },

  getUsers(ids) {
    return request<User[]>("account", "/users", { query: { ids: ids.join(",") } });
  },

  updateBio(bio) {
    return request<User>("account", "/users/me", { method: "PATCH", body: { bio: bio } });
  },
};

export const account: AccountApi = MOCKS.account ? mockAccount : realAccount;
