import { requirePagePermission } from "@/lib/page-guard";
import { getServerI18n } from "@/lib/i18n-server";
import { PageHeader } from "@/components/page-header";
import { DoctorForm } from "@/components/doctors/doctor-form";

export default async function NewDoctorPage() {
  await requirePagePermission("DOCTORS_MANAGE");
  const { t } = await getServerI18n();

  return (
    <div>
      <PageHeader title={t("doctors.addDoctor")} />
      <DoctorForm />
    </div>
  );
}
