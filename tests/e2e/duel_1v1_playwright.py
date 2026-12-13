#!/usr/bin/env python3
"""
CS2 In-House Hub — 1v1 单挑排位赛多端 Playwright + CDP E2E 回归测试脚本

覆盖能力：
1. 4 个独立浏览器 Context（Host / PlayerB / PlayerC / Spectator）联机进入房间、切座与 ELO 防篡改；
2. 1V1 单挑切换、固定地图免 BP、批量导入 12 人、Ready Check 点名音效与标题闪烁；
3. 三舞台并行调度、无冲突自动补位、上台音效与标题交替闪烁；
4. Desktop (1440x900) / Tablet (900x1024) / Mobile (390x844) 三断点响应式布局校验；
5. 舞台实时押注、选手自助报分 + 分差倍率预览 + 异议退回 + 对手/房主确认、零和单挑排位分重算；
6. 多场录分（碾压/险胜/弃权 FF）、推进第 2 轮、结榜、荣誉勋章与真实 JSON 文件下载导出验证；
7. CDP Network WebSocket 帧与负载统计及 4 端零 Console/PageError 校验。
"""

import argparse
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

INIT_PROBE_SCRIPT = r"""
(() => {
  window.__e2eAudioEvents = [];
  window.__e2eTitleHistory = [{ ts: Date.now(), title: document.title }];

  const titleDesc =
    Object.getOwnPropertyDescriptor(Document.prototype, 'title') ||
    Object.getOwnPropertyDescriptor(HTMLDocument.prototype, 'title');

  if (titleDesc && titleDesc.configurable) {
    Object.defineProperty(document, 'title', {
      configurable: true,
      get() {
        return titleDesc.get.call(this);
      },
      set(val) {
        const nextTitle = String(val);
        const prevTitle = titleDesc.get.call(this);
        titleDesc.set.call(this, nextTitle);
        if (nextTitle !== prevTitle) {
          window.__e2eTitleHistory.push({ ts: Date.now(), title: nextTitle });
        }
      }
    });
  }

  const OriginalAudioCtx = window.AudioContext || window.webkitAudioContext;
  if (OriginalAudioCtx && !OriginalAudioCtx.__e2eWrapped) {
    const WrappedAudioCtx = function (...args) {
      const ctx = new OriginalAudioCtx(...args);
      const origCreateOsc = ctx.createOscillator.bind(ctx);
      ctx.createOscillator = function () {
        const osc = origCreateOsc();
        let capturedFreq = null;
        if (osc.frequency && typeof osc.frequency.setValueAtTime === 'function') {
          const origSetVal = osc.frequency.setValueAtTime.bind(osc.frequency);
          osc.frequency.setValueAtTime = function (value, startTime) {
            capturedFreq = value;
            return origSetVal(value, startTime);
          };
        }
        if (typeof osc.start === 'function') {
          const origStart = osc.start.bind(osc);
          osc.start = function (...startArgs) {
            window.__e2eAudioEvents.push({
              ts: Date.now(),
              freq: capturedFreq,
              ctxState: ctx.state
            });
            return origStart(...startArgs);
          };
        }
        return osc;
      };
      return ctx;
    };
    WrappedAudioCtx.prototype = OriginalAudioCtx.prototype;
    WrappedAudioCtx.__e2eWrapped = true;
    window.AudioContext = WrappedAudioCtx;
    if (window.webkitAudioContext) {
      window.webkitAudioContext = WrappedAudioCtx;
    }
  }
})();
"""


