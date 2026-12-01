import sqlite3
from pathlib import Path

# Root Directory
BASE_DIR = Path(__file__).resolve().parent

# Database Directory
DB_DIR = BASE_DIR/"database"

# Actual Database file
DB_PATH = DB_DIR/"smartstore.db"

def get_connection():

    # Create database folder if it doesn't exist
    DB_DIR.mkdir(parents=True, exist_ok=True)

    # Establish SQLite connection
    conn = sqlite3.connect(DB_PATH)

    # Enable foreign key constraints
    conn.execute("PRAGMA foreign_keys = ON")

    # Return rows as dictionary-like objects
    conn.row_factory = sqlite3.Row

    return conn


