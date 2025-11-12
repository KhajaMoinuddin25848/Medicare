"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Activity,
  Users,
  UserCog,
  Calendar,
  AlertCircle,
  Heart,
  Loader2,
  FileText,
  TestTube,
  Pill,
  DollarSign,
  Bed,
  Package,
  BarChart,
  Stethoscope,
  Shield,
  LogOut,
  User,
} from "lucide-react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Stats = {
  totalPatients: number;
  totalDoctors: number;
  totalDepartments: number;
  todaysAppointments: number;
};

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending, refetch } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push("/login");
    }
  }, [session, isPending, router]);

  useEffect(() => {
    async function fetchData() {
      if (!session?.user) return;

      try {
        setLoading(true);
        const token = localStorage.getItem("bearer_token");
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        const [statsRes] = await Promise.all([fetch("/api/stats", { headers })]);

        if (!statsRes.ok) {
          throw new Error("Failed to fetch data");
        }

        const statsData = await statsRes.json();
        setStats(statsData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [session]);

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

  if (isPending || !session?.user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const moduleCards = [
    {
      title: "Patient Management",
      description: "Register and manage patient records",
      icon: Users,
      href: "/patients",
      color: "bg-blue-100 dark:bg-blue-900/30 text-blue-600",
    },
    {
      title: "Appointments",
      description: "Schedule and manage appointments",
      icon: Calendar,
      href: "/appointments",
      color: "bg-green-100 dark:bg-green-900/30 text-green-600",
    },
    {
      title: "Clinical / EMR",
      description: "Electronic medical records and notes",
      icon: FileText,
      href: "/clinical",
      color: "bg-purple-100 dark:bg-purple-900/30 text-purple-600",
    },
    {
      title: "Laboratory",
      description: "Lab tests and results management",
      icon: TestTube,
      href: "/laboratory",
      color: "bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600",
    },
    {
      title: "Radiology",
      description: "Imaging and radiology reports",
      icon: Activity,
      href: "/radiology",
      color: "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600",
    },
    {
      title: "Pharmacy",
      description: "Medicine inventory and dispensing",
      icon: Pill,
      href: "/pharmacy",
      color: "bg-pink-100 dark:bg-pink-900/30 text-pink-600",
    },
    {
      title: "Billing & Finance",
      description: "Patient billing and payments",
      icon: DollarSign,
      href: "/billing",
      color: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600",
    },
    {
      title: "Insurance & TPA",
      description: "Insurance claims and pre-authorization",
      icon: Shield,
      href: "/insurance",
      color: "bg-orange-100 dark:bg-orange-900/30 text-orange-600",
    },
    {
      title: "Bed Management",
      description: "Ward, bed, and OT management",
      icon: Bed,
      href: "/beds",
      color: "bg-red-100 dark:bg-red-900/30 text-red-600",
    },
    {
      title: "Inventory",
      description: "Medical supplies and procurement",
      icon: Package,
      href: "/inventory",
      color: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600",
    },
    {
      title: "Doctors & Staff",
      description: "Staff profiles and schedules",
      icon: Stethoscope,
      href: "/doctors",
      color: "bg-teal-100 dark:bg-teal-900/30 text-teal-600",
    },
    {
      title: "Reports & Analytics",
      description: "MIS reports and dashboards",
      icon: BarChart,
      href: "/reports",
      color: "bg-violet-100 dark:bg-violet-900/30 text-violet-600",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <Skeleton className="h-12 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              <p>Error loading dashboard: {error}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Heart className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  MediCare HMS
                </h1>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Hospital Management System
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button variant="outline" size="sm">
                  Home
                </Button>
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
                  <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Welcome back, {session.user.name}!
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Here's what's happening in your hospital today.
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Total Patients
              </CardTitle>
              <Users className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats?.totalPatients || 0}+
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Registered patients
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Appointments
              </CardTitle>
              <Calendar className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats?.todaysAppointments || 0}+
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Today's appointments
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Medical Staff
              </CardTitle>
              <Stethoscope className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats?.totalDoctors || 0}+
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Active doctors
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Departments
              </CardTitle>
              <Activity className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {stats?.totalDepartments || 0}+
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Medical departments
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Quick Actions
          </h3>
          <div className="flex flex-wrap gap-3">
            <Link href="/patients/register">
              <Button className="gap-2">
                <Users className="h-4 w-4" />
                Register Patient
              </Button>
            </Link>
            <Link href="/appointments/book">
              <Button variant="outline" className="gap-2">
                <Calendar className="h-4 w-4" />
                Book Appointment
              </Button>
            </Link>
            <Link href="/clinical">
              <Button variant="outline" className="gap-2">
                <FileText className="h-4 w-4" />
                New EMR
              </Button>
            </Link>
          </div>
        </div>

        {/* All Modules */}
        <div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
            Hospital Modules
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {moduleCards.map((module) => (
              <Link key={module.title} href={module.href}>
                <Card className="hover:shadow-lg transition-all cursor-pointer h-full">
                  <CardHeader>
                    <div
                      className={`${module.color} w-12 h-12 rounded-lg flex items-center justify-center mb-3`}
                    >
                      <module.icon className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-lg">{module.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {module.description}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}