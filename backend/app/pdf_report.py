import html
import io
from datetime import datetime
from typing import List

import fitz  # PyMuPDF

from .models import PdfReportRequest, SUPPORTED_LANGUAGES


def _esc(text: str) -> str:
    return html.escape(text or "").replace("\n", "<br/>")


def generate_pdf_report(req: PdfReportRequest) -> bytes:
    """Build a structured, professional FormSense PDF summary report using PyMuPDF Story."""
    lang_info = SUPPORTED_LANGUAGES.get(req.selected_language, {"name": "English"})
    progress_pct = round((len(set(req.completed_steps)) / 6.0) * 100)

    field_rows = ""
    for idx, f in enumerate(req.fields, start=1):
        lang_block = ""
        if f.selected_language_explanation and f.selected_language_explanation != f.simple_explanation:
            lang_block = f"<div class='lang'><b>{html.escape(lang_info['name'])}:</b> {_esc(f.selected_language_explanation)}</div>"
        elif f.kannada_explanation:
            lang_block = f"<div class='lang'><b>Kannada:</b> {_esc(f.kannada_explanation)}</div>"
        field_rows += f"""
        <tr>
          <td><b>{idx}. {_esc(f.original_field)}</b><br/><span class='badge'>{_esc(f.mandatory_status.replace('_', ' ').title())}</span></td>
          <td>{_esc(f.simple_explanation)}{lang_block}<div class='note'><b>Tip:</b> {_esc(f.instructions)}</div></td>
          <td><b>Example:</b> {_esc(f.example)}<br/><br/><b>Avoid:</b> {_esc(f.common_mistakes)}</td>
        </tr>
        """

    if not field_rows:
        field_rows = "<tr><td colspan='3'>No form fields included.</td></tr>"

    missing_docs = [c.name for c in req.checklist if c.status == "missing"]
    checklist_rows = ""
    for c in req.checklist:
        checklist_rows += f"""
        <tr>
          <td><b>{_esc(c.name)}</b></td>
          <td>{_esc(c.requirement_type.title())}</td>
          <td>{_esc(c.status.title())}</td>
          <td>{_esc(c.reason_from_form)}</td>
        </tr>
        """
    if not checklist_rows:
        checklist_rows = "<tr><td colspan='4'>No explicit document checklist extracted from this form.</td></tr>"

    elig_html = ""
    if req.eligibility_summary or req.eligibility_evaluations:
        items = "".join(
            f"<li><b>{_esc(ev.criterion_name)}</b> [{_esc(ev.status.replace('_', ' ').title())}]: {_esc(ev.explanation)}</li>"
            for ev in req.eligibility_evaluations
        )
        elig_html = f"""
        <h2>Eligibility Guidance</h2>
        <p>{_esc(req.eligibility_summary or '')}</p>
        <ul>{items}</ul>
        """

    inst_items = "".join(f"<li>{_esc(inst)}</li>" for inst in req.important_instructions)
    inst_html = f"<h2>Important Instructions</h2><ul>{inst_items}</ul>" if inst_items else ""

    missing_banner = (
        f"<p class='warn'><b>Currently Missing Documents ({len(missing_docs)}):</b> {_esc(', '.join(missing_docs))}</p>"
        if missing_docs
        else "<p class='ok'>All listed checklist documents are marked available or uploaded.</p>"
    )

    story_html = f"""
    <html>
    <head>
      <style>
        body {{ font-family: sans-serif; font-size: 9.5pt; color: #0f172a; line-height: 1.4; }}
        h1 {{ color: #1e3a8a; font-size: 17pt; margin-bottom: 4pt; }}
        h2 {{ color: #4338ca; font-size: 12pt; margin-top: 14pt; margin-bottom: 6pt; border-bottom: 1pt solid #e2e8f0; padding-bottom: 3pt; }}
        .meta {{ color: #475569; font-size: 8.5pt; margin-bottom: 10pt; }}
        .summary {{ background-color: #eff6ff; padding: 8pt; border-left: 3pt solid #2563eb; margin-bottom: 10pt; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 6pt; font-size: 8.5pt; }}
        th {{ background-color: #eef2ff; color: #1e3a8a; text-align: left; padding: 5pt; border: 0.5pt solid #cbd5e1; }}
        td {{ padding: 5pt; border: 0.5pt solid #cbd5e1; vertical-align: top; }}
        .badge {{ color: #4338ca; font-size: 7.5pt; }}
        .lang {{ margin-top: 4pt; color: #1e40af; }}
        .note {{ margin-top: 4pt; color: #334155; font-size: 8pt; }}
        .warn {{ color: #b45309; background-color: #fffbeb; padding: 6pt; border: 0.5pt solid #fcd34d; }}
        .ok {{ color: #15803d; background-color: #f0fdf4; padding: 6pt; border: 0.5pt solid #86efac; }}
        .footer {{ margin-top: 14pt; font-size: 8pt; color: #64748b; border-top: 0.5pt solid #cbd5e1; padding-top: 6pt; }}
      </style>
    </head>
    <body>
      <h1>FormSense — Application Guidance Report</h1>
      <div class='meta'>
        <b>Document:</b> {_esc(req.document_name)} &nbsp;|&nbsp;
        <b>Form:</b> {_esc(req.form_title)} &nbsp;|&nbsp;
        <b>Language:</b> {html.escape(lang_info['name'])} &nbsp;|&nbsp;
        <b>Progress:</b> {progress_pct}% &nbsp;|&nbsp;
        <b>Generated:</b> {datetime.now().strftime('%Y-%m-%d %H:%M')}
      </div>
      <div class='summary'><b>Summary:</b> {_esc(req.summary or 'Field-by-field guidance prepared by FormSense.')}</div>

      <h2>Extracted Form Fields &amp; Explanations ({len(req.fields)})</h2>
      <table>
        <thead>
          <tr>
            <th style='width:24%'>Field</th>
            <th style='width:44%'>Simple &amp; Translated Explanation</th>
            <th style='width:32%'>Example &amp; Mistakes to Avoid</th>
          </tr>
        </thead>
        <tbody>{field_rows}</tbody>
      </table>

      <h2>Document Checklist &amp; Missing Items</h2>
      {missing_banner}
      <table>
        <thead>
          <tr>
            <th style='width:26%'>Document</th>
            <th style='width:14%'>Type</th>
            <th style='width:14%'>Status</th>
            <th style='width:46%'>Instruction Reference</th>
          </tr>
        </thead>
        <tbody>{checklist_rows}</tbody>
      </table>

      {elig_html}
      {inst_html}

      <div class='footer'>
        <b>Disclaimer:</b> FormSense provides guidance strictly from your uploaded form and does not guarantee scheme eligibility or submit applications automatically. Verify final deadlines and rules on official government portals.
      </div>
    </body>
    </html>
    """

    buf = io.BytesIO()
    mediabox = fitz.paper_rect("a4")
    where = mediabox + (36, 36, -36, -36)
    story = fitz.Story(html=story_html)
    writer = fitz.DocumentWriter(buf)
    more = True
    while more:
        dev = writer.begin_page(mediabox)
        more, _ = story.place(where)
        story.draw(dev, None)
        writer.end_page()
    writer.close()
    return buf.getvalue()
