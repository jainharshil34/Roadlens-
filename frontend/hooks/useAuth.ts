import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { decodeToken } from "@/lib/jwt";
import { toast } from "@/hooks/useToast";

export interface UserProfile {
  id: number;
  email: string;
  name: string;
  role: string; // "citizen" | "official" | "engineer" | "authority"
  region?: string;
}

export function useAuth() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const res = await api.get("/auth/me");
      const data = res.data;
      setUser({
        id: data.id,
        email: data.email,
        name: data.full_name || data.name || "",
        role: (data.role || "CITIZEN").toString().toLowerCase(),
        region: data.region || "",
      });
    } catch (err) {
      console.error("Failed to fetch user profile", err);
      setUser(null);
      localStorage.removeItem("roadlens_token");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("roadlens_token");
    if (token) {
      const decoded = decodeToken(token);
      if (decoded) {
        // Optimistic load from token
        setUser({
          id: Number(decoded.sub || decoded.id || 0),
          email: decoded.email || "",
          name: decoded.name || "",
          role: (decoded.role || "CITIZEN").toString().toLowerCase(),
          region: decoded.region || "",
        });
        fetchProfile();
      } else {
        localStorage.removeItem("roadlens_token");
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await api.post("/auth/login", { email, password });

      const token = res.data.access_token;
      localStorage.setItem("roadlens_token", token);
      
      const decoded = decodeToken(token);
      const role = (decoded?.role || "CITIZEN").toString().toUpperCase();
      
      toast("Successfully authenticated to RoadLens AI.");
      
      if (role === "CITIZEN") {
        router.push("/dashboard/citizen");
      } else {
        router.push("/dashboard/official");
      }
      
      await fetchProfile();
      return true;
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const msg =
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join(", ")
            : err.message?.includes("Network")
              ? "Cannot reach API server. Is the backend running on port 8000?"
              : "Authentication failed. Please check your credentials.";
      toast(msg);
      throw err;
    }
  };

  const register = async (email: string, password: string, name: string, role: string, region: string) => {
    try {
      await api.post("/auth/register", {
        email,
        password,
        full_name: name,
      });

      toast("Account registered successfully! Redirecting...");
      
      // Auto login after registration
      return await login(email, password);
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Registration failed. Email might be in use.";
      toast(msg);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem("roadlens_token");
    setUser(null);
    toast("Logged out of RoadLens AI.");
    router.push("/login");
  };

  return {
    user,
    loading,
    login,
    register,
    logout,
    refreshUser: fetchProfile,
  };
}
