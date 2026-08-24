// @ts-ignore
import PDFDocument from 'pdfkit/js/pdfkit.standalone';

export interface ExportTeamData {
  id: string;
  team_name: string;
  leader_name: string;
  leader_email: string;
  final_score: number | null;
  rank: number | null;
  voided?: boolean;
  void_reason?: string | null;
  problem_title?: string;
  problem_category?: string;
  r1_score?: string | number;
  r2_score?: string | number;
  r3_score?: string | number;
  r1_status?: string;
  r2_status?: string;
  r3_status?: string;
  demo_link?: string;
  github_url?: string;
  submitted_at?: string;
  anomaly_flags?: string[];
}

export function generateSubmissionsPdfBuffer(
  teams: ExportTeamData[],
  reportTitle: string = 'Hackathon Submissions & Evaluation Report'
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40, size: 'A4', autoFirstPage: true });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));

      // --- HEADER ---
      doc
        .fillColor('#0f172a')
        .rect(0, 0, 595.28, 85)
        .fill();

      doc
        .fillColor('#38bdf8')
        .fontSize(20)
        .font('Helvetica-Bold')
        .text('DATA-ANALYTICS HACKATHON', 40, 20);

      doc
        .fillColor('#94a3b8')
        .fontSize(11)
        .font('Helvetica')
        .text(reportTitle, 40, 48);

      doc
        .fillColor('#f8fafc')
        .fontSize(9)
        .text(`Generated: ${new Date().toLocaleString()}`, 380, 25, { align: 'right' })
        .text(`Total Teams: ${teams.length}`, 380, 42, { align: 'right' });

      let y = 105;

      // SUMMARY BADGES
      doc
        .fillColor('#1e293b')
        .roundedRect(40, y, 515, 30, 6)
        .fill();

      const evaluatedCount = teams.filter(t => t.final_score !== null).length;
      const submittedCount = teams.filter(t => t.submitted_at && t.submitted_at !== 'N/A').length;

      doc
        .fillColor('#f1f5f9')
        .fontSize(9)
        .font('Helvetica-Bold')
        .text(`Active Teams: ${teams.length}`, 55, y + 10)
        .text(`Submissions Received: ${submittedCount}`, 200, y + 10)
        .text(`Evaluated: ${evaluatedCount}`, 400, y + 10);

      y += 45;

      // TEAMS LIST
      teams.forEach((t, idx) => {
        // Page overflow check
        if (y > 730) {
          doc.addPage();
          y = 40;
        }

        const isOdd = idx % 2 === 1;
        const cardBg = isOdd ? '#f8fafc' : '#ffffff';
        const cardHeight = 90;

        doc
          .fillColor(cardBg)
          .strokeColor('#e2e8f0')
          .lineWidth(1)
          .roundedRect(40, y, 515, cardHeight, 6)
          .fillAndStroke();

        // Left accent bar
        const accentColor = t.voided ? '#ef4444' : (t.final_score !== null ? '#10b981' : '#6366f1');
        doc
          .fillColor(accentColor)
          .roundedRect(40, y, 5, cardHeight, 2)
          .fill();

        // Team Rank & Name
        const rankStr = t.voided ? '[VOIDED]' : (t.rank ? `#${t.rank}` : `Team ${idx + 1}`);
        doc
          .fillColor('#0f172a')
          .fontSize(11)
          .font('Helvetica-Bold')
          .text(`${rankStr}  ${t.team_name}`, 55, y + 10, { width: 320 });

        // Final Score Badge
        const scoreStr = t.voided ? 'VOID' : (t.final_score !== null ? `${t.final_score} / 100` : 'Pending');
        doc
          .fillColor(accentColor)
          .fontSize(10)
          .font('Helvetica-Bold')
          .text(`Score: ${scoreStr}`, 420, y + 10, { width: 125, align: 'right' });

        // Leader Info
        doc
          .fillColor('#64748b')
          .fontSize(8.5)
          .font('Helvetica')
          .text(`Leader: ${t.leader_name} (${t.leader_email})`, 55, y + 26, { width: 490 });

        // Problem Statement
        doc
          .fillColor('#334155')
          .fontSize(8.5)
          .font('Helvetica-Bold')
          .text(`Problem: `, 55, y + 40, { continued: true })
          .font('Helvetica')
          .text(`${t.problem_title || 'Unassigned'} [${t.problem_category || 'General'}]`);

        // Rounds Progress
        const r1Text = `R1: ${t.r1_score ?? (t.r1_status || 'N/A')}`;
        const r2Text = `R2: ${t.r2_score ?? (t.r2_status || 'N/A')}`;
        const r3Text = `R3: ${t.r3_score ?? (t.r3_status || 'N/A')}`;
        doc
          .fillColor('#475569')
          .fontSize(8)
          .text(`${r1Text}   |   ${r2Text}   |   ${r3Text}`, 55, y + 54);

        // Links
        const githubStr = t.github_url ? `GitHub: ${t.github_url}` : 'GitHub: Not provided';
        const demoStr = t.demo_link ? `Demo: ${t.demo_link}` : 'Demo: Not provided';
        doc
          .fillColor('#0284c7')
          .fontSize(7.5)
          .text(`${githubStr}    •    ${demoStr}`, 55, y + 68, { width: 490 });

        y += cardHeight + 10;
      });

      // FOOTER
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        doc
          .fillColor('#94a3b8')
          .fontSize(8)
          .text(
            `Data-Analytics Hackathon Platform • Page ${i + 1} of ${range.count}`,
            40,
            810,
            { align: 'center', width: 515 }
          );
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}
