import { jsPDF } from 'jspdf';
import type { AiRecommendationReport, BusinessProfile, Campaign } from '../types/marketing';

function escapeCsvCell(value: string | number | boolean): string {
  let str = String(value ?? '');
  // Guard against spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCampaignsCsv(profile: BusinessProfile, campaigns: Campaign[]): void {
  const headers = [
    'Campaign Name',
    'Product',
    'Platform',
    'Status',
    'Data Source',
    'Budget (INR)',
    'Spend (INR)',
    'Reach',
    'Engagement',
    'Clicks',
    'CTR (%)',
    'Conversions',
    'Conversion Rate (%)',
    'Duration',
  ];

  const rows = campaigns.map((c) => {
    const ctr = c.reach > 0 ? ((c.clicks / c.reach) * 100).toFixed(2) : '0.00';
    const cvr = c.clicks > 0 ? ((c.conversions / c.clicks) * 100).toFixed(2) : '0.00';
    return [
      c.name,
      c.product,
      c.platform,
      c.status,
      c.isDemoData ? 'DEMO DATA' : 'USER LOGGED',
      c.budget,
      c.spend,
      c.reach,
      c.engagement,
      c.clicks,
      ctr,
      c.conversions,
      cvr,
      c.duration,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = (profile.businessName || 'marketmate').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `${safeName}-marketing-campaigns.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportMarketingReportPdf(params: {
  profile: BusinessProfile;
  campaigns: Campaign[];
  recommendation: AiRecommendationReport | null;
}): void {
  const { profile, campaigns, recommendation } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  const pageWidth = doc.internal.pageSize.getWidth();
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > 780) {
      doc.addPage();
      y = 52;
    }
  };

  // Header
  doc.setFillColor(11, 18, 38);
  doc.rect(0, 0, pageWidth, 96, 'F');
  doc.setTextColor(20, 184, 166);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('MARKETMATE AI', margin, 42);
  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Marketing Performance & Strategy Report', margin, 62);
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated: ${new Date().toLocaleString()}`, margin, 78);

  y = 124;

  // Business Profile
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. Business Profile', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const profileLines = [
    `Business: ${profile.businessName} (${profile.category})${profile.isDemoData ? ' [DEMO PROFILE]' : ''}`,
    `Location: ${profile.location}`,
    `Products/Services: ${profile.products}`,
    `Target Audience: ${profile.targetAudience}`,
    `Monthly Budget: INR ${profile.monthlyBudget.toLocaleString('en-IN')}`,
    `Preferred Platforms: ${profile.preferredPlatforms.join(', ') || 'None specified'}`,
  ];
  for (const line of profileLines) {
    const wrapped = doc.splitTextToSize(line, maxWidth);
    ensureSpace(wrapped.length * 14 + 4);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 14 + 2;
  }

  y += 12;

  // KPI Summary
  const totals = campaigns.reduce(
    (acc, c) => ({
      reach: acc.reach + c.reach,
      engagement: acc.engagement + c.engagement,
      clicks: acc.clicks + c.clicks,
      conversions: acc.conversions + c.conversions,
      spend: acc.spend + c.spend,
    }),
    { reach: 0, engagement: 0, clicks: 0, conversions: 0, spend: 0 }
  );
  const ctr = totals.reach > 0 ? ((totals.clicks / totals.reach) * 100).toFixed(2) : '0.00';
  const cvr = totals.clicks > 0 ? ((totals.conversions / totals.clicks) * 100).toFixed(2) : '0.00';
  const hasDemoCampaigns = campaigns.some((c) => c.isDemoData);

  ensureSpace(90);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `2. Campaign Performance Summary${hasDemoCampaigns ? ' (Includes DEMO DATA)' : ''}`,
    margin,
    y
  );
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const kpiSummary = `Total Campaigns: ${campaigns.length}  |  Total Reach: ${totals.reach.toLocaleString('en-IN')}  |  Engagement: ${totals.engagement.toLocaleString('en-IN')}  |  CTR: ${ctr}%  |  Conversion Rate: ${cvr}%  |  Est. Spend: INR ${totals.spend.toLocaleString('en-IN')}`;
  const kpiWrapped = doc.splitTextToSize(kpiSummary, maxWidth);
  doc.text(kpiWrapped, margin, y);
  y += kpiWrapped.length * 15 + 10;

  // Campaign list
  for (const c of campaigns) {
    ensureSpace(50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      `• ${c.name} [${c.status} · ${c.platform}${c.isDemoData ? ' · DEMO DATA' : ''}]`,
      margin,
      y
    );
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const cMetrics = `Budget: INR ${c.budget.toLocaleString('en-IN')} | Spend: INR ${c.spend.toLocaleString('en-IN')} | Reach: ${c.reach.toLocaleString('en-IN')} | Clicks: ${c.clicks.toLocaleString('en-IN')} | Conversions: ${c.conversions.toLocaleString('en-IN')}`;
    const wrapped = doc.splitTextToSize(cMetrics, maxWidth - 12);
    doc.text(wrapped, margin + 12, y);
    y += wrapped.length * 13 + 6;
  }

  if (recommendation) {
    y += 10;
    ensureSpace(80);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('3. AI Optimization Recommendations', margin, y);
    y += 16;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    const noteLines = doc.splitTextToSize(`Basis: ${recommendation.dataBasisNote}`, maxWidth);
    doc.text(noteLines, margin, y);
    y += noteLines.length * 13 + 8;

    const sections: Array<[string, string[]]> = [
      ['Performing Well', recommendation.performingWell],
      ['Needs Improvement', recommendation.needsImprovement],
      ['Budget Optimization', recommendation.budgetOptimization],
    ];

    for (const [heading, items] of sections) {
      ensureSpace(40);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(heading, margin, y);
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      for (const item of items) {
        const lines = doc.splitTextToSize(`- ${item}`, maxWidth - 10);
        ensureSpace(lines.length * 13 + 4);
        doc.text(lines, margin + 10, y);
        y += lines.length * 13 + 3;
      }
      y += 6;
    }

    ensureSpace(60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`Recommended Next Campaign: ${recommendation.nextCampaign.title}`, margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    const nextText = doc.splitTextToSize(
      `Platform: ${recommendation.nextCampaign.platform} | Est. Budget: INR ${recommendation.nextCampaign.estimatedBudget.toLocaleString('en-IN')} — ${recommendation.nextCampaign.rationale}`,
      maxWidth
    );
    doc.text(nextText, margin, y);
  }

  const safeName = (profile.businessName || 'marketmate').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeName}-marketing-report.pdf`);
}
