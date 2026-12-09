/**
 * مشروع Supabase «bustan» (الخطة المجانية).
 * هاد المفتاح «publishable»: معمول عشان ينحط بالمتصفح، وRLS هي اللي بتحمي البيانات.
 * (Figma Make بيتجاهل ملفات .env، فالقيم هون.) ما تحطي هون أبدًا مفتاح secret أو service_role.
 */
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "https://hgscvfchckbampugjsmt.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_qxi6RZJW_csxHoeJR7U_Qw_oKb1W6jr";