def attach_telemetry(name: str, page, cdp_client=None):
    telemetry = {
        "consoleErrors": [],
        "pageErrors": [],
        "wsSentFrames": 0,
        "wsSentBytes": 0,
        "wsRecvFrames": 0,
        "wsRecvBytes": 0,
        "roomStateFrames": 0,
        "roomStateMaxBytes": 0,
        "roomStateTotalBytes": 0,
        "httpServerErrors": [],
    }

    def on_console(msg):
        if msg.type == "error":
            telemetry["consoleErrors"].append({"text": msg.text, "location": str(msg.location)})

    def on_pageerror(err):
        telemetry["pageErrors"].append(str(err))

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)

    if cdp_client is not None:
        cdp_client.send("Network.enable")

        def on_ws_sent(params):
            data = (params.get("response") or {}).get("payloadData") or ""
            size = len(data.encode("utf-8"))
            telemetry["wsSentFrames"] += 1
            telemetry["wsSentBytes"] += size

        def on_ws_recv(params):
            data = (params.get("response") or {}).get("payloadData") or ""
            size = len(data.encode("utf-8"))
            telemetry["wsRecvFrames"] += 1
            telemetry["wsRecvBytes"] += size
            if '"room:state"' in data:
                telemetry["roomStateFrames"] += 1
                telemetry["roomStateTotalBytes"] += size
                if size > telemetry["roomStateMaxBytes"]:
                    telemetry["roomStateMaxBytes"] = size

        def on_http_resp(params):
            resp = params.get("response") or {}
            status = resp.get("status", 0)
            if status >= 500:
                telemetry["httpServerErrors"].append({"status": status, "url": resp.get("url")})

        cdp_client.on("Network.webSocketFrameSent", on_ws_sent)
        cdp_client.on("Network.webSocketFrameReceived", on_ws_recv)
        cdp_client.on("Network.responseReceived", on_http_resp)

    return telemetry


def enter_room(page, base_url: str, room_id: str, password: str, nickname: str, elo: int, role_label: str = "FLEX 全能"):
    page.goto(base_url, wait_until="networkidle")
    page.locator("#entry-nickname").fill(nickname)
    page.locator("#entry-elo").fill(str(elo))
    page.locator("#entry-role").select_option(role_label)
    page.locator("#entry-room-id").fill(room_id)
    page.locator("#entry-room-pass").fill(password)
    page.get_by_role("button", name="进入对局大厅").click()
    page.locator(f"text=#{room_id}").first.wait_for(state="visible", timeout=10000)
    page.wait_for_load_state("networkidle")


def stage_card_locator(page, stage_num: int):
    return page.locator(f'[data-testid="duel-match-card"][data-stage="{stage_num}"]').first


def submit_stage_score_as_host(page, stage_num: int, s1: int, s2: int):
    card = stage_card_locator(page, stage_num)
    inputs = card.locator('input[type="number"]')
    inputs.nth(0).fill(str(s1))
    inputs.nth(1).fill(str(s2))
    confirm_btn = card.get_by_role("button", name="确认赛果")
    confirm_btn.click()


