-- Is a borough slow, or does it just get slower kinds of request?
-- raw_pct:      share of the borough's requests not closed within 90 days
-- expected_pct: the share it would have if each agency + complaint type performed at
--               its citywide rate, given that borough's own mix of requests
-- A gap between the two is what the mix of requests does not explain.
WITH base AS (
  SELECT agency, complaint, borough, (days_to_close IS NULL OR days_to_close > 90) AS late
  FROM requests WHERE timing_known AND borough <> 'Unspecified'
),
city AS (SELECT agency, complaint, avg(late) AS city_rate FROM base GROUP BY agency, complaint)
SELECT borough, count(*) AS requests,
       100.0 * avg(late)      AS raw_pct,
       100.0 * avg(city_rate) AS expected_pct
FROM base JOIN city USING (agency, complaint)
GROUP BY borough
ORDER BY raw_pct DESC;
