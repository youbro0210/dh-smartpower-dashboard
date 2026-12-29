import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { allowedDeviceIds } from "@/lib/scope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 그룹별 이력 조회용 원자료.
 *
 * GET ?site=<사업장 id | none | all>
 *   incidents : 사고 기록 — 경고·위험 등급 센서 알람과 통신 끊김을 설비·항목·일 단위로 묶은 것
 *   repairs   : 점검 이력 중 수리·교체·보충·시료 분석
 *   events    : 알람·이벤트 전체(최근 3년, 최대 3,000건)
 */
export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  const allowed = await allowedDeviceIds(user);
  const site = new URL(request.url).searchParams.get("site") ?? "all";

  const where: string[] = [];
  const values: unknown[] = [];
  if (allowed !== null) {
    values.push(allowed);
    where.push(`d.device_id = ANY($${values.length})`);
  }
  if (site === "none") where.push("d.site_id IS NULL");
  else if (site !== "all") {
    values.push(Number(site));
    where.push(`d.site_id = $${values.length}`);
  }
  const scope = where.length ? `AND ${where.join(" AND ")}` : "";

  const incidents = await query(
    `SELECT a.device_id, to_char(a.created_at AT TIME ZONE 'Asia/Seoul', 'YYYY-MM-DD') AS date,
            CASE WHEN a.kind = 'link' THEN '통신 두절'
                 WHEN a.item ~ '수소|메탄|복합' THEN '가스 이상'
                 WHEN a.item ~ '온도' THEN '온도 이상'
                 WHEN a.item ~ '유면' THEN '유면 이상'
                 ELSE '기타 이상' END AS type,
            count(*)::int AS repeats
       FROM alarm_events a
       JOIN devices d ON d.device_id = a.device_id
      WHERE a.created_at > now() - interval '10 years'
        AND ((a.kind = 'sensor' AND a.level IN ('warning', 'danger')) OR (a.kind = 'link' AND a.item = '통신 끊김'))
        ${scope}
      GROUP BY 1, 2, 3
      ORDER BY 2 DESC
      LIMIT 3000`,
    values
  );

  const repairs = await query(
    `SELECT m.device_id, to_char(m.work_date, 'YYYY-MM-DD') AS date, m.kind, m.title
       FROM maintenance_logs m
       JOIN devices d ON d.device_id = m.device_id
      WHERE m.kind IN ('repair', 'replace', 'oil_refill', 'oil_sample') ${scope}
      ORDER BY m.work_date DESC
      LIMIT 3000`,
    values
  );

  const events = await query(
    `SELECT a.id, a.device_id, a.item, a.level, a.kind, a.status,
            to_char(a.created_at AT TIME ZONE 'Asia/Seoul', 'YYYY-MM-DD HH24:MI:SS') AS at
       FROM alarm_events a
       JOIN devices d ON d.device_id = a.device_id
      WHERE a.created_at > now() - interval '3 years' ${scope}
      ORDER BY a.created_at DESC
      LIMIT 3000`,
    values
  );

  return NextResponse.json({ incidents, repairs, events });
}
