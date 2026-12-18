/**
 * School and Intermediate subjects (user request 2026-12-18): the standard
 * subject lists of each board, for coaching. Not year-specific. The same rows
 * are in supabase/migrations/20261219000001_diploma_syllabus.sql; this copy is
 * used while the database has none for that level. The office can rename,
 * add or switch off rows in Table Editor -> subjects.
 *
 * SSC: Telangana Board of Secondary Education (Class 10). CBSE / ICSE: Class 10.
 * MPC / BiPC / CEC: Telangana Board of Intermediate Education (maths has paper A and B each year).
 */
export const BOARD_SUBJECTS: ReadonlyArray<readonly ["school" | "intermediate", string, readonly string[]]> = [
  ["school", "ssc", ["First Language (Telugu / Urdu / Hindi)", "Second Language (Hindi / Telugu)", "English", "Mathematics", "Physical Science", "Biological Science", "Social Studies"]],
  ["school", "icse", ["English", "Hindi", "Mathematics", "Physics", "Chemistry", "Biology", "History & Civics", "Geography", "Computer Applications"]],
  ["school", "cbse", ["English", "Hindi", "Mathematics", "Science", "Social Science"]],
  ["intermediate", "mpc", ["Mathematics (Paper A)", "Mathematics (Paper B)", "Physics", "Chemistry", "English", "Second Language"]],
  ["intermediate", "bipc", ["Botany", "Zoology", "Physics", "Chemistry", "English", "Second Language"]],
  ["intermediate", "cec", ["Commerce", "Economics", "Civics", "English", "Second Language"]],
];
