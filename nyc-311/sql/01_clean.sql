-- One row per request, with a consistent definition of "closed".
-- Rules:
--   * complaint types differ only by case in places ("PLUMBING", "Plumbing"), so group on lower case
--   * a request counts as closed only when its status is Closed
--   * timing is unknown when a Closed request has no close date, or closes before it opened
-- days_to_close is NULL for requests that are still open and for unknown timing;
-- timing_known separates the two.
DROP TABLE IF EXISTS requests;
CREATE TABLE requests AS
SELECT
  unique_key,
  created_date,
  date(created_date) AS created_day,
  agency,
  lower(trim(complaint_type)) AS complaint,
  borough,
  status = 'Closed' AS is_closed,
  NOT (status = 'Closed' AND (closed_date = '' OR closed_date < created_date)) AS timing_known,
  CASE WHEN status = 'Closed' AND closed_date <> '' AND closed_date >= created_date
       THEN julianday(closed_date) - julianday(created_date) END AS days_to_close
FROM raw_requests;
CREATE INDEX ix_requests ON requests (agency, borough, complaint);
