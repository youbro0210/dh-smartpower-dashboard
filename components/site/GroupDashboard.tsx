"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDashboard } from "@/lib/configStore";
import { useSession } from "@/lib/useSession";
import { ruleFor } from "@/lib/thresholds";
import { DeviceEvaluated, LINK_TYPE_LABEL, REGIONS, SensorLevels, SeverityLevel, SiteEvent, ThresholdConfig } from "@/lib/types";
import { downloadCsv, fmtValue } from "@/lib/format";
import { DeviceDetailDialog, EventDialog, TempDialog } from "./Dialogs";
import { fmtWhen, isPending, SiteGroup, useEvents, useGrouped, useNow, useSites } from "./siteData";

type Scope = "local" | "national";
type Tone = "good" | "warn" | "bad" | "unknown";
type SensorKey = keyof SensorLevels | "comm";

const SITE_KEY = "dh.site.selected";
const SITE_PAGE = 12;
const RECORD_PAGE = 12;

const toneOf = (l: SeverityLevel): Tone => (l === "normal" ? "good" : l === "caution" ? "warn" : "bad");
const severity = (d: DeviceEvaluated): Tone =>
  d.status === "offline" ? "bad" : d.status === "normal" ? "good" : d.status === "caution" ? "warn" : "bad";
const STATUS_TEXT: Record<Tone, string> = { good: "정상", warn: "주의", bad: "위험", unknown: "확인 불가" };
const statusText = (d: DeviceEvaluated) => (d.status === "offline" ? "통신 끊김" : STATUS_TEXT[severity(d)]);
const is4 = (d: DeviceEvaluated) => d.model !== "3형";

/** 알림 항목이 어느 측정값에 대한 것인지 */
function sensorOf(e: SiteEvent): SensorKey | null {
  if (e.kind === "link") return "comm";
  if (/수소/.test(e.item)) return "h2";
  if (/메탄/.test(e.item)) return "ch4";
  if (/온도/.test(e.item)) return "temperature";
  if (/유면/.test(e.item)) return "oil_level";
  return null;
}
/** 원인이 없어졌는지(복귀 대기). 통신이 끊긴 설비는 알 수 없으므로 아직 발생으로 봅니다. */
function restored(e: SiteEvent, d: DeviceEvaluated | undefined): boolean {
  const k = sensorOf(e);
  if (!d || !k) return false;
  if (k === "comm") return d.status !== "offline";
  if (d.status === "offline") return false;
  return d.sensorLevels[k] === "normal";
}
const isGasItem = (e: SiteEvent) => /수소|메탄|복합/.test(e.item);

const ITEM_LABEL: Record<SensorKey, string> = { h2: "수소 H₂", ch4: "메탄 CH₄", temperature: "온도", oil_level: "유면", comm: "통신" };

// ── 그룹별 이력 조회
type Mode = "year" | "incidentType" | "incidentYear" | "incidentAge" | "repair" | "day" | "month" | "eventYear";
const MODES: [Mode, string][] = [
  ["year", "변압기 연식별"],
  ["incidentType", "사고 유형별"],
  ["incidentYear", "사고 발생 연도별"],
  ["incidentAge", "사고 당시 사용연수별"],
  ["repair", "수리 이력별"],
  ["day", "이벤트 일별"],
  ["month", "이벤트 월별"],
  ["eventYear", "이벤트 연도별"],
];
const MODE_HELP: Record<Mode, string> = {
  year: "제조 연도 기준으로 분류합니다. 날짜 범위는 제조 연식 조회에 적용되지 않습니다.",
  incidentType: "경고·위험 알람과 통신 두절 기록을 유형별로 분류합니다.",
  incidentYear: "사고가 발생한 연도로 분류합니다.",
  incidentAge: "설치 연도와 사고 연도의 차이로 사용연수를 계산합니다.",
  repair: "수리·교체·보충·시료 분석 기록을 작업 유형별로 조회합니다.",
  day: "이벤트 발생일 기준으로 분류합니다.",
  month: "이벤트 발생 월 기준으로 분류합니다.",
  eventYear: "이벤트 발생 연도 기준으로 분류합니다.",
};
const REPAIR_LABEL: Record<string, string> = { repair: "수리", replace: "교체", oil_refill: "절연유 보충", oil_sample: "절연유 시료 분석" };
const EVENT_STATE: Record<string, string> = { open: "미확인", acked: "확인", done: "조치 완료", info: "기록" };

interface History {
  incidents: { device_id: string; date: string; type: string; repeats: number }[];
  repairs: { device_id: string; date: string; kind: string; title: string }[];
  events: { id: number; device_id: string; item: string; level: SeverityLevel; kind: string; status: string; at: string }[];
}
interface RecordRow {
  device: string;
  group: string;
  date: string;
  title: string;
  kind: string;
  state: string;
}

function useHistory(site: string | null, seq: number) {
  const [data, setData] = useState<History>({ incidents: [], repairs: [], events: [] });
  const load = useCallback(async () => {
    if (site === null) return;
    const res = await fetch(`/api/history?site=${encodeURIComponent(site)}`, { cache: "no-store" });
    const json = await res.json().catch(() => null);
    if (res.ok && json) setData(json);
  }, [site]);
  useEffect(() => {
    void load();
  }, [load, seq]);
  return data;
}

