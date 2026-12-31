-- Resolution time by agency and borough, with an 'All' level for each.
-- Open requests stay in the ranking as "longer than any closed one". Leaving them
-- out would make agencies with large backlogs look faster than they are.
-- A NULL percentile means that share of requests had not closed within 90 days.
WITH levels AS (
  SELECT agency, borough, days_to_close AS d FROM requests WHERE timing_known
  UNION ALL SELECT 'All', borough, days_to_close FROM requests WHERE timing_known
  UNION ALL SELECT agency, 'All', days_to_close FROM requests WHERE timing_known
  UNION ALL SELECT 'All', 'All', days_to_close FROM requests WHERE timing_known
),
ranked AS (
  SELECT agency, borough, CASE WHEN d <= 90 THEN d END AS d,
         row_number() OVER (PARTITION BY agency, borough ORDER BY coalesce(d, 1e9)) AS rn,
         count(*)     OVER (PARTITION BY agency, borough) AS n
  FROM levels
)
SELECT agency, borough, n AS requests,
       max(CASE WHEN rn = (n + 1) / 2       THEN d END) AS median_days,
       max(CASE WHEN rn = (n * 9 + 9) / 10  THEN d END) AS p90_days
FROM ranked
GROUP BY agency, borough
ORDER BY agency, borough;
