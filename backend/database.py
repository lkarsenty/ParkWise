import sqlite3
from pathlib import Path


DB_PATH = Path(__file__).with_name("parkwise.db")


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS price_reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                place_id TEXT NOT NULL,
                amount REAL NOT NULL,
                currency TEXT NOT NULL,
                price_type TEXT NOT NULL,
                note TEXT,
                observed_at TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )


def create_price_report(place_id, amount, currency, price_type, note, observed_at):
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO price_reports (
                place_id,
                amount,
                currency,
                price_type,
                note,
                observed_at
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (place_id, amount, currency, price_type, note, observed_at),
        )
        row = connection.execute(
            """
            SELECT
                id,
                place_id,
                amount,
                currency,
                price_type,
                note,
                observed_at,
                created_at
            FROM price_reports
            WHERE id = ?
            """,
            (cursor.lastrowid,),
        ).fetchone()
    return dict(row)


def get_price_report(report_id):
    with get_connection() as connection:
        row = connection.execute(
            """
            SELECT
                id,
                place_id,
                amount,
                currency,
                price_type,
                note,
                observed_at,
                created_at
            FROM price_reports
            WHERE id = ?
            """,
            (report_id,),
        ).fetchone()
    return dict(row) if row else None


def get_latest_price_reports():
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                pr.id,
                pr.place_id,
                pr.amount,
                pr.currency,
                pr.price_type,
                pr.note,
                pr.observed_at,
                pr.created_at
            FROM price_reports pr
            INNER JOIN (
                SELECT place_id, MAX(id) AS latest_id
                FROM price_reports
                GROUP BY place_id
            ) latest
                ON pr.place_id = latest.place_id
                AND pr.id = latest.latest_id
            ORDER BY pr.created_at DESC
            """
        ).fetchall()
    return {row["place_id"]: dict(row) for row in rows}


def get_price_reports_for_place(place_id):
    with get_connection() as connection:
        rows = connection.execute(
            """
            SELECT
                id,
                place_id,
                amount,
                currency,
                price_type,
                note,
                observed_at,
                created_at
            FROM price_reports
            WHERE place_id = ?
            ORDER BY created_at DESC
            """,
            (place_id,),
        ).fetchall()
    return [dict(row) for row in rows]
