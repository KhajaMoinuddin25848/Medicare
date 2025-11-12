"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Calendar, Clock, User, UserCog, Building2, FileText, CheckCircle } from "lucide-react";
import Link from "next/link";

type Appointment = {
  id: number;
  patientId: number;
  doctorId: number;
  departmentId: number;
  appointmentDate: string;
  appointmentTime: string;
  status: string;
  reason: string;
  notes: string | null;
  createdAt: string;
};

type Patient = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
};

type Doctor = {
  id: number;
  firstName: string;
  lastName: string;
  specialization: string;
};

type Department = {
  id: number;
  name: string;
};

export default function AppointmentDetailsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [department, setDepartment] = useState<Department | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isBooked = searchParams.get("booked") === "true";

  useEffect(() => {
    async function fetchAppointmentDetails() {
      try {
        const appointmentRes = await fetch(`/api/appointments?id=${params.id}`);
        
        if (!appointmentRes.ok) {
          throw new Error("Appointment not found");
        }

        const appointmentData = await appointmentRes.json();
        setAppointment(appointmentData);

        // Fetch related data
        const [patientRes, doctorRes, deptRes] = await Promise.all([
          fetch(`/api/patients?id=${appointmentData.patientId}`),
          fetch(`/api/doctors?id=${appointmentData.doctorId}`),
          fetch(`/api/departments?id=${appointmentData.departmentId}`),
        ]);

        const [patientData, doctorData, deptData] = await Promise.all([
          patientRes.json(),
          doctorRes.json(),
          deptRes.json(),
        ]);

        setPatient(patientData);
        setDoctor(doctorData);
        setDepartment(deptData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setLoading(false);
      }
    }

    if (params.id) {
      fetchAppointmentDetails();
    }
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8 flex items-center justify-center">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              <p>Error: {error || "Appointment not found"}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "default";
      case "completed":
        return "secondary";
      case "cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="bg-white dark:bg-gray-800 border-b">
        <div className="max-w-4xl mx-auto px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Appointment Details
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                View appointment information
              </p>
            </div>
            <Link href="/dashboard">
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-8 space-y-6">
        {isBooked && (
          <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-center gap-2 text-green-700 dark:text-green-400">
            <CheckCircle className="h-5 w-5" />
            <p>Appointment booked successfully!</p>
          </div>
        )}

        {/* Appointment Status */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Appointment #{appointment.id}</CardTitle>
              <Badge variant={getStatusColor(appointment.status)}>
                {appointment.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Date</p>
                <p className="text-lg font-semibold mt-1 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  {new Date(appointment.appointmentDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Time</p>
                <p className="text-lg font-semibold mt-1 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-gray-400" />
                  {appointment.appointmentTime}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Patient Information */}
        {patient && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Patient Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-lg font-semibold">
                  {patient.firstName} {patient.lastName}
                </p>
                <p className="text-gray-600 dark:text-gray-400">{patient.email}</p>
                <Link href={`/patients/${patient.id}`}>
                  <Button variant="outline" size="sm" className="mt-2">
                    View Patient Profile
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Doctor Information */}
        {doctor && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCog className="h-5 w-5" />
                Doctor Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-lg font-semibold">
                  Dr. {doctor.firstName} {doctor.lastName}
                </p>
                <p className="text-gray-600 dark:text-gray-400">{doctor.specialization}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Department Information */}
        {department && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Department
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{department.name}</p>
            </CardContent>
          </Card>
        )}

        {/* Appointment Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Appointment Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Reason for Visit</p>
                <p className="text-lg font-semibold mt-1">{appointment.reason}</p>
              </div>
              {appointment.notes && (
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Additional Notes</p>
                  <p className="text-gray-700 dark:text-gray-300 mt-1 whitespace-pre-wrap">
                    {appointment.notes}
                  </p>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Created On</p>
                <p className="text-gray-700 dark:text-gray-300 mt-1">
                  {new Date(appointment.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4">
          <Link href="/appointments/book" className="flex-1">
            <Button className="w-full">Book Another Appointment</Button>
          </Link>
          <Link href="/dashboard" className="flex-1">
            <Button variant="outline" className="w-full">View All Appointments</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
