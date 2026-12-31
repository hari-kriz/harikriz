-- How quickly requests close, per agency, complaint and borough.
-- Every request had at least 90 days to close before the extract was taken,
-- so the buckets are comparable across the whole quarter.
SELECT agency, complaint, borough,
       count(*)                                          AS requests,
       count(*) FILTER (WHERE days_to_close <= 1) AS within_1d,
       count(*) FILTER (WHERE days_to_close > 1  AND days_to_close <= 7) AS d1_to_7,
       count(*) FILTER (WHERE days_to_close > 7  AND days_to_close <= 30) AS d7_to_30,
       count(*) FILTER (WHERE days_to_close > 30 AND days_to_close <= 90) AS d30_to_90,
       count(*) FILTER (WHERE days_to_close IS NULL OR days_to_close > 90) AS over_90
FROM requests
WHERE timing_known
GROUP BY agency, complaint, borough;