def measure_responsive(page, out_dir: Path):
    results = {}
    viewports = [
        ("desktop_1440", {"width": 1440, "height": 900}),
        ("tablet_900", {"width": 900, "height": 1024}),
        ("mobile_390", {"width": 390, "height": 844}),
    ]
    for label, vp in viewports:
        page.set_viewport_size(vp)
        page.wait_for_timeout(250)
        metrics = page.evaluate(
            r"""() => {
              const docEl = document.documentElement;
              const overflowX = docEl.scrollWidth - window.innerWidth;
              const cards = Array.from(document.querySelectorAll('[data-testid="duel-match-card"]'));
              const boxes = cards.map(card => {
                const rect = card.getBoundingClientRect();
                const stage = card.getAttribute('data-stage') || '';
                return { stage: stage ? `STAGE ${stage}` : 'BYE', x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width) };
              });
              return { innerWidth: window.innerWidth, scrollWidth: docEl.scrollWidth, overflowX, stageBoxes: boxes };
            }"""
        )
        results[label] = metrics
        assert metrics["overflowX"] <= 2, f"{label} 存在横向溢出: {metrics}"
        assert len(metrics["stageBoxes"]) == 6, f"{label} 12人首轮应同步铺开6张对局卡片: {metrics['stageBoxes']}"

        if label == "desktop_1440":
            ys = [b["y"] for b in metrics["stageBoxes"]]
            assert (max(ys[:3]) - min(ys[:3]) <= 8) and (max(ys[3:6]) - min(ys[3:6]) <= 8), (
                f"桌面端 6 场应 3x2 整齐并排铺开: {metrics['stageBoxes']}"
            )
            assert min(ys[3:6]) > max(ys[:3]) + 100, f"第二行应在第一行下方: {metrics['stageBoxes']}"

            # 切换至「单行横排」模式验证 6 场一字水平铺开且页面整体零横向溢出
            page.get_by_role("button", name="单行横排").click()
            page.wait_for_timeout(200)
            row_metrics = page.evaluate(
                r"""() => {
                  const docEl = document.documentElement;
                  const overflowX = docEl.scrollWidth - window.innerWidth;
                  const cards = Array.from(document.querySelectorAll('[data-testid="duel-match-card"]'));
                  const boxes = cards.map(c => {
                    const r = c.getBoundingClientRect();
                    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
                  });
                  return { overflowX, boxes };
                }"""
            )
            assert row_metrics["overflowX"] <= 2, f"单行横排模式不得撑破页面宽度: {row_metrics}"
            row_ys = [b["y"] for b in row_metrics["boxes"]]
            row_xs = [b["x"] for b in row_metrics["boxes"]]
            assert len(row_ys) == 6 and (max(row_ys) - min(row_ys) <= 8), f"单行横排 6 场应在同一水平行: {row_metrics}"
            assert row_xs == sorted(row_xs) and row_xs[-1] > row_xs[0] + 1000, f"单行横排 6 场应横向依次排列: {row_metrics}"
            results["desktop_1440_row_mode"] = row_metrics
            page.get_by_role("button", name="并排网格").click()
            page.wait_for_timeout(200)

        if label == "mobile_390":
            ys = sorted(b["y"] for b in metrics["stageBoxes"])
            assert all(ys[i + 1] > ys[i] + 100 for i in range(5)), f"移动端 6 场应纵向单列堆叠: {metrics['stageBoxes']}"
            page.screenshot(path=str(out_dir / "05_duel_mobile_390.png"), full_page=True)

    page.set_viewport_size({"width": 1440, "height": 900})
    page.wait_for_timeout(250)
    return results


