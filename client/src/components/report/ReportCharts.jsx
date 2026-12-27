/**
 * UNCOVER - Data-Backed Report Charts & Evidence Network
 * Uses Recharts exclusively for genuine backend counts and scores.
 */

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const STATUS_COLORS = {
  Supported: '#5CE0A0',
  'Partially supported': '#F7C948',
  Contradicted: '#FF7566',
  'Insufficient evidence': '#9D8CFF'
};

export default function ReportCharts({ report }) {
  const claims = report?.claims || [];
  const sources = report?.sources || [];

  const distributionData = [
    { name: 'Supported', count: claims.filter((c) => c.status === 'VERIFIED').length },
    { name: 'Partially supported', count: claims.filter((c) => c.status === 'PARTIALLY_VERIFIED').length },
    { name: 'Contradicted', count: claims.filter((c) => c.status === 'DISPUTED').length },
    { name: 'Insufficient evidence', count: claims.filter((c) => c.status === 'UNVERIFIED').length }
  ].filter((d) => d.count > 0);

  const sourceChartData = sources
    .filter((s) => typeof s.authorityScore === 'number')
    .slice(0, 6)
    .map((s) => ({
      name: (s.publisher || s.title || 'Source').slice(0, 18),
      score: Math.round(s.authorityScore * 100)
    }));

  if (distributionData.length === 0 && sourceChartData.length === 0) {
    return null;
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
      {distributionData.length > 0 && (
        <div className="cosmic-card" style={{ padding: 22 }}>
          <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--accent-lime)', marginBottom: 6 }}>
            CLAIM VERIFICATION BREAKDOWN
          </div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: 14 }}>Claim Status Distribution</h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributionData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {distributionData.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#6C9BFF'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: '#0C1222',
                    border: '1px solid rgba(197,206,224,0.25)',
                    borderRadius: 8,
                    color: '#F4F6FB',
                    fontSize: '0.82rem'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 8 }}>
            {distributionData.map((d) => (
              <span key={d.name} className="mono" style={{ fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: STATUS_COLORS[d.name] }} />
                {d.name}: {d.count}
              </span>
            ))}
          </div>
        </div>
      )}

      {sourceChartData.length > 0 && (
        <div className="cosmic-card" style={{ padding: 22 }}>
          <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--accent-blue)', marginBottom: 6 }}>
            RETRIEVED SOURCE RELEVANCE
          </div>
          <h3 style={{ fontSize: '1.05rem', marginBottom: 14 }}>Source Relevance Scores (%)</h3>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <XAxis type="number" domain={[0, 100]} stroke="#8492B0" fontSize={11} />
                <YAxis type="category" dataKey="name" width={110} stroke="#C5CEE0" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: '#0C1222',
                    border: '1px solid rgba(197,206,224,0.25)',
                    borderRadius: 8,
                    color: '#F4F6FB',
                    fontSize: '0.82rem'
                  }}
                />
                <Bar dataKey="score" fill="#6C9BFF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
