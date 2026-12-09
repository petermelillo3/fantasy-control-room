# Parlay Pal

A betting desk for the NFL, NBA, UFC and college football that prices every leg against DraftKings.

`build.py` pulls fresh data and rewrites `index.html`. A GitHub Action (`.github/workflows/weekly.yml`) runs it every day and before each NFL slate and UFC card, then commits the result; GitHub Pages can serve `index.html`.

Run it yourself: `pip install pandas requests scipy && python build.py`, then open `index.html`.
Run it now on GitHub: Actions tab, Weekly refresh, Run workflow.

The fantasy football dashboard was removed on Dec 9, 2026. It is in the git history before that date, and `data/eddie.json` is kept.

## Parlay Pal

- `quant.py`: odds math (devig, breakeven, EV, fair price, quarter-Kelly), fitted distributions (negative binomial for counts, gamma for yards and points), isotonic calibration, and the house rules: chance = 0.6 x model + 0.4 x no-vig market, picks need an edge of +2 points against the price you can bet, edges over +8 are shrunk and flagged.
- `nfl_quant.py`: nflverse game logs, defense-vs-position, game script from the DraftKings spread and total, DraftKings prop lines from ESPN, anytime TD from implied team points, and a walk-forward backtest that picks the settings.
- `nba_quant.py`: ESPN box scores (cached in `data/nba_box.json`), the same model with back-to-backs and the injury report, DraftKings props with prices, checked against past closing prices.
- `ufc_quant.py`: Elo from every UFC fight on ESPN since 2021 plus age and reach, fitted on 2023 to 2025 and tested on 2026 against closing lines.
- `games_quant.py`: moneyline and spread picks from ESPN's FPI/BPI matchup predictor vs the DraftKings line.
- `parlays.py`: tickets for NFL primetime games and Sunday slates, tonight's NBA, and the next UFC card. Only legs that are picks go on a ticket.
- The workflow runs daily for the NBA, and before each NFL slate and UFC card. Notifications go to the ntfy topic in `NTFY_TOPIC`.
- Fitted settings are cached in `data/*_model.json` and refit when new games finish.
