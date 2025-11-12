"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Activity, 
  Users, 
  Calendar, 
  UserCog, 
  Heart, 
  Shield,
  Clock,
  Award,
  LogOut,
  User
} from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Stats {
  totalPatients: number;
  totalDoctors: number;
  totalDepartments: number;
  todaysAppointments: number;
  pendingAppointments: number;
  completedAppointments: number;
}

export default function Home() {
  const { data: session, isPending, refetch } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch("/api/stats");
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setIsLoadingStats(false);
      }
    };

    fetchStats();
  }, []);

  const handleSignOut = async () => {
    const { error } = await authClient.signOut();
    if (error?.code) {
      toast.error("Failed to sign out");
    } else {
      localStorage.removeItem("bearer_token");
      refetch();
      toast.success("Signed out successfully");
      router.push("/");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Heart className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  MediCare Hospital
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Healthcare Management System
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {!isPending && session?.user ? (
                <>
                  <Link href="/dashboard">
                    <Button variant="outline">Dashboard</Button>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="rounded-full">
                        <User className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-medium">{session.user.name}</p>
                          <p className="text-xs text-gray-500">{session.user.email}</p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => router.push("/dashboard")}>
                        Dashboard
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign Out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="outline">Login</Button>
                  </Link>
                  <Link href="/register">
                    <Button>Register</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">
            Welcome to MediCare Hospital
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-12 max-w-3xl mx-auto">
            A comprehensive hospital management system designed to streamline patient care, 
            appointments, and medical staff coordination.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link href="/appointments/book">
              <Button size="lg" className="text-lg px-8 py-6">
                <Calendar className="mr-2 h-5 w-5" />
                Book Appointment
              </Button>
            </Link>
            <Link href="/patients/register">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                <Users className="mr-2 h-5 w-5" />
                Register Patient
              </Button>
            </Link>
            <Link href="/doctors">
              <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                <UserCog className="mr-2 h-5 w-5" />
                View Doctors
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-6 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto">
          <h3 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-12">
            Our Services
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="bg-blue-100 dark:bg-blue-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Calendar className="h-6 w-6 text-blue-600" />
                </div>
                <CardTitle>Easy Scheduling</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">
                  Book appointments online with our skilled doctors across multiple departments.
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="bg-green-100 dark:bg-green-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <UserCog className="h-6 w-6 text-green-600" />
                </div>
                <CardTitle>Expert Doctors</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">
                  Access to experienced medical professionals specialized in various fields.
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="bg-purple-100 dark:bg-purple-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Shield className="h-6 w-6 text-purple-600" />
                </div>
                <CardTitle>Patient Records</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">
                  Secure and comprehensive electronic health records management system.
                </p>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="bg-orange-100 dark:bg-orange-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                  <Clock className="h-6 w-6 text-orange-600" />
                </div>
                <CardTitle>24/7 Emergency</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 dark:text-gray-400">
                  Round-the-clock emergency services with immediate medical attention.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Departments Section */}
      <section className="py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <h3 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-12">
            Medical Departments
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              "Cardiology",
              "Pediatrics",
              "Orthopedics",
              "Emergency",
              "Neurology",
              "General Medicine",
              "Surgery",
              "Dermatology",
            ].map((dept) => (
              <Card key={dept} className="text-center hover:shadow-md transition-shadow">
                <CardContent className="pt-6">
                  <Activity className="h-8 w-8 mx-auto mb-3 text-blue-600" />
                  <p className="font-medium text-gray-900 dark:text-white">{dept}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-6 bg-blue-600 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <Award className="h-12 w-12 mx-auto mb-4" />
              {isLoadingStats ? (
                <p className="text-4xl font-bold mb-2">...</p>
              ) : (
                <p className="text-4xl font-bold mb-2">{stats?.totalDoctors || 0}+</p>
              )}
              <p className="text-blue-100">Expert Doctors</p>
            </div>
            <div>
              <Users className="h-12 w-12 mx-auto mb-4" />
              {isLoadingStats ? (
                <p className="text-4xl font-bold mb-2">...</p>
              ) : (
                <p className="text-4xl font-bold mb-2">{stats?.totalPatients || 0}+</p>
              )}
              <p className="text-blue-100">Registered Patients</p>
            </div>
            <div>
              <Activity className="h-12 w-12 mx-auto mb-4" />
              {isLoadingStats ? (
                <p className="text-4xl font-bold mb-2">...</p>
              ) : (
                <p className="text-4xl font-bold mb-2">{stats?.totalDepartments || 0}</p>
              )}
              <p className="text-blue-100">Departments</p>
            </div>
            <div>
              <Clock className="h-12 w-12 mx-auto mb-4" />
              <p className="text-4xl font-bold mb-2">24/7</p>
              <p className="text-blue-100">Emergency Care</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
            Ready to Get Started?
          </h3>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-8">
            Join thousands of patients who trust us with their healthcare needs.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            {!isPending && session?.user ? (
              <Link href="/dashboard">
                <Button size="lg" className="text-lg px-8 py-6">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/register">
                  <Button size="lg" className="text-lg px-8 py-6">
                    Register Now
                  </Button>
                </Link>
                <Link href="/login">
                  <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                    Login
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Heart className="h-6 w-6 text-white" />
            </div>
            <h4 className="text-xl font-bold">MediCare Hospital</h4>
          </div>
          <p className="text-gray-400 mb-6">
            Providing quality healthcare services with compassion and excellence.
          </p>
          <div className="flex flex-wrap gap-6 justify-center text-sm text-gray-400">
            <Link href="/dashboard" className="hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link href="/appointments/book" className="hover:text-white transition-colors">
              Book Appointment
            </Link>
            <Link href="/patients/register" className="hover:text-white transition-colors">
              Register Patient
            </Link>
            <Link href="/doctors" className="hover:text-white transition-colors">
              Our Doctors
            </Link>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-800 text-sm text-gray-500">
            © 2025 MediCare Hospital. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}