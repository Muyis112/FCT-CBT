import Link from "next/link";
import QuestionManager from "@/components/QuestionManager";

export default function AdminQuestionsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin — Question Manager</h1>
        <Link href="/admin/dashboard" className="rounded-md bg-gray-800 px-3 py-2 text-white hover:bg-gray-700">
          Back to Dashboard
        </Link>
      </div>
      <QuestionManager />
    </div>
  );
}