def run_e2e(base_url: str, out_dir: Path, theme: str = "night"):
    out_dir.mkdir(parents=True, exist_ok=True)
    room_id = f"E2E-1V1-{int(time.time()) % 10000}"
    room_pass = "solo2468"

    report = {
        "baseUrl": base_url,
        "theme": theme,
        "roomId": room_id,
        "startedAt": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "scenarios": {},
        "responsive": {},
        "audioAndTitle": {},
        "telemetry": {},
        "downloadedJsonSummary": {},
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True)
        contexts = {}
        pages = {}
        cdps = {}
        telemetries = {}

        roles = ["host", "playerB", "playerC", "spectator"]
        try:
            for r in roles:
                ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
                ctx.add_init_script(INIT_PROBE_SCRIPT)
                ctx.add_init_script(f"localStorage.setItem('cs2-inhouse-theme', '{theme}');")
                page = ctx.new_page()
                cdp = ctx.new_cdp_session(page) if r in ("host", "playerB") else None
                contexts[r] = ctx
                pages[r] = page
                if cdp:
                    cdps[r] = cdp
                telemetries[r] = attach_telemetry(r, page, cdp)

            host_page = pages["host"]
            pb_page = pages["playerB"]
            pc_page = pages["playerC"]
            spec_page = pages["spectator"]

            # ----------------------------------------------------------
            # 场景 A：4 端入房、切座、1V1 模式、批量导入 12 人 + ELO 防篡改、Ready Check
            # ----------------------------------------------------------
            enter_room(host_page, base_url, room_id, room_pass, "HostKing", 2450, "IGL 指挥")
            enter_room(pb_page, base_url, room_id, room_pass, "RivalBeta", 2280, "AWP 狙击")
            enter_room(pc_page, base_url, room_id, room_pass, "RivalGamma", 2020, "ENTRY 突破")
            enter_room(spec_page, base_url, room_id, room_pass, "ObsDelta", 1900, "SUP 辅助")
            for pg in pages.values():
                expect(pg.locator("html")).to_have_attribute("data-theme", theme)

            # Spectator 切换去观战席 S1
            spec_page.get_by_role("button", name="去观战", exact=True).click()
            spec_page.locator("text=1 / 6").first.wait_for(state="visible", timeout=8000)

            # Host 切换至 1V1 单挑，确认已移除固定地图并默认采用 MR35 规则与 1000 起步
            host_page.get_by_role("button", name="1V1 单挑", exact=True).click()
            host_page.locator("text=SOLO ARENA // MR35 全场同步免 BP").wait_for(state="visible", timeout=8000)
            assert host_page.locator("#duel-fixed-map").count() == 0, "已移除固定地图选择"

            # 验证顶栏精简为 4 步（无 5EPL 选人 / 地图 BP）
            nav_text = host_page.locator("header nav").inner_text()
            assert "5EPL 选人" not in nav_text and "地图 BP" not in nav_text, f"1V1 顶栏不应含 5v5 步骤: {nav_text}"
            assert "单挑大厅" in nav_text and "瑞士轮赛场" in nav_text

            # 校验默认单局规则为 MR35 (先拿35分)
            expect(host_page.locator("#duel-rule-note")).to_have_value("MR35 (先拿35分)", timeout=8000)

            # 补至 8 人，再批量导入 12 人名单（故意给 RivalBeta 写假 ELO 1500，验证防篡改保留 2280）
            host_page.get_by_role("button", name="补至 8 人").click()
            host_page.locator("text=8 / 16").first.wait_for(state="visible", timeout=8000)

            host_page.get_by_role("button", name="批量导入").click()
            import_lines = [
                "HostKing, 2450, IGL 指挥",
                "RivalBeta, 1500, AWP 狙击",
                "RivalGamma, 1600, ENTRY 突破",
                "Ace_Sniper, 2380, AWP 狙击",
                "FlashKing, 2310, SUP 辅助",
                "ClutchBoy, 2240, LURK 自由人",
                "MidControl, 2190, FLEX 全能",
                "HeadHunter, 2120, ENTRY 突破",
                "SmokeLine, 2060, SUP 辅助",
                "B_Anchor, 1990, FLEX 全能",
                "EcoDemon, 1940, LURK 自由人",
                "SilverHope, 1820, FLEX 全能",
            ]
            host_page.locator("textarea").fill("\n".join(import_lines))
            host_page.get_by_role("button", name="确认导入名单").click()

            pb_page.locator("text=12 / 16").first.wait_for(state="visible", timeout=8000)
            # 校验 RivalBeta 保留自己的真实 ELO 2280，未被房主导入文本 1500 覆盖
            pb_card_text = pb_page.get_by_test_id("lobby-player-card").filter(has_text="RivalBeta").first.inner_text()
            assert "2280" in pb_card_text and "1500" not in pb_card_text, f"批量导入不应覆盖他人真实 ELO: {pb_card_text}"

            # Host 发起全员点名，验证 PlayerB 收到音效与标题闪烁
            host_page.get_by_role("button", name=re.compile(r"^全员点名")).click()
            pb_page.wait_for_timeout(1300)
            pb_audio_after_ping = pb_page.evaluate("() => window.__e2eAudioEvents.slice()")
            pb_titles_after_ping = pb_page.evaluate("() => window.__e2eTitleHistory.slice()")
            assert any("请点击准备" in t["title"] for t in pb_titles_after_ping), f"点名后应出现准备标题闪烁: {pb_titles_after_ping}"
            assert len(pb_audio_after_ping) >= 1, f"点名后应触发 Web Audio 提示音: {pb_audio_after_ping}"

            # Host、PlayerB 和 PlayerC 均点击准备，验证全员 3/3 就绪
            pb_page.get_by_role("button", name="准备", exact=True).click()
            pc_page.get_by_role("button", name="准备", exact=True).click()
            host_page.locator("text=已准备 2/3").first.wait_for(state="visible", timeout=8000)
            host_page.get_by_role("button", name="准备", exact=True).click()
            host_page.locator("text=已准备 3/3").first.wait_for(state="visible", timeout=8000)

            host_page.screenshot(path=str(out_dir / "01_duel_lobby_12p.png"), full_page=True)
            report["scenarios"]["A_lobby_ready"] = "PASS"

            # ----------------------------------------------------------
            # 场景 B：开赛进入全对局同步并排赛场、响应式断点、上台音效 & 标题闪烁
            # ----------------------------------------------------------
            host_page.get_by_role("button", name=re.compile(r"确定人数并开启 1v1 排位 \(12 人\)")).click()
            for pg in (host_page, pb_page, pc_page, spec_page):
                pg.locator("text=1V1 SOLO RANKED // 全场同步瑞士轮").wait_for(state="visible", timeout=10000)

            # 检查三断点响应式与单行横排模式
            report["responsive"] = measure_responsive(host_page, out_dir)
            host_page.screenshot(path=str(out_dir / "02_duel_3stages_live.png"), full_page=True)

            # 验证 1v1 页面展示统一 1000 起始分、全轮 6 场同步进行与 0-0 战绩池
            host_page.locator("text=起始排位分 1000（5E ELO 作种子排序）").wait_for(state="visible", timeout=5000)
            host_page.locator("text=本轮全部 6 场同步进行").wait_for(state="visible", timeout=5000)
            host_page.get_by_test_id("swiss-pool-diagram").locator("text=0-0 池").first.wait_for(state="visible", timeout=5000)

            # 12 人首轮 6 场全部同步开打，PlayerB 和 PlayerC 开赛瞬间均已在台上（无需候场补位）
            assert pb_page.locator('[data-testid="duel-match-card"]').filter(has_text="你的对战").count() == 1
            assert pc_page.locator('[data-testid="duel-match-card"]').filter(has_text="你的对战").count() == 1
            active_key, active_pg = "playerC", pc_page

            # 等待 2.3 秒验证标题交替闪烁（alertTitle <-> DEFAULT_TITLE）及上台音效
            active_pg.wait_for_timeout(2300)
            active_titles = active_pg.evaluate("() => window.__e2eTitleHistory.slice()")
            active_audio = active_pg.evaluate("() => window.__e2eAudioEvents.slice()")
            stage_alert_entries = [t for t in active_titles if "轮到你在舞台" in t["title"]]
            assert len(stage_alert_entries) >= 2, f"轮到上台时标题应持续交替闪烁（>=2次），实测: {active_titles[-8:]}"
            assert len(active_audio) >= 1, "轮到上台时应触发 Web Audio 提示音"

            report["audioAndTitle"] = {
                "playerBReadyAudioCount": len(pb_audio_after_ping),
                "activeStagePlayer": active_key,
                "activePlayerTotalAudioEvents": len(active_audio),
                "activePlayerStageAlertFlashes": len(stage_alert_entries),
                "sampleTitles": active_titles[-6:],
            }
            report["scenarios"]["B_3stages_responsive_alerts"] = "PASS"

            # ----------------------------------------------------------
            # 场景 C：Spectator 舞台押注 + 选手自助报分 + 预估倍率 + 异议退回 + 确认与原地改分
            # ----------------------------------------------------------
            my_card = active_pg.locator('[data-testid="duel-match-card"]').filter(has_text="你的对战").first
            active_stage_num = int(my_card.get_attribute("data-stage") or "0")
            assert 1 <= active_stage_num <= 6, f"异常的舞台编号: {active_stage_num}"

            # Spectator 在同一舞台押注 P1
            spec_card = stage_card_locator(spec_page, active_stage_num)
            spec_bet_btns = spec_card.get_by_role("button", name=re.compile(r"^押 "))
            spec_bet_btns.first.click()
            spec_card.locator("text=舞台实时押注（1 人支持）").wait_for(state="visible", timeout=8000)

            # 确认台上本人不能给自己押注
            assert "本场参赛选手本人不可押注自己所在舞台" in my_card.inner_text()

            # 台上真实选手填写 35:29 并检查分差倍率实时预览
            score_inputs = my_card.locator('input[type="number"]')
            score_inputs.nth(0).fill("35")
            score_inputs.nth(1).fill("29")
            my_card.locator("text=分差倍率 ×").wait_for(state="visible", timeout=5000)
            my_card.get_by_role("button", name="提交比分").click()

            # 确认进入 pending_confirm 且对手/房主可见批准按钮
            host_card = stage_card_locator(host_page, active_stage_num)
            host_card.locator("text=上报比分：").wait_for(state="visible", timeout=8000)
            host_page.screenshot(path=str(out_dir / "03_duel_pending_confirm.png"), full_page=True)

            # 先由本人点击「撤回重填」验证异议退回流程
            my_card.get_by_role("button", name="撤回重填").click()
            host_card.locator("text=上报比分：").wait_for(state="hidden", timeout=8000)

            # 再次提交 MR35 比分 35:21 并由另一端/房主批准完成
            score_inputs.nth(0).fill("35")
            score_inputs.nth(1).fill("21")
            my_card.get_by_role("button", name="提交比分").click()
            host_card.locator("text=上报比分：").wait_for(state="visible", timeout=8000)

            other_key = "playerC" if active_key == "playerB" else "playerB"
            other_pg = pages[other_key]
            other_card = stage_card_locator(other_pg, active_stage_num)
            if other_card.get_by_role("button", name="同意确认").count() > 0:
                other_card.get_by_role("button", name="同意确认").click()
            else:
                host_card.get_by_role("button", name="批准生效").click()

            # 校验完赛后卡片原地保留并演进为「已完赛」态，支持房主原地「改分」重算
            expect(host_card).to_have_attribute("data-match-status", "completed", timeout=8000)
            host_card.locator("text=35 : 21").wait_for(state="visible", timeout=5000)
            host_card.get_by_role("button", name="改分", exact=True).click()
            edit_inputs = host_card.locator('input[type="number"]')
            edit_inputs.nth(0).fill("35")
            edit_inputs.nth(1).fill("20")
            host_card.get_by_role("button", name="保存重算").click()
            host_card.locator("text=35 : 20").wait_for(state="visible", timeout=5000)

            host_page.wait_for_timeout(300)
            report["scenarios"]["C_self_report_bet_margin"] = "PASS"

            # ----------------------------------------------------------
            # 场景 D：完成第 1 轮其余 5 场对局（含大比分与 FF 判负）-> 筛选/池联动 -> 第 2 轮 -> 结榜与导出
            # ----------------------------------------------------------
            used_ff = False
            score_seq = [(35, 10), (35, 31), (35, 19), (35, 27), (35, 15)]
            seq_idx = 0
            for _ in range(10):
                next_round_btn = host_page.get_by_role("button", name=re.compile(r"^生成第 2 轮对阵"))
                if next_round_btn.count() > 0 and next_round_btn.is_visible():
                    break
                live_cards = host_page.locator('[data-testid="duel-match-card"][data-match-status="live"]')
                assert live_cards.count() > 0, "第 1 轮未结束但无可操作进行中对局"
                target_card = live_cards.first
                st_num = int(target_card.get_attribute("data-stage") or "0")
                if not used_ff and target_card.get_by_role("button", name=re.compile(r"^判 .+ 胜$")).count() > 0:
                    target_card.get_by_role("button", name=re.compile(r"^判 .+ 胜$")).first.click()
                    used_ff = True
                else:
                    s1_val, s2_val = score_seq[seq_idx % len(score_seq)]
                    seq_idx += 1
                    submit_stage_score_as_host(host_page, st_num, s1_val, s2_val)
                host_page.wait_for_timeout(300)

            assert used_ff, "应至少触发一次弃权判负 (FF) 校验"

            # 校验状态筛选胶囊（已完赛 6 / 进行中 0 / 全部 6）
            controls = host_page.get_by_test_id("duel-arena-controls")
            controls.get_by_role("button", name=re.compile(r"^已完赛")).click()
            assert host_page.locator('[data-testid="duel-match-card"]').count() == 6
            controls.get_by_role("button", name=re.compile(r"^进行中")).click()
            assert host_page.locator('[data-testid="duel-match-card"]').count() == 0
            controls.get_by_role("button", name=re.compile(r"^全部")).click()
            assert host_page.locator('[data-testid="duel-match-card"]').count() == 6

            # 校验实时榜单零和净涨跌之和为 0
            standings_deltas = host_page.evaluate(
                r"""() => {
                  const rows = Array.from(document.querySelectorAll('table tbody tr'));
                  return rows.map(tr => {
                    const tds = tr.querySelectorAll('td');
                    const ratingCell = tds[tds.length - 1] || tds[5];
                    const spans = ratingCell ? Array.from(ratingCell.querySelectorAll('span')) : [];
                    const lastSpan = spans[spans.length - 1];
                    const txt = lastSpan ? (lastSpan.textContent || '').trim() : '0';
                    return Number.parseInt(txt.replace('+', ''), 10) || 0;
                  });
                }"""
            )
            assert len(standings_deltas) == 12, f"排位榜应包含 12 名选手: {standings_deltas}"
            assert sum(standings_deltas) == 0, f"全员单挑排位分净变动之和须严格零和(0)，实测: {standings_deltas}"

            # 推进至第 2 轮：校验 6 场全部直接同步 live，并校验 1-0/0-1 战绩池筛选胶囊与池子图双向联动
            host_page.get_by_role("button", name=re.compile(r"^生成第 2 轮对阵")).click()
            host_page.locator("text=第 2 / 4 轮").first.wait_for(state="visible", timeout=8000)
            assert host_page.locator('[data-testid="duel-match-card"][data-match-status="live"]').count() == 6

            controls.get_by_role("button", name="1-0 池", exact=True).click()
            assert host_page.locator('[data-testid="duel-match-card"]').count() == 3
            controls.get_by_role("button", name="全部池", exact=True).click()
            assert host_page.locator('[data-testid="duel-match-card"]').count() == 6

            pool_diag = host_page.get_by_test_id("swiss-pool-diagram")
            pool_diag.locator("text=1-0 池").first.wait_for(state="visible", timeout=5000)
            pool_diag.locator("text=0-1 池").first.wait_for(state="visible", timeout=5000)

            submit_stage_score_as_host(host_page, 1, 35, 34)
            host_page.wait_for_timeout(300)
            submit_stage_score_as_host(host_page, 2, 35, 14)
            host_page.wait_for_timeout(300)

            # 交互测试瑞士轮池子图与上方并排赛场双向联动：点击追踪 Ace_Sniper -> 校验路线时间轴与上方高亮条 -> 定位卡片 -> 清除
            pool_diag.get_by_role("button", name=re.compile(r"^Ace_Sniper")).first.click()
            host_page.get_by_test_id("swiss-tracked-timeline").wait_for(state="visible", timeout=5000)
            assert "晋级路线时间轴" in host_page.get_by_test_id("swiss-tracked-timeline").inner_text()
            controls.locator("text=正在高亮：Ace_Sniper").wait_for(state="visible", timeout=5000)
            pool_diag.get_by_role("button", name="详情").first.click()
            pool_diag.locator("text=战绩池：").first.wait_for(state="visible", timeout=5000)
            controls.get_by_role("button", name="取消高亮").click()
            pool_diag.get_by_role("button", name="第 1 轮", exact=True).click()
            pool_diag.get_by_role("button", name="全部轮次", exact=True).click()

            # 封盘结榜 -> 进入 summary
            host_page.get_by_role("button", name="结束排位并结榜").click()
            host_page.get_by_role("button", name="确认结榜").click()
            for pg in (host_page, pb_page, spec_page):
                pg.locator("text=CHAMPION // 本场单挑王").wait_for(state="visible", timeout=10000)

            # 校验赛后总览也渲染交互式瑞士轮池子图，并校验趣味荣誉卡片、预言帝榜与纯文本预览
            host_page.get_by_test_id("swiss-pool-diagram").locator("text=1-0 池").first.wait_for(state="visible", timeout=5000)
            summary_body = host_page.inner_text("main")
            assert "undefined" not in summary_body, "赛果总览页出现 undefined 字样"
            assert "单挑王" in summary_body
            assert "复制战报文本" in summary_body

            # 验证真实下载 JSON 文件并解析其结构
            with host_page.expect_download() as dl_info:
                host_page.get_by_role("button", name="下载档案").click()
            download = dl_info.value
            dl_path = out_dir / "downloaded_report.json"
            download.save_as(str(dl_path))
            exported = json.loads(dl_path.read_text(encoding="utf-8"))
            assert exported["seriesFormat"] == "1V1"
            assert exported["completed"] is True
            assert exported["config"]["startRating"] == 1000
            assert exported["config"]["stageCount"] == 6
            assert "fixedMapName" not in exported["config"]
            assert len(exported["standings"]) == 12
            assert exported["standings"][0]["startRating"] == 1000
            assert len(exported["swissPools"]["rounds"]) == 2
            assert len(exported["awards"]) >= 2
            assert len(exported["pickemLeaderboard"]) >= 1

            report["downloadedJsonSummary"] = {
                "filename": download.suggested_filename,
                "standingsCount": len(exported["standings"]),
                "awardsTitles": [a["title"] for a in exported["awards"]],
                "matchesCount": len(exported["matches"]),
                "pickemCount": len(exported["pickemLeaderboard"]),
                "topPlayer": exported["standings"][0],
            }

            host_page.screenshot(path=str(out_dir / "04_duel_summary_export.png"), full_page=True)
            report["scenarios"]["D_round2_ff_summary_export"] = "PASS"

            # ----------------------------------------------------------
            # 场景 E：汇总 4 端零错误与 CDP WebSocket 统计
            # ----------------------------------------------------------
            for r, tel in telemetries.items():
                assert len(tel["consoleErrors"]) == 0, f"{r} 发现 Console Error: {tel['consoleErrors']}"
                assert len(tel["pageErrors"]) == 0, f"{r} 发现 Page Error: {tel['pageErrors']}"
                assert len(tel["httpServerErrors"]) == 0, f"{r} 发现 5xx HTTP 响应: {tel['httpServerErrors']}"
                if tel["roomStateFrames"] > 0:
                    tel["roomStateAvgBytes"] = round(tel["roomStateTotalBytes"] / tel["roomStateFrames"], 1)
                else:
                    tel["roomStateAvgBytes"] = 0
                report["telemetry"][r] = tel

            report["scenarios"]["E_cdp_zero_errors"] = "PASS"
        finally:
            for ctx in contexts.values():
                try:
                    ctx.close()
                except Exception:
                    pass
            browser.close()

    metrics_file = out_dir / "e2e_metrics.json"
    metrics_file.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


