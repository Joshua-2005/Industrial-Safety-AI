"""
Report Generator Service — PDF reports using ReportLab.
"""
import os
from datetime import datetime
from pathlib import Path
from typing import Dict, Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether,
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

REPORTS_DIR = Path("reports")
REPORTS_DIR.mkdir(exist_ok=True)

# Brand colors
DARK_BLUE = colors.HexColor("#0f172a")
MID_BLUE = colors.HexColor("#1e3a5f")
ACCENT_BLUE = colors.HexColor("#2563eb")
ACCENT_CYAN = colors.HexColor("#06b6d4")
DANGER_RED = colors.HexColor("#dc2626")
WARN_ORANGE = colors.HexColor("#f59e0b")
SUCCESS_GREEN = colors.HexColor("#16a34a")
LIGHT_GRAY = colors.HexColor("#f1f5f9")
MID_GRAY = colors.HexColor("#94a3b8")


def _get_styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        "ReportTitle",
        parent=styles["Title"],
        fontSize=24, textColor=colors.white, alignment=TA_CENTER,
        spaceAfter=6,
    ))
    styles.add(ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontSize=11, textColor=ACCENT_CYAN, alignment=TA_CENTER,
        spaceAfter=20,
    ))
    styles.add(ParagraphStyle(
        "SectionHeader",
        parent=styles["Heading1"],
        fontSize=14, textColor=ACCENT_BLUE, spaceBefore=16, spaceAfter=8,
        borderPad=4,
    ))
    styles.add(ParagraphStyle(
        "BodyText2",
        parent=styles["Normal"],
        fontSize=10, textColor=colors.HexColor("#334155"), spaceAfter=4,
    ))
    styles.add(ParagraphStyle(
        "AlertText",
        parent=styles["Normal"],
        fontSize=10, textColor=DANGER_RED, spaceAfter=4,
    ))
    return styles


def generate_report(
    report_type: str,
    stats: Dict[str, Any],
    incidents: list,
    sensor_data: list,
) -> str:
    """Generate a PDF report and return the file path."""
    timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    filename = f"{report_type.lower()}_{timestamp}.pdf"
    filepath = REPORTS_DIR / filename

    doc = SimpleDocTemplate(
        str(filepath),
        pagesize=A4,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch,
    )
    styles = _get_styles()
    story = []

    # ── Header Banner ────────────────────────────────────────────────────────
    header_data = [[
        Paragraph("🏭 Industrial Safety Intelligence Platform", styles["ReportTitle"]),
    ]]
    header_table = Table(header_data, colWidths=[6.5 * inch])
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), DARK_BLUE),
        ("ROWBACKGROUNDS", (0, 0), (-1, -1), [DARK_BLUE]),
        ("TOPPADDING", (0, 0), (-1, -1), 16),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("ROUNDEDCORNERS", (0, 0), (-1, -1), [8, 8, 8, 8]),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 4))

    type_labels = {
        "DAILY": "Daily Safety Report",
        "WEEKLY": "Weekly Safety Report",
        "INCIDENT": "Incident Report",
        "RISK": "Risk Assessment Report",
    }
    story.append(Paragraph(
        f"{type_labels.get(report_type, report_type)} — {datetime.utcnow().strftime('%B %d, %Y at %H:%M UTC')}",
        styles["ReportSubtitle"],
    ))
    story.append(HRFlowable(width="100%", thickness=1, color=ACCENT_BLUE))
    story.append(Spacer(1, 12))

    # ── Executive Summary ─────────────────────────────────────────────────
    story.append(Paragraph("Executive Summary", styles["SectionHeader"]))
    summary_data = [
        ["Metric", "Value", "Status"],
        ["Total Incidents", str(stats.get("total_incidents", 0)), ""],
        ["Open Incidents", str(stats.get("open_incidents", 0)),
         "⚠ ACTION REQUIRED" if stats.get("open_incidents", 0) > 0 else "✓ Clear"],
        ["Critical Incidents", str(stats.get("critical_incidents", 0)),
         "🚨 CRITICAL" if stats.get("critical_incidents", 0) > 0 else "✓ None"],
        ["Average Risk Score", f"{stats.get('avg_risk_score', 0):.1f}/100", ""],
        ["Active Permits", str(stats.get("active_permits", 0)), ""],
        ["Workers On-Site", str(stats.get("total_workers", 0)), ""],
        ["Machines Operational", str(stats.get("machines_operational", 0)), ""],
        ["Overall Safety Score", f"{stats.get('safety_score', 0):.1f}%",
         "✓ Good" if stats.get("safety_score", 0) >= 80 else "⚠ Needs Attention"],
    ]
    summary_table = Table(summary_data, colWidths=[2.5 * inch, 1.5 * inch, 2.5 * inch])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), MID_BLUE),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 10),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [LIGHT_GRAY, colors.white]),
        ("FONTSIZE", (0, 1), (-1, -1), 9),
        ("ALIGN", (1, 0), (1, -1), "CENTER"),
        ("ALIGN", (2, 0), (2, -1), "CENTER"),
        ("GRID", (0, 0), (-1, -1), 0.5, MID_GRAY),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 16))

    # ── Recent Incidents ──────────────────────────────────────────────────
    if incidents:
        story.append(Paragraph("Recent Incidents", styles["SectionHeader"]))
        inc_data = [["ID", "Title", "Severity", "Status", "Zone", "Date"]]
        for inc in incidents[:15]:
            inc_data.append([
                f"#{inc.get('id', '')}",
                inc.get("title", "")[:40],
                inc.get("severity", ""),
                inc.get("status", ""),
                inc.get("zone", "N/A"),
                str(inc.get("timestamp", ""))[:10],
            ])
        inc_table = Table(inc_data, colWidths=[0.5*inch, 2.2*inch, 0.8*inch, 1*inch, 0.8*inch, 1.0*inch])
        inc_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), MID_BLUE),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [LIGHT_GRAY, colors.white]),
            ("GRID", (0, 0), (-1, -1), 0.3, MID_GRAY),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ]))
        story.append(inc_table)
        story.append(Spacer(1, 16))

    # ── Footer ────────────────────────────────────────────────────────────
    story.append(HRFlowable(width="100%", thickness=0.5, color=MID_GRAY))
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        f"Generated by Industrial Safety Intelligence Platform | {datetime.utcnow().strftime('%Y-%m-%d %H:%M UTC')} | CONFIDENTIAL",
        ParagraphStyle("Footer", parent=styles["Normal"], fontSize=7, textColor=MID_GRAY, alignment=TA_CENTER),
    ))

    doc.build(story)
    return str(filepath)
