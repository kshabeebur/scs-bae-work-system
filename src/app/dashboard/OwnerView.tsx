"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { UserProfile } from "./page";
import { WorkReport, StatusBadge } from "./EmployeeView";
import {
  Users,
  Search,
  Download,
  Calendar,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  RefreshCw,
} from "lucide-react";

type PeriodFilter = "all" | "daily" | "weekly" | "monthly" | "specific" | "range";

export default function OwnerView({ profile }: { profile: UserProfile }) {
  const [employees, setEmployees] = useState<UserProfile[]>([]);
  const [selectedEmpId, setSelectedEmpId] = useState<string>("");
  const [reports, setReports] = useState<WorkReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [specificDate, setSpecificDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Fetch live employee list from profiles table
  const fetchEmployees = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("role", "employee")
      .order("created_at", { ascending: true });

    if (!error && data && data.length > 0) {
      const empList = data as UserProfile[];
      setEmployees(empList);
      setSelectedEmpId((prev) =>
        prev && empList.some((e) => e.id === prev) ? prev : empList[0].id
      );
    } else {
      setEmployees([]);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // Fetch reports for the selected employee using their UUID (employee_uuid)
  const fetchEmployeeReports = useCallback(async () => {
    if (!selectedEmpId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("work_reports")
      .select("*")
      .eq("employee_uuid", selectedEmpId)
      .order("report_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (!error && data) {
      setReports(data as WorkReport[]);
    } else {
      setReports([]);
    }
    setLoading(false);
  }, [selectedEmpId]);

  useEffect(() => {
    fetchEmployeeReports();
  }, [fetchEmployeeReports]);

  const activeEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmpId),
    [employees, selectedEmpId]
  );

  const activeEmployeeLabel = activeEmployee
    ? activeEmployee.full_name === activeEmployee.user_id
      ? activeEmployee.user_id
      : `${activeEmployee.full_name} – ${activeEmployee.user_id}`
    : "Employee";

  const filteredReports = useMemo(() => {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 7);
    const weekAgoStr = weekAgo.toISOString().split("T")[0];

    const monthStartStr = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}-01`;

    return reports.filter((r) => {
      if (periodFilter === "daily" && r.report_date !== todayStr) return false;
      if (periodFilter === "weekly" && (r.report_date < weekAgoStr || r.report_date > todayStr))
        return false;
      if (periodFilter === "monthly" && (r.report_date < monthStartStr || r.report_date > todayStr))
        return false;
      if (periodFilter === "specific" && specificDate && r.report_date !== specificDate)
        return false;
      if (periodFilter === "range") {
        if (startDate && r.report_date < startDate) return false;
        if (endDate && r.report_date > endDate) return false;
      }

      if (statusFilter !== "ALL" && r.work_status !== statusFilter) return false;

      if (
        searchQuery.trim() !== "" &&
        !r.work_title.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }

      return true;
    });
  }, [reports, periodFilter, specificDate, startDate, endDate, statusFilter, searchQuery]);

  const totalCount = filteredReports.length;
  const completedCount = filteredReports.filter((r) => r.work_status === "Completed").length;
  const inProgressCount = filteredReports.filter((r) => r.work_status === "In Progress").length;
  const pendingCount = filteredReports.filter((r) => r.work_status === "Pending").length;

  const handleExportCSV = () => {
    if (filteredReports.length === 0) {
      alert("No reports available to export for the current filter.");
      return;
    }

    const headers = [
      "Employee Name",
      "Employee ID",
      "Date",
      "Work Title",
      "Work Description",
      "Work Status",
      "Follow-up / Remarks",
    ];

    const escapeCSV = (val: string) => {
      const clean = (val || "").replace(/"/g, '""');
      return `"${clean}"`;
    };

    const empName = activeEmployee?.full_name || "";
    const empCode = activeEmployee?.user_id || "";

    const rows = filteredReports.map((r) =>
      [
        escapeCSV(empName),
        escapeCSV(empCode || r.employee_user_id),
        escapeCSV(r.report_date),
        escapeCSV(r.work_title),
        escapeCSV(r.work_description),
        escapeCSV(r.work_status),
        escapeCSV(r.remarks),
      ].join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `SCS_BAE_${empCode || "Employee"}_Work_Reports_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRefresh = async () => {
    await fetchEmployees();
    await fetchEmployeeReports();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-900">
            Owner Monitoring Dashboard — SCS &amp; BAE
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Select an employee section below to inspect their individual daily work reports.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-navy-900 text-white">
            <Eye className="w-3.5 h-3.5 text-blue-300" /> View-Only Access ({profile.user_id})
          </span>
        </div>
      </div>

      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5" /> Select Employee Section (Separated Records)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {employees.map((emp) => {
            const isActive = selectedEmpId === emp.id;
            const displayLabel =
              emp.full_name === emp.user_id
                ? emp.user_id
                : `${emp.full_name} – ${emp.user_id}`;
            return (
              <button
                key={emp.id}
                onClick={() => setSelectedEmpId(emp.id)}
                className={`px-4 py-3 rounded-lg text-sm font-semibold text-left transition-all border ${
                  isActive
                    ? "bg-navy-900 text-white border-navy-900 shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:border-blue-300"
                }`}
              >
                <div className="truncate">{displayLabel}</div>
                <div
                  className={`text-xs font-normal mt-0.5 ${
                    isActive ? "text-blue-300" : "text-slate-400"
                  }`}
                >
                  {isActive ? "Currently Viewing" : "Click to view reports"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <h2 className="text-lg font-bold text-navy-900 flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
          Showing Reports for: <span className="text-blue-700">{activeEmployeeLabel}</span>
        </h2>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
          >
            <Download className="w-4 h-4" /> Export to Excel (CSV)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-blue-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">Total Reports</span>
            <FileText className="w-5 h-5 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-navy-900">{totalCount}</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-emerald-600">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">Completed Tasks</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-navy-900">{completedCount}</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">In-Progress Tasks</span>
            <Clock className="w-5 h-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-navy-900">{inProgressCount}</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 border-l-rose-500">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">Pending Tasks</span>
            <AlertCircle className="w-5 h-5 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-navy-900">{pendingCount}</div>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase text-slate-500 mr-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> Date View:
          </span>

          {(
            [
              { key: "all", label: "All Reports" },
              { key: "daily", label: "Daily (Today)" },
              { key: "weekly", label: "Weekly (Last 7 Days)" },
              { key: "monthly", label: "Monthly (This Month)" },
              { key: "specific", label: "Specific Date" },
              { key: "range", label: "Date Range" },
            ] as { key: PeriodFilter; label: string }[]
          ).map((btn) => (
            <button
              key={btn.key}
              onClick={() => setPeriodFilter(btn.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                periodFilter === btn.key
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {periodFilter === "specific" && (
          <div className="flex items-center gap-3 pt-1">
            <label className="text-sm font-medium text-slate-700">Select Date:</label>
            <input
              type="date"
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        )}

        {periodFilter === "range" && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">From:</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">To:</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div className="md:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeEmployee?.user_id || "employee"}'s reports by work title...`}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-600 outline-none"
            >
              <option value="ALL">All Work Statuses</option>
              <option value="Completed">Completed Only</option>
              <option value="In Progress">In Progress Only</option>
              <option value="Pending">Pending Only</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-navy-900">
            {activeEmployeeLabel} — Work Log Records
          </h3>
          <span className="text-xs font-medium text-slate-500">
            {filteredReports.length} report(s) found
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500">
            Loading {activeEmployee?.user_id || "employee"}&apos;s reports...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            No work reports found for <strong>{activeEmployeeLabel}</strong> matching your selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-semibold">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Work Title</th>
                  <th className="py-3.5 px-4">Work Description</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Follow-up / Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-900">
                      {report.report_date}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-navy-900">
                      {report.work_title}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-md whitespace-pre-line">
                      {report.work_description}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={report.work_status} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                      {report.remarks || <span className="text-slate-400 italic">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
