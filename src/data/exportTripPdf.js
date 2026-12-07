/**
 * Nuvyu Magazine Editorial / Travel Passport PDF Exporter
 * Pure HTML5 Canvas -> multi-page JPEG-encoded PDF 1.4 Blob (zero external deps).
 */

const PAGE_W = 595;
const PAGE_H = 842;
const SCALE = 2;
const MARGIN = 36;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = 804;
const SAFE_BOTTOM = 784;

const COLORS = {
  cream: "#FDFBF7",
  sand: "#F3EFE8",
  white: "#FFFFFF",
  border: "#E5DFD5",
  slate: "#1D3036",
  slateSoft: "#2C454D",
  muted: "#5A6B70",
  terracotta: "#E06D3B",
  terracottaBg: "#FBECE4",
  terracottaText: "#B84C1E",
  emeraldBg: "#E6F4EE",
  emeraldText: "#0F766E",
  sandText: "#FDFBF7",
};

const FONT_STACK = `"IBM Plex Sans Thai", "Noto Sans Thai", Tahoma, Arial, sans-serif`;

function canvasToJpegBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PDF page encoding failed"))),
      "image/jpeg",
      0.92
    );
  });
}

function encodePdfFromJpegs(blobs) {
  const parts = [];
  const offsets = [0];
  let byteLen = 0;

  const push = (chunk) => {
    parts.push(chunk);
    byteLen += typeof chunk === "string" ? chunk.length : chunk.size;
  };

  const addObj = (id, ...chunks) => {
    offsets[id] = byteLen;
    push(`${id} 0 obj\n`);
    chunks.forEach(push);
    push(`\nendobj\n`);
  };

  push(`%PDF-1.4\n`);
  addObj(1, `<< /Type /Catalog /Pages 2 0 R >>`);
  addObj(
    2,
    `<< /Type /Pages /Count ${blobs.length} /Kids [${blobs
      .map((_, idx) => `${3 + idx * 3} 0 R`)
      .join(" ")}] >>`
  );

  blobs.forEach((blob, idx) => {
    const pageId = 3 + idx * 3;
    addObj(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /PageImage ${
        pageId + 1
      } 0 R >> >> /Contents ${pageId + 2} 0 R >>`
    );
    addObj(
      pageId + 1,
      `<< /Type /XObject /Subtype /Image /Width ${PAGE_W * SCALE} /Height ${
        PAGE_H * SCALE
      } /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${blob.size} >>\nstream\n`,
      blob,
      `\nendstream`
    );
    const stream = `q\n${PAGE_W} 0 0 ${PAGE_H} 0 0 cm\n/PageImage Do\nQ\n`;
    addObj(pageId + 2, `<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  });

  const xrefOffset = byteLen;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const off of offsets.slice(1)) {
    push(`${String(off).padStart(10, "0")} 00000 n \n`);
  }
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

function drawRoundedRect(ctx, x, y, w, h, r = 10) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function statusPillPalette(status) {
  const s = String(status || "").toLowerCase();
  if (["ready", "booked", "paid", "confirmed", "done"].includes(s)) {
    return { bg: COLORS.emeraldBg, text: COLORS.emeraldText };
  }
  if (["pending", "todo", "planned", "unpaid", "waiting", "needed"].includes(s)) {
    return { bg: COLORS.terracottaBg, text: COLORS.terracottaText };
  }
  return { bg: COLORS.sand, text: COLORS.muted };
}

export async function generateEditorialTripPdf(trip, opts) {
  const isThai = opts.locale === "th";
  const L = isThai
    ? {
        passport: "NUVYU · TRAVEL PASSPORT",
        itinerary: "แผนการเดินทาง",
        itinerarySub: "ITINERARY",
        day: "DAY",
        stops: "จุดหมาย",
        days: "วัน",
        travelers: "ผู้เดินทาง",
        statDuration: "ระยะเวลา",
        statStops: "จุดหมายทั้งหมด",
        statPrep: "ความพร้อม / งบ",
        flexible: "ยังไม่ระบุวันเดินทาง",
        empty: "ยังไม่มีกิจกรรมในวันนี้",
        preparation: "เตรียมทริปและการจอง",
        preparationSub: "CHECKLIST & BOOKINGS",
        packing: "รายการจัดกระเป๋า",
        shopping: "รายการซื้อของ",
        budget: "สรุปงบประมาณ",
        budgetSub: "BUDGET SUMMARY",
        target: "งบประมาณที่ตั้งไว้",
        planned: "ยอดตามแผน",
        paid: "จ่ายแล้ว",
        missing: "ยังไม่ระบุราคา",
        done: "เรียบร้อย",
        pending: "ยังไม่เสร็จ",
        due: "ครบกำหนด",
        use: "วันที่ใช้งาน",
        estimate: "ประมาณการ",
        noPrep: "ยังไม่มีรายการเตรียมตัวหรือการจอง",
        noCosts: "ยังไม่มีข้อมูลค่าใช้จ่าย",
        readyShort: "พร้อมแล้ว",
      }
    : {
        passport: "NUVYU · TRAVEL PASSPORT",
        itinerary: "Itinerary",
        itinerarySub: "DAILY ROUTE",
        day: "DAY",
        stops: "stops",
        days: "days",
        travelers: "travelers",
        statDuration: "DURATION",
        statStops: "TOTAL STOPS",
        statPrep: "PREP & BUDGET",
        flexible: "Flexible travel dates",
        empty: "No activities planned for this day",
        preparation: "Preparation & Bookings",
        preparationSub: "CHECKLIST",
        packing: "Packing List",
        shopping: "Shopping List",
        budget: "Budget Summary",
        budgetSub: "EXPENSES",
        target: "Target Budget",
        planned: "Planned",
        paid: "Paid",
        missing: "Items without price",
        done: "Done",
        pending: "To do",
        due: "Due",
        use: "Date",
        estimate: "Est.",
        noPrep: "No preparation items or bookings yet",
        noCosts: "No expenses recorded yet",
        readyShort: "ready",
      };

  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W * SCALE;
  canvas.height = PAGE_H * SCALE;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("PDF rendering is unavailable");
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = "top";

  const setFont = (size, weight = 400) => {
    ctx.font = `${weight} ${size}px ${FONT_STACK}`;
  };

  const wordSeg =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(opts.locale || "th", { granularity: "word" })
      : null;
  const graphemeSeg =
    typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(opts.locale || "th", { granularity: "grapheme" })
      : null;

  function wrapLines(text, maxWidth, size, weight = 400) {
    if (!text) return [];
    setFont(size, weight);
    return String(text)
      .split(/\r?\n/u)
      .flatMap((para) => {
        if (!para.trim()) return [];
        const lines = [];
        let cur = "";
        const tokens = wordSeg
          ? Array.from(wordSeg.segment(para), (s) => s.segment)
          : para.split(/(\s+)/u);
        for (const tok of tokens) {
          if (cur && ctx.measureText(cur + tok).width > maxWidth) {
            lines.push(cur.trimEnd());
            cur = "";
          }
          const piece = cur ? tok : tok.trimStart();
          if (ctx.measureText(piece).width <= maxWidth) {
            cur += piece;
            continue;
          }
          const chars = graphemeSeg
            ? Array.from(graphemeSeg.segment(piece), (s) => s.segment)
            : Array.from(piece);
          for (const ch of chars) {
            if (cur && ctx.measureText(cur + ch).width > maxWidth) {
              lines.push(cur);
              cur = "";
            }
            cur += ch;
          }
        }
        if (cur.trimEnd()) lines.push(cur.trimEnd());
        return lines;
      });
  }

  const pages = [];
  let y = 0;

  function startPage(isCover = false) {
    ctx.fillStyle = COLORS.cream;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    if (!isCover) {
      // Compact editorial running header on pages 2+
      drawRoundedRect(ctx, MARGIN, 24, CONTENT_W, 38, 10);
      ctx.fillStyle = COLORS.sand;
      ctx.fill();
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Terracotta accent dot
      ctx.beginPath();
      ctx.arc(MARGIN + 15, 43, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.terracotta;
      ctx.fill();

      setFont(8.5, 700);
      ctx.fillStyle = COLORS.terracotta;
      ctx.fillText(L.passport, MARGIN + 26, 33);

      setFont(10.5, 700);
      ctx.fillStyle = COLORS.slate;
      ctx.fillText(
        String(trip.name || "Trip").replace(/\s+/gu, " "),
        MARGIN + 26,
        45,
        CONTENT_W - 40
      );
      y = 76;
    } else {
      y = 30;
    }
  }

  async function finishPage() {
    // Editorial hairline footer
    ctx.fillStyle = COLORS.border;
    ctx.fillRect(MARGIN, FOOTER_Y - 6, CONTENT_W, 1);

    setFont(8.5, 700);
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(L.passport, MARGIN, FOOTER_Y + 3);

    const pageStr = String(pages.length + 1).padStart(2, "0");
    ctx.textAlign = "right";
    ctx.fillStyle = COLORS.slate;
    ctx.fillText(pageStr, PAGE_W - MARGIN, FOOTER_Y + 3);
    ctx.textAlign = "left";

    pages.push(await canvasToJpegBlob(canvas));
  }

  async function ensureSpace(neededH) {
    if (y + neededH <= SAFE_BOTTOM) return;
    await finishPage();
    startPage(false);
  }

  async function drawSectionHeader(title, sub) {
    await ensureSpace(46);
    y += 10;

    // Terracotta pill dot + eyebrow
    ctx.beginPath();
    ctx.arc(MARGIN + 4, y + 5, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.terracotta;
    ctx.fill();

    setFont(8.5, 700);
    ctx.fillStyle = COLORS.terracotta;
    ctx.fillText(sub, MARGIN + 13, y);

    setFont(16, 700);
    ctx.fillStyle = COLORS.slate;
    ctx.fillText(title, MARGIN, y + 12);

    // Subtle divider rule
    ctx.fillStyle = COLORS.border;
    ctx.fillRect(MARGIN, y + 34, CONTENT_W, 1);
    y += 44;
  }

  // Compute summary metrics
  const daysList = Array.isArray(opts.daysList) ? opts.daysList : Object.keys(trip.days || {});
  const allStops = daysList.flatMap((dk) => trip.days?.[dk] || []);
  const checklist = Array.isArray(trip.checklist) ? trip.checklist : [];
  const readyCount = checklist.filter((item) =>
    ["ready", "booked", "paid", "confirmed", "done"].includes(String(item.status || "").toLowerCase())
  ).length;
  const dateRangeText =
    trip.start && trip.end ? `${opts.date(trip.start)} – ${opts.date(trip.end)}` : L.flexible;
  const locationLine = [trip.country, (trip.cities || []).join(" · ")]
    .filter(Boolean)
    .join("  /  ");

  // ========================
  // PAGE 1: DEEP SLATE COVER
  // ========================
  startPage(true);

  const coverTitleLines = wrapLines(
    String(trip.name || "Nuvyu Trip").replace(/\s+/gu, " "),
    CONTENT_W - 44,
    22,
    700
  ).slice(0, 2);
  const coverH = 112 + (coverTitleLines.length > 1 ? 26 : 0);

  // Deep Slate Cover Card
  ctx.save();
  drawRoundedRect(ctx, MARGIN, y, CONTENT_W, coverH, 16);
  ctx.fillStyle = COLORS.slate;
  ctx.fill();
  ctx.clip();
  // Terracotta top accent strip
  ctx.fillStyle = COLORS.terracotta;
  ctx.fillRect(MARGIN, y, CONTENT_W, 5);
  // Decorative soft radial glow in top-right corner
  const grad = ctx.createRadialGradient(
    PAGE_W - MARGIN - 20,
    y + 20,
    10,
    PAGE_W - MARGIN - 20,
    y + 20,
    140
  );
  grad.addColorStop(0, "rgba(224, 109, 59, 0.22)");
  grad.addColorStop(1, "rgba(224, 109, 59, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(MARGIN, y, CONTENT_W, coverH);
  ctx.restore();

  // Kicker
  setFont(9, 700);
  ctx.fillStyle = COLORS.terracotta;
  ctx.fillText(L.passport, MARGIN + 22, y + 20);

  // Passport stamp pill on top-right
  const stampText = `${opts.number(daysList.length)} ${L.days.toUpperCase()}`;
  setFont(9, 700);
  const stampW = Math.max(58, ctx.measureText(stampText).width + 20);
  drawRoundedRect(ctx, PAGE_W - MARGIN - 22 - stampW, y + 16, stampW, 20, 10);
  ctx.fillStyle = "rgba(253, 251, 247, 0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(253, 251, 247, 0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = COLORS.sandText;
  ctx.textAlign = "center";
  ctx.fillText(stampText, PAGE_W - MARGIN - 22 - stampW / 2, y + 21);
  ctx.textAlign = "left";

  // Cover Title
  setFont(22, 700);
  ctx.fillStyle = COLORS.sandText;
  coverTitleLines.forEach((line, idx) => {
    ctx.fillText(line, MARGIN + 22, y + 40 + idx * 28, CONTENT_W - 44);
  });

  // Cover subtitle (dates + location)
  const subY = y + 44 + coverTitleLines.length * 28 + 4;
  setFont(10, 500);
  ctx.fillStyle = "rgba(253, 251, 247, 0.78)";
  ctx.fillText(
    [dateRangeText, locationLine].filter(Boolean).join("   ·   "),
    MARGIN + 22,
    subY,
    CONTENT_W - 44
  );

  y += coverH + 14;

  // ========================
  // 3-COLUMN STATS BAR
  // ========================
  const statGap = 10;
  const statW = (CONTENT_W - statGap * 2) / 3;
  const statH = 58;
  const statCards = [
    {
      label: L.statDuration,
      value: `${opts.number(daysList.length)} ${L.days}`,
      sub: dateRangeText,
    },
    {
      label: L.statStops,
      value: `${opts.number(allStops.length)} ${L.stops}`,
      sub:
        trip.travelers != null
          ? `${opts.number(trip.travelers)} ${L.travelers}`
          : locationLine || "Nuvyu",
    },
    {
      label: L.statPrep,
      value:
        checklist.length > 0
          ? `${opts.number(readyCount)}/${opts.number(checklist.length)} ${L.readyShort}`
          : trip.budget != null && trip.budget > 0
            ? opts.money(trip.budget, trip.currency)
            : "—",
      sub:
        trip.budget != null && trip.budget > 0
          ? `${L.target}: ${opts.money(trip.budget, trip.currency)}`
          : L.preparationSub,
    },
  ];

  statCards.forEach((card, idx) => {
    const sx = MARGIN + idx * (statW + statGap);
    drawRoundedRect(ctx, sx, y, statW, statH, 12);
    ctx.fillStyle = COLORS.sand;
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    setFont(8, 700);
    ctx.fillStyle = COLORS.terracotta;
    ctx.fillText(card.label, sx + 12, y + 10, statW - 24);

    setFont(13.5, 700);
    ctx.fillStyle = COLORS.slate;
    ctx.fillText(card.value, sx + 12, y + 23, statW - 24);

    setFont(8.5, 400);
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(card.sub, sx + 12, y + 41, statW - 24);
  });

  y += statH + 14;

  // ========================
  // ITINERARY SECTION
  // ========================
  await drawSectionHeader(L.itinerary, L.itinerarySub);

  for (const [dayIdx, dateKey] of daysList.entries()) {
    const stops = trip.days?.[dateKey] || [];
    await ensureSpace(56);

    // Day Header Row with Terracotta DAY badge
    const dayTag = `${L.day} ${String(dayIdx + 1).padStart(2, "0")}`;
    setFont(9.5, 700);
    const badgeW = Math.max(54, ctx.measureText(dayTag).width + 18);
    drawRoundedRect(ctx, MARGIN, y, badgeW, 22, 8);
    ctx.fillStyle = COLORS.terracotta;
    ctx.fill();
    ctx.fillStyle = COLORS.sandText;
    ctx.textAlign = "center";
    ctx.fillText(dayTag, MARGIN + badgeW / 2, y + 5.5);
    ctx.textAlign = "left";

    setFont(11.5, 700);
    ctx.fillStyle = COLORS.slate;
    const dayDateStr = trip.start ? opts.date(dateKey) : `${L.day} ${opts.number(dayIdx + 1)}`;
    ctx.fillText(dayDateStr, MARGIN + badgeW + 10, y + 4.5, CONTENT_W - badgeW - 90);

    setFont(9, 600);
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = "right";
    ctx.fillText(`${opts.number(stops.length)} ${L.stops}`, PAGE_W - MARGIN, y + 6);
    ctx.textAlign = "left";

    y += 30;

    if (!stops.length) {
      drawRoundedRect(ctx, MARGIN, y, CONTENT_W, 30, 10);
      ctx.fillStyle = COLORS.sand;
      ctx.fill();
      setFont(9.5, 400);
      ctx.fillStyle = COLORS.muted;
      ctx.fillText(L.empty, MARGIN + 14, y + 9);
      y += 40;
      continue;
    }

    for (const [stopIdx, stop] of stops.entries()) {
      const innerW = CONTENT_W - 56;
      const titleLines = wrapLines(stop.name || "—", innerW - 70, 11.5, 700);
      const locLines =
        stop.location && stop.location !== stop.name
          ? wrapLines(stop.location, innerW, 9.5, 400)
          : [];
      const noteLines = stop.notes ? wrapLines(stop.notes, innerW - 18, 9, 400) : [];

      const plannedStr =
        stop.cost != null && !stop.checklistItemId
          ? `${L.planned} ${opts.money(stop.cost, trip.currency)}`
          : "";
      const paidStr =
        stop.actualCost != null && !stop.checklistItemId
          ? `${L.paid} ${opts.money(stop.actualCost, trip.currency)}`
          : "";
      const costLine = [plannedStr, paidStr].filter(Boolean).join(" · ");

      const cardH =
        18 +
        (stop.time || costLine ? 16 : 0) +
        Math.max(1, titleLines.length) * 16 +
        locLines.length * 14 +
        (noteLines.length ? noteLines.length * 13 + 16 : 0) +
        8;

      await ensureSpace(cardH + 8);

      // Rounded Stop Card
      drawRoundedRect(ctx, MARGIN, y, CONTENT_W, cardH, 11);
      ctx.fillStyle = COLORS.white;
      ctx.fill();
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Numbered circle badge
      const cx = MARGIN + 22;
      const cy = y + 22;
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fillStyle = stopIdx === 0 ? COLORS.slate : COLORS.sand;
      ctx.fill();
      setFont(9, 700);
      ctx.fillStyle = stopIdx === 0 ? COLORS.sandText : COLORS.slate;
      ctx.textAlign = "center";
      ctx.fillText(String(stopIdx + 1).padStart(2, "0"), cx, cy - 5);
      ctx.textAlign = "left";

      let curY = y + 11;
      const textX = MARGIN + 42;

      if (stop.time || costLine) {
        if (stop.time) {
          setFont(9, 700);
          ctx.fillStyle = COLORS.terracotta;
          ctx.fillText(stop.time, textX, curY);
        }
        if (costLine) {
          setFont(8.5, 600);
          ctx.fillStyle = COLORS.muted;
          ctx.textAlign = "right";
          ctx.fillText(costLine, PAGE_W - MARGIN - 14, curY);
          ctx.textAlign = "left";
        }
        curY += 16;
      }

      setFont(11.5, 700);
      ctx.fillStyle = COLORS.slate;
      for (const ln of titleLines) {
        ctx.fillText(ln, textX, curY);
        curY += 16;
      }

      if (locLines.length) {
        setFont(9.5, 400);
        ctx.fillStyle = COLORS.muted;
        for (const ln of locLines) {
          ctx.fillText(ln, textX, curY);
          curY += 14;
        }
      }

      if (noteLines.length) {
        curY += 4;
        const noteBoxH = noteLines.length * 13 + 10;
        drawRoundedRect(ctx, textX, curY, innerW, noteBoxH, 7);
        ctx.fillStyle = COLORS.sand;
        ctx.fill();
        ctx.fillStyle = COLORS.terracotta;
        ctx.fillRect(textX, curY + 3, 3, noteBoxH - 6);

        setFont(9, 400);
        ctx.fillStyle = COLORS.slate;
        let ny = curY + 5;
        for (const ln of noteLines) {
          ctx.fillText(ln, textX + 10, ny);
          ny += 13;
        }
      }

      y += cardH + 8;
    }

    y += 6;
  }

  // ========================
  // PREPARATION & CHECKLIST
  // ========================
  await drawSectionHeader(L.preparation, L.preparationSub);

  const lists = Array.isArray(trip.lists) ? trip.lists : [];
  if (!checklist.length && !lists.length) {
    drawRoundedRect(ctx, MARGIN, y, CONTENT_W, 32, 10);
    ctx.fillStyle = COLORS.sand;
    ctx.fill();
    setFont(9.5, 400);
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(L.noPrep, MARGIN + 14, y + 10);
    y += 42;
  }

  for (const item of checklist) {
    const statusLabel = opts.bookingStatus ? opts.bookingStatus(item.status) : String(item.status || "");
    const pillColors = statusPillPalette(item.status);
    setFont(8.5, 700);
    const pillW = Math.max(54, ctx.measureText(statusLabel).width + 18);

    const priceStr =
      item.price == null
        ? ""
        : opts.money(item.price, item.currency || trip.currency) +
          (item.priceType === "estimate" ? ` (${L.estimate})` : "");
    const svcStr = item.serviceDate
      ? `${L.use} ${opts.date(item.serviceDate)}${item.endDate ? ` – ${opts.date(item.endDate)}` : ""}`
      : "";
    const dueStr = item.dueDate ? `${L.due} ${opts.date(item.dueDate)}` : "";
    const metaLine = [item.provider, priceStr, svcStr, dueStr].filter(Boolean).join("  ·  ");

    const titleLines = wrapLines(item.title || "—", CONTENT_W - pillW - 38, 11, 700);
    const metaLines = metaLine ? wrapLines(metaLine, CONTENT_W - 28, 9, 400) : [];
    const noteLines = item.notes ? wrapLines(item.notes, CONTENT_W - 28, 9, 400) : [];

    const cardH =
      18 +
      Math.max(1, titleLines.length) * 15 +
      metaLines.length * 13 +
      noteLines.length * 13 +
      (metaLines.length || noteLines.length ? 4 : 0);

    await ensureSpace(cardH + 7);

    drawRoundedRect(ctx, MARGIN, y, CONTENT_W, cardH, 10);
    ctx.fillStyle = COLORS.white;
    ctx.fill();
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Status pill badge top-right
    drawRoundedRect(ctx, PAGE_W - MARGIN - 12 - pillW, y + 10, pillW, 19, 9.5);
    ctx.fillStyle = pillColors.bg;
    ctx.fill();
    setFont(8.5, 700);
    ctx.fillStyle = pillColors.text;
    ctx.textAlign = "center";
    ctx.fillText(statusLabel, PAGE_W - MARGIN - 12 - pillW / 2, y + 14.5);
    ctx.textAlign = "left";

    let cy = y + 11;
    setFont(11, 700);
    ctx.fillStyle = COLORS.slate;
    for (const ln of titleLines) {
      ctx.fillText(ln, MARGIN + 14, cy);
      cy += 15;
    }

    if (metaLines.length) {
      cy += 2;
      setFont(9, 400);
      ctx.fillStyle = COLORS.muted;
      for (const ln of metaLines) {
        ctx.fillText(ln, MARGIN + 14, cy);
        cy += 13;
      }
    }

    if (noteLines.length) {
      setFont(9, 400);
      ctx.fillStyle = COLORS.slate;
      for (const ln of noteLines) {
        ctx.fillText(ln, MARGIN + 14, cy);
        cy += 13;
      }
    }

    y += cardH + 7;
  }

  // Packing & Shopping sublists
  for (const kind of ["packing", "shopping"]) {
    const items = lists.filter((it) => it.kind === kind);
    if (!items.length) continue;
    await ensureSpace(44);
    y += 6;
    setFont(11, 700);
    ctx.fillStyle = COLORS.slate;
    ctx.fillText(L[kind], MARGIN, y);
    y += 18;

    for (const it of items) {
      await ensureSpace(26);
      drawRoundedRect(ctx, MARGIN, y, CONTENT_W, 24, 8);
      ctx.fillStyle = it.done ? COLORS.emeraldBg : COLORS.sand;
      ctx.fill();

      setFont(9.5, 700);
      ctx.fillStyle = it.done ? COLORS.emeraldText : COLORS.terracotta;
      ctx.fillText(it.done ? "✓" : "○", MARGIN + 11, y + 6);

      setFont(9.5, 500);
      ctx.fillStyle = COLORS.slate;
      ctx.fillText(
        `${it.title} × ${opts.number(it.quantity ?? 1)}`,
        MARGIN + 26,
        y + 6,
        CONTENT_W - 110
      );

      setFont(8.5, 700);
      ctx.fillStyle = it.done ? COLORS.emeraldText : COLORS.muted;
      ctx.textAlign = "right";
      ctx.fillText(it.done ? L.done : L.pending, PAGE_W - MARGIN - 12, y + 7);
      ctx.textAlign = "left";

      y += 28;
    }
  }

  // ========================
  // BUDGET SUMMARY SECTION
  // ========================
  await drawSectionHeader(L.budget, L.budgetSub);

  if (trip.budget != null && trip.budget > 0) {
    await ensureSpace(46);
    drawRoundedRect(ctx, MARGIN, y, CONTENT_W, 40, 12);
    ctx.fillStyle = COLORS.slate;
    ctx.fill();
    setFont(9, 700);
    ctx.fillStyle = "rgba(253, 251, 247, 0.72)";
    ctx.fillText(L.target, MARGIN + 16, y + 14);
    setFont(14, 700);
    ctx.fillStyle = COLORS.sandText;
    ctx.textAlign = "right";
    ctx.fillText(opts.money(trip.budget, trip.currency), PAGE_W - MARGIN - 16, y + 11);
    ctx.textAlign = "left";
    y += 48;
  }

  const costEntries = Object.entries(opts.costSummary || {});
  if (!costEntries.length) {
    await ensureSpace(38);
    drawRoundedRect(ctx, MARGIN, y, CONTENT_W, 32, 10);
    ctx.fillStyle = COLORS.sand;
    ctx.fill();
    setFont(9.5, 400);
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(L.noCosts, MARGIN + 14, y + 10);
    y += 40;
  } else {
    for (const [currency, summary] of costEntries) {
      const boxH = summary.unknown ? 74 : 58;
      await ensureSpace(boxH + 8);
      drawRoundedRect(ctx, MARGIN, y, CONTENT_W, boxH, 12);
      ctx.fillStyle = COLORS.sand;
      ctx.fill();
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      setFont(11, 700);
      ctx.fillStyle = COLORS.slate;
      ctx.fillText(currency, MARGIN + 16, y + 11);

      setFont(9.5, 600);
      ctx.fillStyle = COLORS.muted;
      ctx.textAlign = "right";
      ctx.fillText(
        `${L.planned} ${opts.money(summary.planned, currency)}   ·   ${L.paid} ${opts.money(
          summary.paid,
          currency
        )}`,
        PAGE_W - MARGIN - 16,
        y + 12
      );
      ctx.textAlign = "left";

      // Paid vs Planned progress bar
      const barY = y + 34;
      const barW = CONTENT_W - 32;
      drawRoundedRect(ctx, MARGIN + 16, barY, barW, 8, 4);
      ctx.fillStyle = COLORS.border;
      ctx.fill();
      const ratio =
        summary.planned > 0 ? Math.min(1, Math.max(0, summary.paid / summary.planned)) : 0;
      if (ratio > 0) {
        drawRoundedRect(ctx, MARGIN + 16, barY, Math.max(8, barW * ratio), 8, 4);
        ctx.fillStyle = COLORS.terracotta;
        ctx.fill();
      }

      if (summary.unknown) {
        setFont(8.5, 500);
        ctx.fillStyle = COLORS.muted;
        ctx.fillText(`${L.missing}: ${opts.number(summary.unknown)}`, MARGIN + 16, y + 50);
      }

      y += boxH + 8;
    }
  }

  await finishPage();
  return encodePdfFromJpegs(pages);
}
