UPDATE server_settings
SET value = jsonb_set(value, '{budgets,maxMs}', '1800000'::jsonb)
WHERE key = 'runner'
  AND COALESCE((value->'budgets'->>'maxMs')::int, 0) <= 180000;