def main():
    parser = argparse.ArgumentParser(description="CS2 1v1 单挑排位赛多端 Playwright + CDP 回归测试")
    parser.add_argument("--base-url", default="http://127.0.0.1:3189")
    parser.add_argument("--theme", choices=["night", "day"], default="night")
    parser.add_argument(
        "--out-dir",
        default=str(Path(__file__).resolve().parents[2] / "tmp_e2e_out"),
    )
    parser.add_argument(
        "--auto-server",
        action="store_true",
        help="自行在 127.0.0.1 启动临时后端服务器并自动清理（用于 npm run test:e2e）",
    )
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[2]
    server_proc = None
    try:
        if args.auto_server:
            from urllib.parse import urlparse
            parsed = urlparse(args.base_url)
            port = str(parsed.port or 3189)
            env = {
                **os.environ,
                "NODE_ENV": "test",
                "HOST": "127.0.0.1",
                "PORT": port,
                "COOKIE_SECURE": "false",
            }
            server_proc = subprocess.Popen(
                ["node", "server/index.js"],
                cwd=str(repo_root),
                env=env,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
            )
            # 等待 /healthz 就绪
            import urllib.request
            deadline = time.time() + 15
            while time.time() < deadline:
                try:
                    with urllib.request.urlopen(f"{args.base_url}/healthz", timeout=1) as resp:
                        if resp.status == 200:
                            break
                except Exception:
                    time.sleep(0.25)
            else:
                raise RuntimeError("内置测试服务器启动超时")

        return run_e2e(args.base_url, Path(args.out_dir), args.theme)
    finally:
        if server_proc is not None:
            server_proc.terminate()
            try:
                server_proc.wait(timeout=5)
            except Exception:
                server_proc.kill()


if __name__ == "__main__":
    sys.exit(main())
