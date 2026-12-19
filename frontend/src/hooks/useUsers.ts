"use client";

import { account } from "@/api";
import type { User } from "@/types";
import { useAsync } from "./useAsync";

// Listings and offers only carry user ids (like the real services), so we look the names up here.
// userById never returns undefined: an unknown id gives a plain "Member".
export function useUsers(ids: string[]) {
  const unique: string[] = [];
  for (const id of ids) {
    if (id && !unique.includes(id)) {
      unique.push(id);
    }
  }
  unique.sort();
  const key = unique.join(",");

  const result = useAsync(async () => {
    if (key === "") {
      return [] as User[];
    }
    return account.getUsers(key.split(","));
  }, [key]);

  const unknownUser: User = {
    id: "?",
    name: "Member",
    handle: "",
    email: "",
    location: "",
    bio: "",
    joined: "",
    rating: 0,
    reviewCount: 0,
    verified: false,
    status: "active",
    role: "member",
  };

  function userById(id: string): User {
    if (result.data) {
      for (const user of result.data) {
        if (user.id === id) {
          return user;
        }
      }
    }
    return unknownUser;
  }

  return { userById: userById };
}
