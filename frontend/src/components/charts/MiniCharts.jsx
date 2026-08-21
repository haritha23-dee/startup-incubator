import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const PALETTE = ['#f2a93c', '#6fbf8b', '#e2685c', '#7aa2d6', '#c68ce0', '#8b8b92']

function toLabel(key) {
  return String(key)
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

// Turns a list of records into chart-ready [{ name, value }] by counting
// how many share the same value for `key`.
export function toChartDataFromList(items, key) {
  const counts = {}
  for (const item of items || []) {
    const raw = item?.[key]
    const k = raw === undefined || raw === null || raw === '' ? 'unknown' : raw
    counts[k] = (counts[k] || 0) + 1
  }
  return Object.entries(counts).map(([k, value]) => ({ name: toLabel(k), value }))
}

export function ChartCard({ title, children }) {
  return (
    <div>
      <p className="text-xs text-muted uppercase tracking-widest mb-2">{title}</p>
      <div className="h-56">{children}</div>
    </div>
  )
}

function EmptyChart() {
  return <p className="text-sm text-muted h-full flex items-center justify-center">No data yet.</p>
}

export function DistributionPie({ data }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70} paddingAngle={2}>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
      </PieChart>
    </ResponsiveContainer>
  )
}

export function DistributionBar({ data }) {
  if (!data?.length) return <EmptyChart />
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted)' }} interval={0} angle={-20} textAnchor="end" height={50} />
        <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: 'var(--muted)' }} />
        <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', fontSize: 12 }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
