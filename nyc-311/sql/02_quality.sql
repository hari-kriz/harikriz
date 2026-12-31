-- Data quality checks. Every number here is shown on the page.
SELECT
  count(*)                                                               AS total_rows,
  count(*) - count(DISTINCT unique_key)                                  AS duplicate_keys,
  sum(status = 'Closed' AND closed_date <> '' AND closed_date < created_date) AS closed_before_opened,
  sum(status = 'Closed' AND closed_date = '')                            AS closed_without_date,
  sum(status <> 'Closed' AND closed_date <> '')                          AS close_date_but_not_closed,
  sum(borough = 'Unspecified')                                           AS borough_unspecified,
  sum(agency = 'DOB')                                                    AS dob_rows,
  sum(agency = 'DOB' AND substr(closed_date, 12) LIKE '00:00:00%')       AS dob_midnight_closes,
  max(closed_date)                                                       AS last_close
FROM raw_requests;
