# ============================================================
# FILE: backend/api/seed_data.py
# Auto-Seeder for MongoDB Atlas (Exact Sync with Driver & Admin)
# ============================================================
from datetime import datetime, timezone
from .auth_utils import hash_password
from .db import (
    areas_col,
    bookings_col,
    drivers_col,
    payments_col,
    settings_col,
    slots_col,
)


def ensure_seeded():
    """Seeds MongoDB Atlas with the exact 5 Karachi parking areas used by Driver & Admin."""
    # Migrate old 4-zone seed if present so Driver & Admin area names match 100%
    if areas_col().find_one({"id": "area_dolmen"}):
        areas_col().delete_many({})
        slots_col().delete_many({})
        bookings_col().delete_many({})
        payments_col().delete_many({})

    if areas_col().count_documents({}) > 0:
        return

    now = datetime.now(timezone.utc)

    # 1. Seed Users (Admin + Driver) if not present
    if drivers_col().count_documents({}) == 0:
        drivers_col().insert_many(
            [
                {
                    "id": "usr_admin_01",
                    "name": "Hashid Rasheed (Admin)",
                    "email": "admin@smartpark.pk",
                    "phone": "+92 300 1234567",
                    "vehicle_plate": "KHI-001",
                    "vehicle_type": "CAR",
                    "password": hash_password("admin123"),
                    "role": "admin",
                    "wallet_balance": 5000,
                    "created_at": now.isoformat(),
                },
                {
                    "id": "usr_driver_01",
                    "name": "Ali Raza",
                    "email": "driver@smartpark.pk",
                    "phone": "+92 321 9876543",
                    "vehicle_plate": "BKA-408",
                    "vehicle_type": "CAR",
                    "password": hash_password("driver123"),
                    "role": "driver",
                    "wallet_balance": 2500,
                    "created_at": now.isoformat(),
                },
            ]
        )

    # 2. Seed Exact 5 Karachi Areas matching Driver Panel (mockAreas.js)
    areas = [
        {
            "id": "saddar",
            "name": "Saddar Parking Plaza",
            "address": "M.A. Jinnah Road, Saddar, Karachi",
            "lat": 24.8607,
            "lng": 67.0104,
            "hourly_rate": 100,
            "total_slots": 50,
            "features": ["CCTV 24/7", "Covered Plaza", "ANPR Gate"],
            "status": "active",
        },
        {
            "id": "gulshan",
            "name": "Gulshan Civic Center",
            "address": "University Road, Gulshan-e-Iqbal, Karachi",
            "lat": 24.9180,
            "lng": 67.0971,
            "hourly_rate": 100,
            "total_slots": 30,
            "features": ["24/7 Guard", "EV Charging", "CCTV"],
            "status": "active",
        },
        {
            "id": "dolmen",
            "name": "Dolmen Mall Clifton",
            "address": "Marine Promenade, Block 4 Clifton, Karachi",
            "lat": 24.8019,
            "lng": 67.0298,
            "hourly_rate": 100,
            "total_slots": 40,
            "features": ["Covered Basement", "EV Fast Charge", "CCTV 24/7"],
            "status": "active",
        },
        {
            "id": "nazimabad",
            "name": "North Nazimabad",
            "address": "Shahrah-e-Sher Shah Suri, Block H, Karachi",
            "lat": 24.9416,
            "lng": 67.0394,
            "hourly_rate": 100,
            "total_slots": 45,
            "features": ["Quick Exit", "CCTV", "24/7 Security"],
            "status": "active",
        },
        {
            "id": "fbarea",
            "name": "FB Area Block 6",
            "address": "Main Rashid Minhas Road, Federal B Area, Karachi",
            "lat": 24.9324,
            "lng": 67.0873,
            "hourly_rate": 100,
            "total_slots": 35,
            "features": ["Covered Roof", "ANPR Gate", "CCTV"],
            "status": "active",
        },
    ]
    areas_col().insert_many(areas)

    # 3. Seed Exact Slots matching generateSlots() in Driver Panel
    slot_docs = []
    for seed_idx, area in enumerate(areas):
        count = area["total_slots"]
        for idx in range(count):
            num = idx + 1
            n = (num * 7 + seed_idx * 5) % 10
            st = "occupied" if n < 3 else ("reserved" if n == 3 else "available")

            slot_type = "CAR"
            if num % 10 == 0:
                slot_type = "EV"
            elif num % 13 == 0:
                slot_type = "DISABLED"
            elif num % 9 == 0:
                slot_type = "BIKE"

            slot_docs.append(
                {
                    "id": f"{area['id']}-{num}",
                    "area_id": area["id"],
                    "area_name": area["name"],
                    "slot_number": num,
                    "row": idx // 5 + 1,
                    "col": idx % 5 + 1,
                    "type": slot_type,
                    "status": st,
                    "hourly_rate": area["hourly_rate"],
                    "sensor_health": "online",
                }
            )
    slots_col().insert_many(slot_docs)

    # 4. Seed System Settings
    if settings_col().count_documents({"id": "global_settings"}) == 0:
        settings_col().insert_one(
            {
                "id": "global_settings",
                "ratePerHour": 100,
                "grace_period_mins": 1,
                "surge_pricing_enabled": True,
                "surge_threshold_pct": 80,
                "surge_multiplier": 1.25,
                "ai_auto_assign": True,
                "currency": "PKR",
            }
        )