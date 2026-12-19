import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/features/admin/auth";
import { CsvImport } from "@/features/admin/SmallForms";
import { groupStyle, PageHead } from "@/features/admin/ui";
import styles from "@/features/admin/Admin.module.css";

export const metadata: Metadata = { title: "Upload results" };

export default async function UploadResultsPage() {
  await requireAdmin();
  return (
    <div style={groupStyle("results")}>
      <PageHead
        group="results"
        icon="upload"
        title="Upload results"
        intro="Make the file in Excel or Google Sheets, then save or download it as CSV. The first line must have the column names shown."
        crumbs={[[null, "Results and toppers"]]}
      />
      <ol className={styles.steps}>
        <li>
          Add the exam in <Link href="/admin/aie-exams/new">Exams held at AIE</Link> with status &quot;Awaited&quot;. Note its exam code.
        </li>
        <li>Upload the students below (once per batch; a student already there is updated).</li>
        <li>Upload the marks: one line per student and subject. A corrected file can be uploaded again; it replaces the old marks.</li>
        <li>When everything is right, open the exam and set its status to &quot;Result out&quot;. Students can then see their own marks.</li>
      </ol>

      <section className={styles.panel} aria-labelledby="students-title">
        <h2 id="students-title" className={styles.h2}>
          Students
        </h2>
        <p className={styles.help}>
          Only the last 4 digits of the mobile are kept (a full number is cut to its last 4). Dates as 2008-01-31 or 31/01/2008. hall_ticket is optional.
        </p>
        <CsvImport
          kind="students"
          label="Drop the students file here, or click to choose (CSV)"
          example={"aie_id,name,batch,dob,mobile_last4\nAIE-2026-001,Student Name,Inter MPC 1st year,2008-01-31,1234"}
        />
      </section>

      <section className={styles.panel} aria-labelledby="scores-title">
        <h2 id="scores-title" className={styles.h2}>
          Marks
        </h2>
        <p className={styles.help}>batch_rank is optional. If one line has an unknown student ID or exam code, nothing in the file is saved and the message says which.</p>
        <CsvImport
          kind="scores"
          label="Drop the marks file here, or click to choose (CSV)"
          example={"aie_id,exam_code,subject,marks,max_marks,batch_rank\nAIE-2026-001,unit-test-1-mpc,Maths,42,50,3\nAIE-2026-001,unit-test-1-mpc,Physics,38,50,"}
        />
      </section>
    </div>
  );
}
