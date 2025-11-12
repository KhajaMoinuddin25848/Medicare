"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient, useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import Link from "next/link";
import { Heart, Loader2 } from "lucide-react";

const ROLES = [
  "Admin",
  "Doctor",
  "Nurse",
  "Patient",
  "Reception",
  "Lab Technician",
  "Radiologist",
  "Pharmacist",
  "Billing Staff",
  "Insurance Coordinator",
];

export default function RegisterPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "",
  });

  useEffect(() => {
    if (!isPending && session?.user) {
      router.push("/dashboard");
    }
  }, [session, isPending, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (formData.password.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }

    if (!formData.role) {
      toast.error("Please select a role");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await authClient.signUp.email({
        email: formData.email,
        password: formData.password,
        name: formData.name,
        callbackURL: "/login?registered=true",
      });

      if (error?.code) {
        const errorMap: Record<string, string> = {
          USER_ALREADY_EXISTS: "Email already registered. Please login instead.",
          INVALID_EMAIL: "Invalid email address",
          WEAK_PASSWORD: "Password is too weak",
        };
        toast.error(errorMap[error.code] || "Registration failed. Please try again.");
        return;
      }

      // Update user with role (we'll need to create an API endpoint for this)
      try {
        const token = localStorage.getItem("bearer_token");
        if (token) {
          await fetch("/api/user/update-role", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ role: formData.role }),
          });
        }
      } catch (roleError) {
        console.error("Failed to update role:", roleError);
      }

      toast.success("Account created successfully! Please log in.");
      router.push("/login?registered=true");
    } catch (error) {
      toast.error("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" style={{ filter: "drop-shadow(0 0 8px var(--neon-pink))" }} />
      </div>
    );
  }

  if (session?.user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center p-6">
      {/* Neon grid background effect */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#4f4f4f12_1px,transparent_1px),linear-gradient(to_bottom,#4f4f4f12_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />
      
      <div className="w-full max-w-md relative z-10">
        {/* Logo with neon glow */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div 
            className="bg-primary p-3 rounded-lg relative"
            style={{ 
              boxShadow: "0 0 20px var(--neon-pink), 0 0 40px var(--neon-pink), 0 0 60px var(--neon-pink)",
              border: "1px solid var(--neon-pink)"
            }}
          >
            <Heart className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <h1 
              className="text-2xl font-bold text-foreground"
              style={{ textShadow: "0 0 10px var(--neon-cyan)" }}
            >
              MediCare Hospital
            </h1>
            <p className="text-sm text-muted-foreground">
              Healthcare Management System
            </p>
          </div>
        </div>

        <Card 
          className="border-2 relative backdrop-blur-sm bg-card/80"
          style={{ 
            borderColor: "var(--neon-purple)",
            boxShadow: "0 0 15px rgba(168, 85, 247, 0.4), inset 0 0 15px rgba(168, 85, 247, 0.1)"
          }}
        >
          <CardHeader>
            <CardTitle className="text-foreground" style={{ textShadow: "0 0 8px var(--neon-pink)" }}>
              Create an Account
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Register to access the hospital management system
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-foreground">Full Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Dr. John Smith"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  required
                  disabled={isLoading}
                  className="border-border bg-input/50 text-foreground placeholder:text-muted-foreground focus:border-primary transition-all"
                  style={{ boxShadow: "0 0 5px rgba(168, 85, 247, 0.2)" }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-foreground">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="doctor@hospital.com"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                  disabled={isLoading}
                  className="border-border bg-input/50 text-foreground placeholder:text-muted-foreground focus:border-primary transition-all"
                  style={{ boxShadow: "0 0 5px rgba(168, 85, 247, 0.2)" }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role" className="text-foreground">Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) =>
                    setFormData({ ...formData, role: value })
                  }
                  disabled={isLoading}
                >
                  <SelectTrigger 
                    id="role" 
                    className="border-border bg-input/50 text-foreground focus:border-primary transition-all"
                    style={{ boxShadow: "0 0 5px rgba(168, 85, 247, 0.2)" }}
                  >
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    {ROLES.map((role) => (
                      <SelectItem key={role} value={role} className="text-foreground hover:bg-accent">
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-foreground">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  required
                  disabled={isLoading}
                  autoComplete="off"
                  className="border-border bg-input/50 text-foreground placeholder:text-muted-foreground focus:border-primary transition-all"
                  style={{ boxShadow: "0 0 5px rgba(168, 85, 247, 0.2)" }}
                />
                <p className="text-xs text-muted-foreground">
                  Must be at least 8 characters long
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-foreground">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({ ...formData, confirmPassword: e.target.value })
                  }
                  required
                  disabled={isLoading}
                  autoComplete="off"
                  className="border-border bg-input/50 text-foreground placeholder:text-muted-foreground focus:border-primary transition-all"
                  style={{ boxShadow: "0 0 5px rgba(168, 85, 247, 0.2)" }}
                />
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-4">
              <Button
                type="submit"
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-semibold transition-all"
                disabled={isLoading}
                style={{ 
                  boxShadow: "0 0 15px var(--neon-pink), 0 0 30px var(--neon-pink)",
                  border: "1px solid var(--neon-pink)"
                }}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  "Register"
                )}
              </Button>

              <div className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="text-primary hover:text-primary/80 font-medium transition-colors"
                  style={{ textShadow: "0 0 8px var(--neon-cyan)" }}
                >
                  Login here
                </Link>
              </div>
            </CardFooter>
          </form>
        </Card>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          <Link 
            href="/" 
            className="hover:text-primary transition-colors inline-flex items-center gap-1"
            style={{ textShadow: "0 0 5px var(--neon-cyan)" }}
          >
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}