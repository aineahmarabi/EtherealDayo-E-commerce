import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type StaffRole = "admin" | "cashier";

interface AdminAuthState {
  isAuthenticated: boolean;
  role: StaffRole | null;
  name: string;
  authenticate: (role: StaffRole, name: string) => void;
  logout: () => void;
}

export const useAdminAuth = create<AdminAuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      role: null,
      name: "",
      authenticate: (role, name) => set({ isAuthenticated: true, role, name }),
      logout: () => set({ isAuthenticated: false, role: null, name: "" }),
    }),
    {
      name: "ethereal-admin-auth",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
