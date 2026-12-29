UPDATE server_settings
SET value = jsonb_set(
  jsonb_set(value, '{budgets,maxSteps}', '800'::jsonb),
  '{budgets,maxTokens}',
  '120000'::jsonb
)
WHERE key = 'runner'
  AND COALESCE((value->'budgets'->>'maxSteps')::int, 0) < 800;
