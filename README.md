# Fantasy Control Room

One dashboard for four fantasy football teams, plus Parlay Pal: a small betting desk for the NFL, NBA and UFC that prices every leg against DraftKings.

`build.py` pulls fresh data and rewrites `index.html`. A GitHub Action (`.github/workflows/weekly.yml`) runs it every Tuesday and Wednesday morning and commits the result; GitHub Pages serves `index.html`.

- **Sleeper teams** (Melillo Redraft, Melillo Dynasty, DPhi Dynasty): rosters, weekly lineups, points and the transaction log come from the public Sleeper API. No login needed.
- **NFL stats:** nflverse. **NFL schedule and college box scores:** ESPN's public scoreboard data.
- **Eddie Pineiro (ESPN):** edit `data/eddie.json` by hand. Same shape as the other teams: `weeks -> week number -> {s: starters, b: bench}`.
- If one source fails, the last good copy in `data/cache_*.json` is used.

Run it yourself: `pip install pandas requests && python build.py`, then open `index.html`.
Run it now on GitHub: Actions tab, Weekly refresh, Run workflow.

## Parlay Pal

- `quant.py`: odds math (devig, breakeven, EV, fair price, quarter-Kelly), fitted distributions (negative binomial for counts, gamma for yards and points), isotonic calibration, and the house rules: chance = 0.6 x model + 0.4 x no-vig market, picks need an edge of +2 points against the price you can bet, edges over +8 are shrunk and flagged.
- `nfl_quant.py`: nflverse game logs, defense-vs-position, game script from the DraftKings spread and total, DraftKings prop lines from ESPN, anytime TD from implied team points, and a walk-forward backtest that picks the settings.
- `nba_quant.py`: ESPN box scores (cached in `data/nba_box.json`), the same model with back-to-backs and the injury report, DraftKings props with prices, checked against past closing prices.
- `ufc_quant.py`: Elo from every UFC fight on ESPN since 2021 plus age and reach, fitted on 2023 to 2025 and tested on 2026 against closing lines.
- `games_quant.py`: moneyline and spread picks from ESPN's FPI/BPI matchup predictor vs the DraftKings line.
- `parlays.py`: tickets for NFL primetime games and Sunday slates, tonight's NBA, and the next UFC card. Only legs that are picks go on a ticket.
- The workflow runs daily for the NBA, and before each NFL slate and UFC card. Notifications go to the ntfy topic in `NTFY_TOPIC`.
- Fitted settings are cached in `data/*_model.json` and refit when new games finish.