/**
 * 사업장 관제 · 전국 통합 관제 (스마트그린 변압기 관제 시안 2판)
 *   요약 → (사업장 선택 · 변압기 탭 | 전국 사업장 현황) → 실시간 모니터링 + 알람 제어 → 그룹별 이력 조회
 */
export default function GroupDashboard({ scope }: { scope: Scope }) {
  const router = useRouter();
  const { devices, thresholds, loading, error, refresh, eventSeq, lastReceived } = useDashboard();
  const { user, tier } = useSession();
  const isAdmin = tier === "admin";
  const staff = tier !== "customer";
  const { sites, loaded } = useSites();
  const groups = useGrouped(sites, devices);
  const now = useNow();

  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [selected, setSelected] = useState<string>("");
  const [alarmScope, setAlarmScope] = useState<"selected" | "site">("selected");
  const [region, setRegion] = useState("");
  const [siteQuery, setSiteQuery] = useState("");
  const [sitePage, setSitePage] = useState(0);
  const [detail, setDetail] = useState<DeviceEvaluated | null>(null);
  const [tempFor, setTempFor] = useState<DeviceEvaluated | null>(null);
  const [eventOpen, setEventOpen] = useState<SiteEvent | null>(null);
  const [ledPending, setLedPending] = useState<Record<string, number>>({});
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // 사업장 선택: 주소(?site=) → 지난번 선택 → 첫 사업장
  useEffect(() => {
    if (scope !== "local" || !loaded || loading) return;
    if (siteKey && groups.some((g) => g.key === siteKey)) return;
    let wanted: string | null = null;
    try {
      wanted = new URLSearchParams(window.location.search).get("site") ?? localStorage.getItem(SITE_KEY);
    } catch {
      /* 저장소를 못 쓰는 환경 */
    }
    const pick = groups.find((g) => g.key === wanted) ?? groups[0];
    if (pick) setSiteKey(pick.key);
  }, [scope, loaded, loading, groups, siteKey]);

  function chooseSite(key: string) {
    setSiteKey(key);
    setSelected("");
    try {
      localStorage.setItem(SITE_KEY, key);
      const url = new URL(window.location.href);
      url.searchParams.set("site", key);
      window.history.replaceState(null, "", url.toString());
    } catch {
      /* 무시 */
    }
  }

  const group: SiteGroup | null = groups.find((g) => g.key === siteKey) ?? null;
  const siteUnits = useMemo(
    () => [...(group?.devices ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.name.localeCompare(b.name, "ko")),
    [group]
  );
  const selId = selected === "all" ? "all" : siteUnits.some((u) => u.device_id === selected) ? selected : siteUnits[0]?.device_id ?? "";
  const liveUnits = selId === "all" ? siteUnits : siteUnits.filter((u) => u.device_id === selId);

  // 전국: 권역·사업장명 조건
  const foundSites = useMemo(() => {
    const q = siteQuery.trim().toLowerCase();
    return groups.filter((g) => (!region || g.region === region) && (!q || `${g.name} ${g.companyName ?? ""}`.toLowerCase().includes(q)));
  }, [groups, region, siteQuery]);

  const eventsSite = scope === "local" ? siteKey : "all";
  const { events, reload: reloadEvents } = useEvents(eventsSite, eventSeq);
  const history = useHistory(eventsSite, eventSeq);
  const byId = useMemo(() => new Map(devices.map((d) => [d.device_id, d])), [devices]);

  const scopeDevices = scope === "local" ? siteUnits : foundSites.flatMap((g) => g.devices);
  const scopeIds = useMemo(() => new Set(scopeDevices.map((d) => d.device_id)), [scopeDevices]);
  const pending = events.filter((e) => isPending(e) && e.device_id && scopeIds.has(e.device_id));
  const restoredCount = pending.filter((e) => restored(e, byId.get(e.device_id!))).length;

  const lastGasBy = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of events) {
      if (!e.device_id || e.kind !== "sensor" || e.level === "normal" || !isGasItem(e)) continue;
      const prev = m.get(e.device_id);
      if (!prev || prev < e.latest_at) m.set(e.device_id, e.latest_at);
    }
    return m;
  }, [events]);
  const ledOn = (d: DeviceEvaluated) => {
    const gas = d.status !== "offline" && (d.sensorLevels.h2 !== "normal" || d.sensorLevels.ch4 !== "normal");
    const last = lastGasBy.get(d.device_id);
    const cleared = !!d.led_cleared_at && (!last || new Date(d.led_cleared_at).getTime() >= new Date(last).getTime());
    return gas && !cleared;
  };
  const fresh = (d: DeviceEvaluated) => lastReceived?.deviceId === d.device_id && now - lastReceived.at < 1500;

  // 알람 제어 목록
  const alarmUnits = alarmScope === "site" ? siteUnits : liveUnits;
  const alarmIds = new Set(alarmUnits.map((u) => u.device_id));
  const shownAlarms = pending.filter((e) => alarmIds.has(e.device_id!));

  async function ack(ids: number[]) {
    setBusy(true);
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ack", ids }),
    });
    setBusy(false);
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setNotice({ ok: false, text: json.error ?? "알람을 확인하지 못했습니다." });
      return;
    }
    await reloadEvents();
  }

  async function clearLed(d: DeviceEvaluated) {
    setNotice(null);
    const target =
      d.link_type === "bridge" && d.bridge_id
        ? { target_type: "bridge", target_id: d.bridge_id }
        : d.link_type === "gateway" && d.bridge_id
          ? { target_type: "gateway", target_id: d.bridge_id }
          : { target_type: "module", target_id: d.device_id };
    const res = await fetch("/api/commands", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...target, command: "led_clear", device_id: d.device_id }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice({ ok: false, text: json.error ?? "LED 해제 명령을 보내지 못했습니다." });
      return;
    }
    setLedPending((p) => ({ ...p, [d.device_id]: Date.now() }));
    setNotice({ ok: true, text: `${d.name} LED 해제 명령을 보냈습니다.` });
    for (const ms of [6000, 15000, 30000]) setTimeout(() => void refresh(), ms);
  }

  function openUnit(deviceId: string) {
    const d = byId.get(deviceId);
    const g = groups.find((x) => x.devices.some((u) => u.device_id === deviceId));
    if (!d || !g) return;
    if (scope === "national") {
      router.push(`/?site=${encodeURIComponent(g.key)}&unit=${encodeURIComponent(deviceId)}`);
      return;
    }
    chooseSite(g.key);
    setSelected(deviceId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // 전국에서 '사업장 열기'로 넘어온 설비
  useEffect(() => {
    if (scope !== "local") return;
    try {
      const unit = new URLSearchParams(window.location.search).get("unit");
      if (unit) setSelected(unit);
    } catch {
      /* 무시 */
    }
  }, [scope]);

  function fullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  }

  const unassigned = group?.key === "none";
  const title = scope === "national" ? "전국 통합 관제" : !group || unassigned ? "사업장 관제" : group.name;

  // 요약
  const online = scopeDevices.filter((d) => d.status !== "offline").length;
  const stats: [string, number, string, string][] = [
    [scope === "local" ? "설치 변압기" : "조회 사업장", scope === "local" ? scopeDevices.length : foundSites.length, scope === "local" ? "대" : "곳", ""],
    ["통신 연결", online, "대", "green"],
    ["주의·위험", scopeDevices.filter((d) => severity(d) !== "good").length, "대", "amber"],
    ["발생 알람", pending.length - restoredCount, "건", "red"],
    ["복귀 대기", restoredCount, "건", "amber"],
  ];

  // 전국 사업장 카드
  const sitePages = Math.max(1, Math.ceil(foundSites.length / SITE_PAGE));
  const sp = Math.min(sitePage, sitePages - 1);
  const pendingBySite = (g: SiteGroup) => {
    const ids = new Set(g.devices.map((d) => d.device_id));
    return events.filter((e) => isPending(e) && e.device_id && ids.has(e.device_id) && !restored(e, byId.get(e.device_id))).length;
  };

  return (
    <div className="gd">
      <div className="gd-heading">
        <div>
          <h1>{title}</h1>
          <p>
            {scope === "local"
              ? [unassigned ? group?.name : group?.companyName, unassigned ? null : group?.region, "변압기 상태, 알람 제어와 이력을 한 화면에서 확인합니다."]
                  .filter(Boolean)
                  .join(" · ")
              : "권역과 사업장별 변압기 상태와 알람을 한 화면에서 확인합니다."}
          </p>
        </div>
        <div className="gd-actions">
          <button className={scope === "local" ? "active" : ""} onClick={() => router.push("/")}>
            사업장 관제
          </button>
          {staff && (
            <button className={scope === "national" ? "active" : ""} onClick={() => router.push("/national")}>
              전국 통합
            </button>
          )}
          <button onClick={fullscreen}>전체화면</button>
        </div>
      </div>

      {error && <div className="banner error">{`데이터를 불러오지 못했습니다 — ${error}`}</div>}
      {notice && <div className={`banner ${notice.ok ? "ok" : "error"}`}>{notice.text}</div>}

      <section className="gd-stats" aria-label="관제 현황">
        {stats.map(([name, n, unit, tone]) => (
          <div className="gd-stat" key={name}>
            <span>{name}</span>
            <strong className={tone ? `gd-${tone}` : undefined}>
              {n.toLocaleString("ko-KR")}
              <small>{unit}</small>
            </strong>
          </div>
        ))}
      </section>

      {scope === "local" && (
        <section className="gd-panel gd-scope">
          <div className="gd-toolbar">
            <div>
              <b>사업장 선택</b>
              <span className="gd-sub">{group?.companyName ?? (unassigned ? "고객사·사업장에 배정되지 않은 설비" : "")}</span>
            </div>
            <select aria-label="사업장 선택" value={siteKey ?? ""} onChange={(e) => chooseSite(e.target.value)}>
              {groups.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
          <div className="gd-tabs" aria-label="변압기 선택">
            {siteUnits.map((u) => (
              <button key={u.device_id} className={`gd-tab${selId === u.device_id ? " active" : ""}`} onClick={() => setSelected(u.device_id)}>
                {u.name}
                <i className={`gd-dot ${severity(u)}`} />
              </button>
            ))}
            {siteUnits.length > 1 && (
              <button className={`gd-tab${selId === "all" ? " active" : ""}`} onClick={() => setSelected("all")}>
                전체
              </button>
            )}
          </div>
        </section>
      )}

      {scope === "national" && (
        <section className="gd-panel">
          <div className="gd-head">
            <div>
              <h2>전국 사업장 현황</h2>
              <span className="gd-sub">권역과 사업장명으로 조회합니다.</span>
            </div>
          </div>
          <div className="gd-toolbar">
            <div className="gd-row">
              <select
                aria-label="권역"
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value);
                  setSitePage(0);
                }}
              >
                <option value="">전체 권역</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <input
                placeholder="사업장명 검색"
                aria-label="사업장명 검색"
                value={siteQuery}
                onChange={(e) => {
                  setSiteQuery(e.target.value);
                  setSitePage(0);
                }}
              />
            </div>
            <span className="gd-sub">{`검색 결과 ${foundSites.length.toLocaleString("ko-KR")}곳`}</span>
          </div>
          <div className="gd-sitegrid">
            {foundSites.length === 0 && <div className="gd-empty">검색 결과가 없습니다.</div>}
            {foundSites.slice(sp * SITE_PAGE, sp * SITE_PAGE + SITE_PAGE).map((g) => {
              const n = pendingBySite(g);
              const on = g.devices.filter((d) => d.status !== "offline").length;
              const worst = g.devices.some((d) => severity(d) === "bad") ? "bad" : g.devices.some((d) => severity(d) === "warn") ? "warn" : "good";
              return (
                <article className="gd-sitecard" key={g.key}>
                  <div className="gd-row gd-between">
                    <h3>{g.name}</h3>
                    <span className={`gd-pill ${worst}`}>{STATUS_TEXT[worst]}</span>
                  </div>
                  <p>{[g.region || "권역 미지정", `변압기 ${g.devices.length}대`].join(" · ")}</p>
                  <p>{`연결 ${on}대 · 발생 알람 ${n}건`}</p>
                  {g.companyName && <p>{g.companyName}</p>}
                  <button className="small" onClick={() => router.push(`/?site=${encodeURIComponent(g.key)}`)}>
                    사업장 열기
                  </button>
                </article>
              );
            })}
          </div>
          <div className="gd-toolbar gd-pager">
            <button disabled={sp === 0} onClick={() => setSitePage(sp - 1)}>
              이전
            </button>
            <span className="gd-sub">{`${sp + 1} / ${sitePages}`}</span>
            <button disabled={sp >= sitePages - 1} onClick={() => setSitePage(sp + 1)}>
              다음
            </button>
          </div>
        </section>
      )}

      {scope === "local" && (
        <div className="gd-workspace">
          <section className="gd-panel">
            <div className="gd-head">
              <div>
                <h2>실시간 모니터링</h2>
                <span className="gd-sub">{selId === "all" ? "사업장 전체 변압기 상태" : "선택 변압기의 수신 상태"}</span>
              </div>
              <div className="gd-legend">
                <span className="gd-pill good">적정</span>
                <span className="gd-pill warn">주의</span>
                <span className="gd-pill bad">위험</span>
              </div>
            </div>
            <div className={`gd-devices${selId === "all" ? " all" : ""}`}>
              {!loading && liveUnits.length === 0 && <div className="gd-empty">이 사업장에 배정된 설비가 없습니다.</div>}
              {liveUnits.map((d) => (
                <DeviceCard
                  key={d.device_id}
                  d={d}
                  thresholds={thresholds}
                  receiving={fresh(d)}
                  isAdmin={isAdmin}
                  onDetail={() => setDetail(d)}
                  onTemp={() => setTempFor(d)}
                />
              ))}
            </div>
          </section>

          <aside className="gd-panel">
            <div className="gd-head">
              <div>
                <h2>알람 제어</h2>
                <span className="gd-sub">발생 원인과 처리 상태를 확인합니다.</span>
              </div>
            </div>
            <div className="gd-row gd-mb">
              <select aria-label="알람 조회 범위" value={alarmScope} onChange={(e) => setAlarmScope(e.target.value as "selected" | "site")}>
                <option value="selected">선택 변압기</option>
                <option value="site">사업장 전체</option>
              </select>
              <button
                className="small"
                disabled={busy || !shownAlarms.some((a) => a.status === "open")}
                onClick={() => void ack(shownAlarms.filter((a) => a.status === "open").flatMap((a) => a.ids))}
              >
                표시 알람 확인
              </button>
            </div>
            <div>
              {shownAlarms.length === 0 && <div className="gd-empty">표시할 알람이 없습니다.</div>}
              {shownAlarms.map((a) => {
                const d = byId.get(a.device_id!);
                const back = restored(a, d);
                const k = sensorOf(a);
                const led = !!d && isGasItem(a) && ledOn(d);
                const waiting = led && (ledPending[d!.device_id] ?? 0) > 0 && now - ledPending[d!.device_id] < 40_000;
                return (
                  <div className="gd-alarm" key={`${a.status}-${a.ids.join(",")}`}>
                    <div className="gd-row gd-between">
                      <h3>{`${a.unit} · ${k ? ITEM_LABEL[k] : a.item}`}</h3>
                      <span className={`gd-pill ${back ? "warn" : "bad"}`}>{back ? "복귀 대기" : "발생"}</span>
                    </div>
                    <span className="gd-sub">{a.item}</span>
                    <span className="gd-sub">
                      {[
                        fmtWhen(a.latest_at),
                        a.repeats > 1 ? `재발 ${a.repeats}회` : null,
                        a.status === "open" ? "미확인" : "확인 완료",
                        led ? (waiting ? "LED 해제 응답 대기" : "LED 점멸") : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <div className="gd-row gd-mt">
                      {a.status === "open" && (
                        <button className="small" disabled={busy} onClick={() => void ack(a.ids)}>
                          알람 확인
                        </button>
                      )}
                      {led && isAdmin && (
                        <button className="small" disabled={waiting} onClick={() => void clearLed(d!)}>
                          LED 해제
                        </button>
                      )}
                      {back ? (
                        <button className="small primary" onClick={() => setEventOpen({ ...a, status: a.status === "open" ? "acked" : a.status })}>
                          복귀 확인
                        </button>
                      ) : (
                        a.status === "acked" && (
                          <button className="small" onClick={() => setEventOpen(a)}>
                            조치 기록
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      <HistoryPanel
        history={history}
        devices={scopeDevices}
        groups={groups}
        onOpen={openUnit}
      />

      {detail && (
        <DeviceDetailDialog
          device={devices.find((x) => x.device_id === detail.device_id) ?? detail}
          events={events}
          thresholds={thresholds}
          staff={staff}
          onClose={() => setDetail(null)}
        />
      )}
      {tempFor && (
        <TempDialog
          device={tempFor}
          thresholds={thresholds}
          onClose={() => setTempFor(null)}
          onSaved={() => {
            setTempFor(null);
            void refresh();
            void reloadEvents();
          }}
        />
      )}
      {eventOpen && (
        <EventDialog
          key={eventOpen.ids.join(",") + eventOpen.status}
          event={eventOpen}
          onClose={() => setEventOpen(null)}
          onChanged={async (action) => {
            await reloadEvents();
            setEventOpen(
              action === "ack"
                ? { ...eventOpen, status: "acked", acked_at: new Date().toISOString(), acked_name: user?.full_name || user?.email || null }
                : null
            );
          }}
        />
      )}
    </div>
  );
}

// ───────────────────────── 설비 카드

function GasArt({ kind }: { kind: "h2" | "ch4" }) {
  return (
    <svg viewBox="0 0 150 72" aria-hidden="true">
      <ellipse className="ring" cx="75" cy="36" rx="58" ry="27" fill="none" stroke="currentColor" opacity=".35" />
      <path className="trace" d="M13 36 H137" stroke="currentColor" strokeWidth="1.4" opacity=".45" fill="none" />
      {kind === "h2" ? (
        <g className="molecule">
          <path d="M57 36 H92" stroke="currentColor" strokeWidth="4" />
          <circle cx="55" cy="36" r="12" fill="white" stroke="currentColor" strokeWidth="2" />
          <circle cx="94" cy="36" r="12" fill="white" stroke="currentColor" strokeWidth="2" />
          <text x="55" y="40" textAnchor="middle" fontSize="12" fill="currentColor">
            H
          </text>
          <text x="94" y="40" textAnchor="middle" fontSize="12" fill="currentColor">
            H
          </text>
        </g>
      ) : (
        <g className="molecule">
          <path d="M75 36 L51 18 M75 36 L101 18 M75 36 L51 55 M75 36 L101 55" stroke="currentColor" strokeWidth="2.5" />
          <circle cx="75" cy="36" r="11" fill="white" stroke="currentColor" strokeWidth="2" />
          <text x="75" y="40" textAnchor="middle" fontSize="11" fill="currentColor">
            C
          </text>
          {[
            [50, 17],
            [102, 17],
            [50, 56],
            [102, 56],
          ].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="8" fill="white" stroke="currentColor" strokeWidth="1.6" />
              <text x={x} y={y + 3} textAnchor="middle" fontSize="9" fill="currentColor">
                H
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function Metric({ name, value, caption, tone, children }: { name: string; value: string; caption: string; tone: Tone; children: React.ReactNode }) {
  return (
    <div className={`gd-metric ${tone}`}>
      <div className="gd-metricname">{name}</div>
      <div className="gd-metricvalue">{value}</div>
      {children}
      <div className="gd-metriccap">{caption}</div>
    </div>
  );
}

function DeviceCard({
  d,
  thresholds,
  receiving,
  isAdmin,
  onDetail,
  onTemp,
}: {
  d: DeviceEvaluated;
  thresholds: ThresholdConfig;
  receiving: boolean;
  isAdmin: boolean;
  onDetail: () => void;
  onTemp: () => void;
}) {
  const off = d.status === "offline";
  const four = is4(d);

  const gas = (key: "h2" | "ch4") => {
    const level = d.sensorLevels[key];
    const r = thresholds[key];
    const tone: Tone = off ? "unknown" : toneOf(level);
    const value = off ? "확인 불가" : `${fmtValue(d[key])} ppm`;
    const caption = off
      ? `통신 복구 후 확인 · 마지막 ${fmtValue(d[key])} ppm`
      : level === "normal"
        ? `발생 신호 없음 · 주의 ${fmtValue(r.caution)} ppm`
        : `발생 · ${STATUS_TEXT[toneOf(level)]} 기준 초과`;
    return (
      <Metric name={ITEM_LABEL[key]} value={value} caption={caption} tone={tone}>
        <div className="gd-visual gd-gasviz">
          <GasArt kind={key} />
        </div>
      </Metric>
    );
  };

  const temp = () => {
    if (!four)
      return (
        <Metric name="변압기 온도" value="미탑재" caption="4형에서 표시" tone="unknown">
          <div className="gd-visual">—</div>
        </Metric>
      );
    if (off)
      return (
        <Metric name="변압기 온도 · 탑재" value="확인 불가" caption={`통신 끊김 · 마지막 ${fmtValue(d.temperature, 1)} °C`} tone="unknown">
          <div className="gd-visual">—</div>
        </Metric>
      );
    const t = ruleFor(thresholds.temperature, d.temp_limit);
    const limit = t.warning;
    const max = Math.max(80, Math.ceil((t.danger * 1.15) / 10) * 10);
    const level = Math.max(0, Math.min(100, (d.temperature / max) * 100));
    const lv = d.sensorLevels.temperature;
    return (
      <Metric
        name="변압기 온도 · 탑재"
        value={`${fmtValue(d.temperature, 1)} °C`}
        caption={lv === "normal" ? `${fmtValue(limit)}°C 미만 · 적정` : `${fmtValue(limit)}°C 이상 · ${STATUS_TEXT[toneOf(lv)]}`}
        tone={toneOf(lv)}
      >
        <div>
          <div className="gd-gauge" style={{ ["--level" as string]: `${level}%` }}>
            <div className="gd-gaugefill" />
            <i className="gd-threshold" style={{ left: `${(limit / max) * 100}%` }} />
          </div>
          <div className="gd-gaugelabel">
            <span>0</span>
            <span>{`기준 ${fmtValue(limit)}°C`}</span>
            <span>{max}</span>
          </div>
        </div>
      </Metric>
    );
  };

  const oil = () => {
    if (!four)
      return (
        <Metric name="유면" value="미탑재" caption="4형에서 표시" tone="unknown">
          <div className="gd-visual">—</div>
        </Metric>
      );
    if (off)
      return (
        <Metric name="유면 · 탑재" value="확인 불가" caption={`통신 끊김 · 마지막 ${d.oil_level}`} tone="unknown">
          <div className="gd-visual">—</div>
        </Metric>
      );
    const mark = d.oil_level === "높음" ? "HI" : d.oil_level === "낮음" ? "LO" : d.oil_level === "정상" ? "적정" : "";
    const level = ({ HI: 87, 적정: 52, LO: 19 } as Record<string, number>)[mark] ?? 52;
    const tone: Tone = mark === "적정" ? "good" : mark ? "warn" : "unknown";
    return (
      <Metric name="유면 · 탑재" value={mark || d.oil_level} caption={mark === "적정" ? "적정 범위" : "유면 확인 필요"} tone={tone}>
        <div className="gd-visual gd-oilviz">
          <div className="gd-tank">
            <div className="gd-oilfill" style={{ ["--level" as string]: `${level}%` }} />
          </div>
          <div className="gd-oilscale">
            {["HI", "적정", "LO"].map((x) =>
              x === mark ? (
                <b key={x}>
                  {x}
                  <span aria-hidden="true"> ●</span>
                  <br />
                </b>
              ) : (
                <span key={x}>
                  {x}
                  <br />
                </span>
              )
            )}
          </div>
        </div>
      </Metric>
    );
  };

  const hop = d.link_type === "bridge" ? `브릿지 ${d.bridge_id ?? ""}`.trim() : d.link_type === "gateway" ? `사용자 PC ${d.bridge_id ?? ""}`.trim() : null;
  const path = hop ? `측정모듈 · RS-485 · ${hop} · Wi-Fi · 관제` : "측정모듈 · Wi-Fi · 관제";
  const seen = new Date(d.updated_at).getTime() > 0 ? fmtWhen(d.updated_at) : "-";
  const tone = severity(d);
  const sub = [d.made_year ? `제조 ${d.made_year}년` : null, d.place || d.building || null, LINK_TYPE_LABEL[d.link_type ?? "direct"]]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="gd-device">
      <div className="gd-head">
        <div>
          <h3>{`${d.name} · ${d.model ?? "4형"}`}</h3>
          <span className="gd-sub">{sub}</span>
        </div>
        <span className={`gd-pill ${tone}`}>{statusText(d)}</span>
      </div>
      <div className="gd-metrics">
        {gas("h2")}
        {gas("ch4")}
        {temp()}
        {oil()}
      </div>
      <div className="gd-comms">
        <div>
          <b>통신 연결</b> <span className={`gd-pill ${off ? "bad" : "good"}`}>{off ? "끊김" : receiving ? "수신 중" : "연결"}</span>
          <span className="gd-sub">{`마지막 수신 ${seen}`}</span>
        </div>
        <div className="gd-path">
          장치 {off ? <span>—</span> : <i className="gd-packet" />} 관제
          <span className="gd-sub">{path}</span>
        </div>
      </div>
      <div className="gd-row gd-mt">
        <button className="small" onClick={onDetail}>
          24시간 추이·이력
        </button>
        {four && isAdmin && (
          <button className="small" onClick={onTemp}>
            온도 기준 설정
          </button>
        )}
      </div>
    </article>
  );
}

// ───────────────────────── 그룹별 이력 조회

function HistoryPanel({
  history,
  devices,
  groups,
  onOpen,
}: {
  history: History;
  devices: DeviceEvaluated[];
  groups: SiteGroup[];
  onOpen: (deviceId: string) => void;
}) {
  const [mode, setMode] = useState<Mode>("incidentType");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [bucket, setBucket] = useState("");
  const [page, setPage] = useState(0);

  const ids = useMemo(() => new Set(devices.map((d) => d.device_id)), [devices]);
  const byId = useMemo(() => new Map(devices.map((d) => [d.device_id, d])), [devices]);
  const siteOf = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of groups) for (const d of g.devices) m.set(d.device_id, g.name);
    return m;
  }, [groups]);

  const all: RecordRow[] = useMemo(() => {
    let out: RecordRow[] = [];
    if (mode === "year") {
      out = devices.map((d) => ({
        device: d.device_id,
        group: d.made_year ? `${d.made_year}년` : "제조 연도 미등록",
        date: "",
        title: d.made_year ? `제조 ${d.made_year}년` : "제조 연도 미등록",
        kind: d.model ?? "4형",
        state: statusText(d),
      }));
    } else if (mode.startsWith("incident")) {
      const has = new Set<string>();
      for (const a of history.incidents) {
        if (!ids.has(a.device_id)) continue;
        has.add(a.device_id);
        const y = Number(a.date.slice(0, 4));
        const inst = byId.get(a.device_id)?.installed_year ?? null;
        const age = inst ? Math.max(0, y - inst) : null;
        const group =
          mode === "incidentType" ? a.type : mode === "incidentYear" ? `${y}년` : age === null ? "설치 연도 미등록" : `${age}년 사용`;
        out.push({
          device: a.device_id,
          group,
          date: a.date,
          title: a.repeats > 1 ? `${a.type} · ${a.repeats}회` : a.type,
          kind: age === null ? "사고" : `사고 당시 약 ${age}년 사용`,
          state: "사고 기록",
        });
      }
      for (const d of devices)
        if (!has.has(d.device_id)) out.push({ device: d.device_id, group: "사고 이력 없음", date: "", title: "등록된 사고 없음", kind: "사고", state: "기록 없음" });
    } else if (mode === "repair") {
      const has = new Set<string>();
      for (const r of history.repairs) {
        if (!ids.has(r.device_id)) continue;
        has.add(r.device_id);
        const label = REPAIR_LABEL[r.kind] ?? r.kind;
        out.push({ device: r.device_id, group: label, date: r.date, title: r.title, kind: label, state: "수리 기록" });
      }
      for (const d of devices)
        if (!has.has(d.device_id)) out.push({ device: d.device_id, group: "수리 이력 없음", date: "", title: "등록된 수리 없음", kind: "수리", state: "기록 없음" });
    } else {
      out = history.events
        .filter((e) => ids.has(e.device_id))
        .map((e) => ({
          device: e.device_id,
          group: mode === "day" ? e.at.slice(0, 10) : mode === "month" ? e.at.slice(0, 7) : e.at.slice(0, 4),
          date: e.at,
          title: e.item,
          kind: e.kind === "link" ? "통신" : e.kind === "admin" ? "운영" : "센서",
          state: EVENT_STATE[e.status] ?? e.status,
        }));
    }
    const text = q.trim().toLowerCase();
    return out
      .filter((r) => {
        const d = r.date.slice(0, 10);
        const name = byId.get(r.device)?.name ?? r.device;
        return (
          (mode === "year" || !from || (d && d >= from)) &&
          (mode === "year" || !to || (d && d <= to)) &&
          (!text || [siteOf.get(r.device) ?? "", name, r.title, r.kind, r.group, r.state].join(" ").toLowerCase().includes(text))
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.group.localeCompare(b.group, "ko", { numeric: true }));
  }, [mode, history, devices, ids, byId, siteOf, from, to, q]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of all) m.set(r.group, (m.get(r.group) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0], "ko", { numeric: true }));
  }, [all]);
  const b = bucket && counts.some(([g]) => g === bucket) ? bucket : "";
  const shown = b ? all.filter((r) => r.group === b) : all;
  const pages = Math.max(1, Math.ceil(shown.length / RECORD_PAGE));
  const p = Math.min(page, pages - 1);

  const reset = () => {
    setFrom("");
    setTo("");
    setQ("");
    setBucket("");
    setPage(0);
  };
  const exportCsv = () =>
    downloadCsv(
      `그룹별이력_${MODES.find((m) => m[0] === mode)?.[1]}.csv`,
      ["순번", "분류", "사업장", "변압기", "기록 일시", "내용", "구분", "상태"],
      shown.map((r, i) => [i + 1, r.group, siteOf.get(r.device) ?? "", byId.get(r.device)?.name ?? r.device, r.date, r.title, r.kind, r.state])
    );

  return (
    <section className="gd-panel">
      <div className="gd-head">
        <div>
          <h2>그룹별 이력 조회</h2>
          <span className="gd-sub">분류 기준을 선택하고 그룹을 누르면 해당 기록을 볼 수 있습니다.</span>
        </div>
      </div>
      <div className="gd-groupfilters">
        <div className="gd-field">
          <label htmlFor="gd-mode">분류 기준</label>
          <select
            id="gd-mode"
            value={mode}
            onChange={(e) => {
              const m = e.target.value as Mode;
              setMode(m);
              if (m === "year") {
                setFrom("");
                setTo("");
              }
              setBucket("");
              setPage(0);
            }}
          >
            {MODES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="gd-field">
          <label htmlFor="gd-from">기록 시작일</label>
          <input
            id="gd-from"
            type="date"
            value={from}
            disabled={mode === "year"}
            onChange={(e) => {
              setFrom(e.target.value);
              setBucket("");
              setPage(0);
            }}
          />
        </div>
        <div className="gd-field">
          <label htmlFor="gd-to">기록 종료일</label>
          <input
            id="gd-to"
            type="date"
            value={to}
            disabled={mode === "year"}
            onChange={(e) => {
              setTo(e.target.value);
              setBucket("");
              setPage(0);
            }}
          />
        </div>
        <div className="gd-field">
          <label htmlFor="gd-q">기록 검색</label>
          <input
            id="gd-q"
            placeholder="변압기·유형 검색"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setBucket("");
              setPage(0);
            }}
          />
        </div>
      </div>
      <div className="gd-head">
        <span className="gd-sub">{MODE_HELP[mode]}</span>
        <div className="gd-row">
          <button className="small" onClick={reset}>
            조회 조건 초기화
          </button>
          <button className="small" disabled={!shown.length} onClick={exportCsv}>
            엑셀
          </button>
        </div>
      </div>
      <div className="gd-buckets">
        <button
          className={`gd-bucket${!b ? " active" : ""}`}
          onClick={() => {
            setBucket("");
            setPage(0);
          }}
        >
          <span>전체</span>
          <b>{all.length.toLocaleString("ko-KR")}</b>
        </button>
        {counts.map(([g, n]) => (
          <button
            key={g}
            className={`gd-bucket${b === g ? " active" : ""}`}
            onClick={() => {
              setBucket(g);
              setPage(0);
            }}
          >
            <span>{g}</span>
            <b>{n.toLocaleString("ko-KR")}</b>
          </button>
        ))}
      </div>
      <div className="gd-tablewrap">
        <table>
          <colgroup>
            <col style={{ width: 64 }} />
            <col style={{ width: 130 }} />
            <col style={{ width: 210 }} />
            <col style={{ width: 160 }} />
            <col />
            <col style={{ width: 120 }} />
            <col style={{ width: 120 }} />
          </colgroup>
          <thead>
            <tr>
              <th className="gd-no">순번</th>
              <th>분류</th>
              <th>사업장 · 변압기</th>
              <th className="gd-c">기록 일시</th>
              <th>내용</th>
              <th className="gd-c">상태</th>
              <th className="gd-c">조회</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={7} className="gd-empty">
                  조건에 맞는 기록이 없습니다.
                </td>
              </tr>
            )}
            {shown.slice(p * RECORD_PAGE, p * RECORD_PAGE + RECORD_PAGE).map((r, i) => {
              const d = byId.get(r.device);
              return (
                <tr key={`${r.device}-${r.date}-${r.title}-${i}`}>
                  <td className="gd-no">{p * RECORD_PAGE + i + 1}</td>
                  <td>{r.group}</td>
                  <td>
                    {siteOf.get(r.device) ?? "-"}
                    <span className="gd-sub">{`${d?.name ?? r.device} · ${d?.model ?? "4형"}`}</span>
                  </td>
                  <td className="gd-c gd-num">{r.date || "—"}</td>
                  <td>
                    {r.title}
                    <span className="gd-sub">{r.kind}</span>
                  </td>
                  <td className="gd-c">{r.state}</td>
                  <td className="gd-c">
                    <button className="small" onClick={() => onOpen(r.device)}>
                      장치 보기
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="gd-toolbar gd-mt">
        <span className="gd-sub">{`조회 결과 ${shown.length.toLocaleString("ko-KR")}건`}</span>
        <div className="gd-row">
          <button className="small" disabled={p === 0} onClick={() => setPage(0)}>
            처음
          </button>
          <button className="small" disabled={p === 0} onClick={() => setPage(p - 1)}>
            이전
          </button>
          <span className="gd-sub">{`${p + 1} / ${pages}`}</span>
          <button className="small" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>
            다음
          </button>
          <button className="small" disabled={p >= pages - 1} onClick={() => setPage(pages - 1)}>
            끝
          </button>
        </div>
      </div>
    </section>
  );
}
