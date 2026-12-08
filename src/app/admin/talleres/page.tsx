import { redirect } from "next/navigation";

export default function AdminTalleresRedirectPage() {
  redirect("/admin?tab=talleres");
}
