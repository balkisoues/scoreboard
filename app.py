from pathlib import Path
import streamlit as st

st.set_page_config(page_title="Daily scoreboard", layout="wide")

here = Path(__file__).parent
read = lambda name: (here / name).read_text(encoding="utf-8")

html = read("index.html")
html = html.replace('<link rel="stylesheet" href="style.css">',
                    f"<style>{read('style.css')}</style>")
html = html.replace('<script src="config.js"></script><script src="app.js"></script>',
                    f"<script>{read('config.js')}</script><script>{read('app.js')}</script>")

st.iframe(html, height=1400)