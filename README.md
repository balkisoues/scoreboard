# Daily Scoreboard

A tiny daily games scoreboard with a surprising amount of math for deciding who is allowed to gloat.

It tracks scores for Wordle, Word500, Connections, MapTap, Huedle, Farflung, and Krillion. The leaderboard handles daily, weekly, and monthly views, while Supabase quietly keeps the actual score data. (No, the leaderboard does not accept “I would’ve scored 999.”)

## What it does

- Saves daily game results
- Generates leaderboards for Today, Week, and Month
- Awards yesterday’s winner some highly prestigious screen time
- Accepts normal score entry or pasted results for supported games
- Stores names and PIN-hashed players in PostgreSQL/Supabase
- Keeps the whole thing refreshingly lightweight

## Run it locally

You’ll need Python 3 and a Supabase project. Clone this repository, then install and run:

```bash
pip install -r requirements.txt
streamlit run app.py
```

Open the local URL Streamlit prints. It will work until you notice the Supabase config is not in it. Set up that part next.

## Supabase setup

1. Create a Supabase project.
2. Open the SQL editor and run `schema.sql`.
3. In your Supabase project settings, copy the project URL and publishable API key.
4. Put them in `config.js`:

```js
const SUPABASE_URL = "https://your-project.supabase.co";
const SUPABASE_KEY = "your-publishable-key";
```

Only use the publishable key in browser code. The schema exposes its submit and read functions through Supabase RPC, so please don’t substitute a secret key and pretend this README warned you.

## Project files

- `app.py` — Streamlit wrapper
- `index.html` — page structure
- `app.js` — score parsing, leaderboard math, and front-end behavior
- `style.css` — the good-looking part
- `config.js` — Supabase connection values
- `schema.sql` — tables, PIN hashing, score submission, and leaderboard RPC
- `requirements.txt` — Python dependencies

## The scoring system

Each game uses its own scoring logic. Lower guesses mean more points in the word games, some games use points directly, and Farflung is normalized against the best result for the day.

The weekly leaderboard uses each player’s best five of the last seven days. This is a feature, not a plot twist.

## Notes

- Player names are case-insensitive and limited to 20 characters.
- PINs must contain at least 4 characters.
- The app refreshes the leaderboard every minute.
- Supabase credentials in `config.js` are browser-visible by design; RLS and database policies should remain properly configured.
