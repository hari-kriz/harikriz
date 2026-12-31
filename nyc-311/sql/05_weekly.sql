-- Requests opened per full Monday-to-Sunday week. Part weeks at each end are left out.
SELECT date(created_day, 'weekday 0', '-6 days') AS week_start, agency, borough, count(*) AS requests
FROM requests
WHERE created_day BETWEEN '2026-07-06' AND '2026-09-27'
GROUP BY week_start, agency, borough;
