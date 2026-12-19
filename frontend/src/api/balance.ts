import { MOCKS } from "@/config";
import { request } from "@/lib/http";
import { addLedger, db, delay, me } from "@/mocks/db";
import type { LedgerEntry } from "@/types";

type BalanceApi = {
  get: () => Promise<{ credits: number }>;
  ledger: () => Promise<LedgerEntry[]>;
  topUp: (amount: number) => Promise<{ credits: number }>;
};

const mockBalance: BalanceApi = {
  async get() {
    await delay(60);
    const credits = db.balances[me()] || 0;
    return { credits: credits };
  },

  async ledger() {
    await delay();
    const rows = db.ledger[me()];
    if (!rows) {
      return [];
    }
    return rows;
  },

  async topUp(amount) {
    await delay();
    addLedger(me(), "grant", amount, "Simulated member pack (+" + amount + " credits)");
    return { credits: db.balances[me()] };
  },
};

// Staking, refunds and the deal bonus are done by the Offers and Deal services,
// which call the Balance service from the backend. The frontend only reads and adds balance.
const realBalance: BalanceApi = {
  get() {
    return request<{ credits: number }>("balance", "/balance/me");
  },

  ledger() {
    return request<LedgerEntry[]>("balance", "/balance/ledger");
  },

  topUp(amount) {
    return request<{ credits: number }>("balance", "/balance/top-up", { method: "POST", body: { amount: amount } });
  },
};

export const balance: BalanceApi = MOCKS.balance ? mockBalance : realBalance;
