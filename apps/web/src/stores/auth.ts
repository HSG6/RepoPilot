import { create } from "zustand";

export type AuthUser = {
  id: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
  locale: string;
  scopes: string[];
  csrf_token?: string | null;
};

type AuthState = {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
};

// Authentication is derived from the signed HTTP-only server session. Do not
// persist profile data or CSRF material in browser storage.
export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
