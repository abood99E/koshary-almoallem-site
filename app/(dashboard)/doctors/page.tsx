import { requirePagePermission } from "@/lib/page-guard";
import { DoctorsList } from "@/components/doctors/doctors-list";

export default async function DoctorsPage() {
  await requirePagePermission("DOCTORS_VIEW");
  return <DoctorsList />;
}
