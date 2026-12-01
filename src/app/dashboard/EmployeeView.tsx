"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabaseClient";
import { UserProfile } from "./page";
import {
  PlusCircle,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  Pencil,
  Trash2,
  X,
  Save,
} from "lucide-react";

export interface WorkReport {
  id: string;
  employee_uuid: string;
  employee_user_id: string;
  report_date: string;
  work_title: string;
  work_description: string;
  work_status: "Completed" | "In Progress" | "Pending";
  remarks: string;
  created_at: string;
}

export default function EmployeeView({ profile }: { profile: UserProfile }) {
  const [reports, setReports] = useState<WorkReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const today = new Date().toISOString().split("T")[0];
  const [reportDate, setReportDate] = useState(today);
  const [workTitle, setWorkTitle] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [workStatus, setWorkStatus] = useState<"Completed" | "In Progress" | "Pending">("Completed");
  const [remarks, setRemarks] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchMyReports = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("work_reports")
      .select("*")
      .eq("employee_uuid", profile.id)
      .order("report_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (!error && data) {
      setReports(data as WorkReport[]);
    }
    setLoading(false);
  }, [profile.id]);

  useEffect(() => {
    fetchMyReports();
  }, [fetchMyReports]);

  const resetForm = () => {
    setEditingId(null);
    setReportDate(today);
    setWorkTitle("");
    setWorkDescription("");
    setWorkStatus("Completed");
    setRemarks("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    if (editingId) {
      const { error } = await supabase
        .from("work_reports")
        .update({
          report_date: reportDate,
          work_title: workTitle.trim(),
          work_description: workDescription.trim(),
          work_status: workStatus,
          remarks: remarks.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingId)
        .eq("employee_uuid", profile.id);

      if (!error) {
        resetForm();
        await fetchMyReports();
      } else {
        alert("Failed to update report: " + error.message);
      }
    } else {
      const { error } = await supabase.from("work_reports").insert({
        employee_uuid: profile.id,
        employee_user_id: profile.user_id,
        report_date: reportDate,
        work_title: workTitle.trim(),
        work_description: workDescription.trim(),
        work_status: workStatus,
        remarks: remarks.trim(),
      });

      if (!error) {
        resetForm();
        await fetchMyReports();
      } else {
        alert("Failed to submit report: " + error.message);
      }
    }

    setSubmitting(false);
  };

  const startEdit = (report: WorkReport) => {
    setEditingId(report.id);
    setReportDate(report.report_date);
    setWorkTitle(report.work_title);
    setWorkDescription(report.work_description);
    setWorkStatus(report.work_status);
    setRemarks(report.remarks || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this work report?")) return;

    const { error } = await supabase
      .from("work_reports")
      .delete()
      .eq("id", id)
      .eq("employee_uuid", profile.id);

    if (!error) {
      if (editingId === id) resetForm();
      await fetchMyReports();
    } else {
      alert("Failed to delete report: " + error.message);
    }
  };

  const totalCount = reports.length;
  const completedCount = reports.filter((r) => r.work_status === "Completed").length;
  const inProgressCount = reports.filter((r) => r.work_status === "In Progress").length;
  const pendingCount = reports.filter((r) => r.work_status === "Pending").length;

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-900">
            Welcome, {profile.full_name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Submit and manage your daily work logs for SCS &amp; BAE.
          </p>
        </div>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 self-start sm:self-auto">
          Employee Portal • {profile.user_id}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Reports" value={totalCount} icon={<FileText className="w-5 h-5 text-blue-600" />} border="border-l-4 border-l-blue-600" />
        <StatCard title="Completed Tasks" value={completedCount} icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />} border="border-l-4 border-l-emerald-600" />
        <StatCard title="In-Progress Tasks" value={inProgressCount} icon={<Clock className="w-5 h-5 text-amber-600" />} border="border-l-4 border-l-amber-500" />
        <StatCard title="Pending Tasks" value={pendingCount} icon={<AlertCircle className="w-5 h-5 text-rose-600" />} border="border-l-4 border-l-rose-500" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-navy-900 px-6 py-4 flex items-center justify-between">
          <h2 className="text-white font-semibold flex items-center gap-2">
            {editingId ? <Pencil className="w-4 h-4 text-blue-300" /> : <PlusCircle className="w-4 h-4 text-blue-300" />}
            {editingId ? "Edit Daily Work Report" : "Submit New Daily Work Report"}
          </h2>
          {editingId && (
            <button
              onClick={resetForm}
              className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-3 py-1 rounded flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              1. Report Date *
            </label>
            <input
              type="date"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              required
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              4. Work Status *
            </label>
            <select
              value={workStatus}
              onChange={(e) => setWorkStatus(e.target.value as any)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none bg-white"
            >
              <option value="Completed">Completed</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              2. Work Title *
            </label>
            <input
              type="text"
              value={workTitle}
              onChange={(e) => setWorkTitle(e.target.value)}
              placeholder="Enter concise task or project title"
              required
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              3. Work Description *
            </label>
            <textarea
              rows={3}
              value={workDescription}
              onChange={(e) => setWorkDescription(e.target.value)}
              placeholder="Describe the work completed, milestones reached, or tasks performed..."
              required
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">
              5. Follow-up / Remarks
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional blockers, next steps, or notes for management"
              className="w-full px-3.5 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 outline-none"
            />
          </div>

          <div className="md:col-span-2 flex justify-end gap-3 pt-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-5 py-2.5 border border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2.5 rounded-lg shadow-sm transition-colors disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {submitting
                ? "Saving..."
                : editingId
                ? "Update Work Report"
                : "Submit Daily Report"}
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-navy-900">My Previous Work Reports</h3>
          <span className="text-xs text-slate-500">Showing {reports.length} records</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading your reports...</div>
        ) : reports.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No work reports submitted yet. Use the form above to add your first report.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-semibold">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Work Title</th>
                  <th className="py-3.5 px-4">Description</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Follow-up / Remarks</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {reports.map((report) => (
                  <tr key={report.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-900">
                      {report.report_date}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-navy-900">
                      {report.work_title}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                      <p className="line-clamp-2">{report.work_description}</p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge status={report.work_status} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">
                      {report.remarks || <span className="text-slate-400 italic">—</span>}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => startEdit(report)}
                          title="Edit Report"
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(report.id)}
                          title="Delete Report"
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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

function StatCard({
  title,
  value,
  icon,
  border,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  border: string;
}) {
  return (
    <div className={`bg-white p-5 rounded-xl border border-slate-200 shadow-sm ${border}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </span>
        {icon}
      </div>
      <div className="mt-2 text-2xl font-bold text-navy-900">{value}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "Completed") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
        Completed
      </span>
    );
  }
  if (status === "In Progress") {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
      Pending
    </span>
  );
}
