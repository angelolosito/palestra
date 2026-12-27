# Scambio dati tra Palestra e Cucina (versione 1.0)

Le due app stanno sotto lo stesso indirizzo (`angelolosito.github.io`), quindi condividono il `localStorage` di Chrome sullo stesso telefono.

| Chiave | Scrive | Legge | Contenuto |
|---|---|---|---|
| `scambio_dieta` | Cucina | Palestra | `{schema_version, meals:[...]}` |
| `scambio_palestra` | Palestra | Cucina | target, giorni di allenamento, allergie, pasti mensa e conferme |

Nessuna app scrive nella chiave dell'altra.

## Pasto (`scambio_dieta.meals`)
Obbligatori: `meal_id` (univoco e stabile), `date` (AAAA-MM-GG), `slot` (colazione, pranzo, cena, spuntino), `status` (planned, eaten, skipped, modified), `kcal`, `protein_g`.
Facoltativi: `origin`, `title`, `carbs_g`, `fat_g`, `estimated`, `source`, `recipe_ref`.

## Regole
- Lo stesso `meal_id` è lo stesso pasto: non si duplica mai.
- Cucina scrive ogni volta l'intero menù del periodo. Un pasto pianificato che sparisce dal menù sparisce anche da Palestra, se non è già stato confermato.
- Una conferma fatta in Palestra vale più di un `planned` di Cucina. Palestra la rimanda in `scambio_palestra.meals`: Cucina deve applicarla cercando lo stesso `meal_id`.
- `scambio_palestra` contiene `week_start`, `daily_targets`, `training_days`, `next_week_training_days`, `training_day_adjustment_kcal`, `allergies`, `meals`, `updated_at`. Cucina lo legge all'apertura e quando torna in primo piano.
