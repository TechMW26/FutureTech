export async function trafficReport(db, days) {
  const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10)
  const queries = [
    'SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS sessions, COUNT(DISTINCT CASE WHEN country != \'Unknown\' THEN country END) AS countries FROM traffic_events WHERE day>=?',
    'SELECT day,COUNT(*) AS views,COUNT(DISTINCT visitor) AS sessions FROM traffic_events WHERE day>=? GROUP BY day ORDER BY day',
    'SELECT country,region,city,AVG(latitude) AS latitude,AVG(longitude) AS longitude,COUNT(*) AS views,COUNT(DISTINCT visitor) AS sessions FROM traffic_events WHERE day>=? GROUP BY country,region,city ORDER BY views DESC LIMIT 100',
    'SELECT path,COUNT(*) AS views FROM traffic_events WHERE day>=? GROUP BY path ORDER BY views DESC LIMIT 30',
    'SELECT referrer,COUNT(*) AS views FROM traffic_events WHERE day>=? GROUP BY referrer ORDER BY views DESC LIMIT 20',
    'SELECT device,COUNT(*) AS views FROM traffic_events WHERE day>=? GROUP BY device ORDER BY views DESC',
  ]
  const results = await db.batch(queries.map(sql => ({ sql, args: [since] })), 'read')
  return { days, since, until: new Date().toISOString().slice(0, 10), totals: results[0].rows[0], daily: results[1].rows, geography: results[2].rows, pages: results[3].rows, referrers: results[4].rows, devices: results[5].rows }
}
