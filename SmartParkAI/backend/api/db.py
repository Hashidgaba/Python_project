# ============================================================
# FILE: backend/api/db.py
# MongoDB Atlas Connection & Collections Manager
# ============================================================
import os
from pathlib import Path
import certifi
from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env", override=True)

_client = None


def get_client():
    global _client
    mongo_uri = os.getenv("MONGO_URI", "").strip()
    if not mongo_uri:
        raise ValueError("MONGO_URI is missing in backend/.env file.")

    if _client is None:
        _client = MongoClient(
            mongo_uri,
            tlsCAFile=certifi.where(),
            serverSelectionTimeoutMS=20000,
            connectTimeoutMS=20000,
            socketTimeoutMS=20000,
        )
    return _client


def get_db():
    db_name = os.getenv("MONGO_DB_NAME", "smartpark_ai").strip()
    return get_client()[db_name]


# ===== MongoDB Collections =====
def drivers_col():
    return get_db()["drivers"]


def areas_col():
    return get_db()["areas"]


def slots_col():
    return get_db()["slots"]


def bookings_col():
    return get_db()["bookings"]


def payments_col():
    return get_db()["payments"]


def settings_col():
    return get_db()["settings"]


# ===== Health Check Helper =====
def check_db_connection():
    try:
        db_name = os.getenv("MONGO_DB_NAME", "smartpark_ai").strip()
        client = get_client()
        client.admin.command("ping")
        return True, f"Connected to MongoDB Atlas ({db_name})"
    except (ConnectionFailure, ServerSelectionTimeoutError) as err:
        return False, f"MongoDB connection timeout/failed: {str(err)}"
    except Exception as err:
        return False, f"Database error: {str(err)}"