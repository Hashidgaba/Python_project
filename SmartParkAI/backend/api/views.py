# ============================================================
# FILE: backend/api/views.py
# Complete REST API Endpoints for SmartPark AI (Driver & Admin)
# ============================================================
import uuid
from datetime import datetime, timedelta, timezone
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .ai_engine import (
    find_optimal_slot_astar,
    get_ml_models,
    predict_area_occupancy,
)
from .auth_utils import (
    generate_token,
    get_request_user,
    hash_password,
    verify_password,
)
from .db import (
    areas_col,
    bookings_col,
    check_db_connection,
    drivers_col,
    payments_col,
    settings_col,
    slots_col,
)
from .seed_data import ensure_seeded


def _clean(doc):
    if not doc:
        return None
    item = dict(doc)
    item.pop("_id", None)
    return item


def _clean_list(cursor):
    return [_clean(d) for d in cursor]


def _enrich_area(area_doc):
    area = _clean(area_doc)
    area_slots = _clean_list(slots_col().find({"area_id": area["id"]}))
    total = len(area_slots) or area.get("total_slots", 0)
    available = sum(1 for s in area_slots if s.get("status") == "available")
    occupied = sum(1 for s in area_slots if s.get("status") == "occupied")
    reserved = sum(1 for s in area_slots if s.get("status") == "reserved")
    occ_pct = round(((occupied + reserved) / total) * 100, 1) if total > 0 else 0.0

    area["total_slots"] = total
    area["available_slots"] = available
    area["occupied_slots"] = occupied
    area["reserved_slots"] = reserved
    area["occupancy_pct"] = occ_pct
    area["slots"] = area_slots
    return area


# ============================================================
# 1. HEALTH CHECK & AUTO-SEED TRIGGER
# ============================================================
@api_view(["GET"])
def health_check(request):
    connected, detail = check_db_connection()
    if connected:
        ensure_seeded()
        return Response(
            {
                "status": "ok",
                "mongodb": "connected",
                "detail": detail,
                "counts": {
                    "areas": areas_col().count_documents({}),
                    "slots": slots_col().count_documents({}),
                    "users": drivers_col().count_documents({}),
                    "bookings": bookings_col().count_documents({}),
                },
            },
            status=status.HTTP_200_OK,
        )
    return Response(
        {"status": "error", "mongodb": "disconnected", "detail": detail},
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


# ============================================================
# 2. AUTHENTICATION (Register, Login, Profile)
# ============================================================
@api_view(["POST"])
def auth_register(request):
    ensure_seeded()
    data = request.data
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    phone = (data.get("phone") or "+92 300 0000000").strip()
    vehicle_plate = (data.get("vehicle_plate") or "KHI-2026").strip().upper()
    vehicle_type = (data.get("vehicle_type") or "CAR").strip().upper()

    if not name or not email or not password:
        return Response(
            {"detail": "Name, email, and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if drivers_col().find_one({"email": email}):
        return Response(
            {"detail": "An account with this email already exists."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user_doc = {
        "id": f"usr_{uuid.uuid4().hex[:8]}",
        "name": name,
        "email": email,
        "phone": phone,
        "vehicle_plate": vehicle_plate,
        "vehicle_type": vehicle_type,
        "password": hash_password(password),
        "role": "driver",
        "wallet_balance": 3000,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    drivers_col().insert_one(user_doc)

    safe_user = _clean(user_doc)
    safe_user.pop("password", None)
    token = generate_token(safe_user)

    return Response(
        {"message": "Registration successful", "token": token, "user": safe_user},
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
def auth_login(request):
    ensure_seeded()
    data = request.data
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return Response(
            {"detail": "Email and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user_doc = drivers_col().find_one({"email": email})
    if not user_doc or not verify_password(password, user_doc.get("password", "")):
        return Response(
            {"detail": "Invalid email or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    safe_user = _clean(user_doc)
    safe_user.pop("password", None)
    token = generate_token(safe_user)

    return Response(
        {"message": "Login successful", "token": token, "user": safe_user},
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def auth_me(request):
    ensure_seeded()
    payload = get_request_user(request)
    if not payload:
        return Response(
            {"detail": "Invalid or missing token."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    user_doc = drivers_col().find_one({"id": payload.get("user_id")})
    if not user_doc:
        return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

    safe_user = _clean(user_doc)
    safe_user.pop("password", None)
    return Response({"user": safe_user}, status=status.HTTP_200_OK)


# ============================================================
# 3. PARKING AREAS & SLOTS
# ============================================================
@api_view(["GET"])
def list_areas(request):
    ensure_seeded()
    areas = list(areas_col().find({}))
    enriched = [_enrich_area(a) for a in areas]
    return Response({"areas": enriched, "count": len(enriched)}, status=status.HTTP_200_OK)


@api_view(["GET"])
def area_detail(request, area_id):
    ensure_seeded()
    area_doc = areas_col().find_one({"id": area_id})
    if not area_doc:
        return Response({"detail": "Parking area not found."}, status=status.HTTP_404_NOT_FOUND)

    enriched = _enrich_area(area_doc)
    forecast = predict_area_occupancy(area_id, enriched["occupancy_pct"], hours_ahead=6)
    enriched["ai_forecast"] = forecast
    return Response(enriched, status=status.HTTP_200_OK)


@api_view(["GET"])
def list_slots(request):
    ensure_seeded()
    query = {}
    area_id = request.query_params.get("area_id")
    slot_status = request.query_params.get("status")
    if area_id:
        query["area_id"] = area_id
    if slot_status:
        query["status"] = slot_status

    slots = _clean_list(slots_col().find(query))
    return Response({"slots": slots, "count": len(slots)}, status=status.HTTP_200_OK)


# ============================================================
# 4. BOOKINGS & PAYMENTS (Exact Pro-Rata Amount Support)
# ============================================================
@api_view(["GET", "POST"])
def bookings_view(request):
    ensure_seeded()

    if request.method == "GET":
        user = get_request_user(request)
        query = {}
        user_id = request.query_params.get("user_id")
        if user_id:
            query["user_id"] = user_id
        elif user and user.get("role") == "driver":
            query["user_id"] = user.get("user_id")

        items = _clean_list(bookings_col().find(query))
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return Response({"bookings": items, "count": len(items)}, status=status.HTTP_200_OK)

    # POST -> Create reservation or completed booking
    data = request.data
    user = get_request_user(request)
    area_id = data.get("area_id")
    slot_id = data.get("slot_id")
    booking_status = (data.get("status") or "reserved").lower()
    duration_hours = max(1, int(data.get("duration_hours") or 1))
    minutes = int(data.get("minutes") or (duration_hours * 60))
    payment_method = data.get("payment_method") or "PENDING"
    vehicle_plate = (data.get("vehicle_plate") or (user.get("vehicle_plate") if user else "KHI-404")).upper()
    vehicle_type = (data.get("vehicle_type") or "CAR").upper()
    driver_name = data.get("driver_name") or (user.get("name") if user else "Guest Driver")
    user_id = data.get("user_id") or (user.get("user_id") if user else "usr_driver_01")

    area = areas_col().find_one({"id": area_id}) if area_id else areas_col().find_one({})
    if not area:
        return Response({"detail": "Parking area not found."}, status=status.HTTP_404_NOT_FOUND)

    slot = None
    if slot_id:
        slot = slots_col().find_one({"id": slot_id})
    if not slot:
        area_slots = _clean_list(slots_col().find({"area_id": area["id"]}))
        rec = find_optimal_slot_astar(area_slots, preferred_type=vehicle_type)
        if not rec:
            return Response(
                {"detail": "No available slots in this parking zone."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        slot = rec["slot"]

    # On reservation, amount starts at 0 until driver exits and pays exact pro-rata bill
    if "amount" in data and data.get("amount") is not None:
        total_amount = round(float(data.get("amount")), 2)
    elif booking_status == "completed":
        hourly_rate = float(slot.get("hourly_rate") or area.get("hourly_rate", 100))
        total_amount = round(hourly_rate * duration_hours, 2)
    else:
        total_amount = 0.0

    now = datetime.now(timezone.utc)
    booking_id = f"BK-{uuid.uuid4().hex[:6].upper()}"

    booking_doc = {
        "id": booking_id,
        "user_id": user_id,
        "driver_name": driver_name,
        "vehicle_plate": vehicle_plate,
        "vehicle_type": vehicle_type,
        "area_id": area["id"],
        "area_name": area["name"],
        "slot_id": slot["id"],
        "slot_number": slot["slot_number"],
        "duration_hours": duration_hours,
        "minutes": minutes,
        "amount": total_amount,
        "status": booking_status,
        "payment_method": payment_method,
        "qr_code": f"SMARTPARK:{booking_id}:{slot['slot_number']}:{vehicle_plate}",
        "created_at": now.isoformat(),
        "expires_at": (now + timedelta(hours=duration_hours)).isoformat(),
    }
    bookings_col().insert_one(booking_doc)

    # Update slot status accordingly
    if booking_status == "completed":
        slots_col().update_one({"id": slot["id"]}, {"$set": {"status": "available", "vehicle_plate": ""}})
    elif booking_status == "active":
        slots_col().update_one({"id": slot["id"]}, {"$set": {"status": "occupied", "vehicle_plate": vehicle_plate}})
    else:
        slots_col().update_one({"id": slot["id"]}, {"$set": {"status": "reserved", "vehicle_plate": vehicle_plate}})

    # Only create payment record when actual amount > 0 is paid
    if booking_status == "completed" and total_amount > 0:
        txn_id = data.get("txn_id") or f"PAY-{uuid.uuid4().hex[:6].upper()}"
        payments_col().insert_one(
            {
                "id": txn_id,
                "booking_id": booking_id,
                "user_id": user_id,
                "driver_name": driver_name,
                "amount": total_amount,
                "method": payment_method,
                "status": "paid",
                "created_at": now.isoformat(),
            }
        )

    return Response(
        {"message": "Booking recorded successfully!", "booking": _clean(booking_doc)},
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST", "PATCH"])
def booking_action(request, booking_id):
    ensure_seeded()
    booking = bookings_col().find_one({"id": booking_id})
    if not booking:
        return Response({"detail": "Booking not found."}, status=status.HTTP_404_NOT_FOUND)

    data = request.data
    new_status = (data.get("status") or "cancelled").lower()
    updates = {"status": new_status}

    if "amount" in data and data.get("amount") is not None:
        updates["amount"] = round(float(data.get("amount")), 2)
    if "payment_method" in data:
        updates["payment_method"] = data.get("payment_method")
    if "minutes" in data:
        updates["minutes"] = int(data.get("minutes"))

    bookings_col().update_one({"id": booking_id}, {"$set": updates})
    updated = _clean(bookings_col().find_one({"id": booking_id}))

    # Sync slot state
    if new_status == "active":
        slots_col().update_one(
            {"id": booking["slot_id"]},
            {"$set": {"status": "occupied", "vehicle_plate": booking.get("vehicle_plate", "")}},
        )
    elif new_status in ("cancelled", "completed"):
        slots_col().update_one(
            {"id": booking["slot_id"]},
            {"$set": {"status": "available", "vehicle_plate": ""}},
        )

    # Record exact pro-rata payment in MongoDB Atlas on completion
    paid_amount = round(float(updated.get("amount") or 0), 2)
    if new_status == "completed" and paid_amount > 0:
        txn_id = data.get("txn_id") or f"PAY-{uuid.uuid4().hex[:6].upper()}"
        payments_col().update_one(
            {"booking_id": booking_id},
            {
                "$set": {
                    "id": txn_id,
                    "booking_id": booking_id,
                    "user_id": updated.get("user_id", "usr_driver_01"),
                    "driver_name": updated.get("driver_name", "Driver"),
                    "amount": paid_amount,
                    "method": updated.get("payment_method", "CARD"),
                    "status": "paid",
                    "created_at": datetime.now(timezone.utc).isoformat(),
                }
            },
            upsert=True,
        )

    return Response(
        {"message": f"Booking marked as {new_status}.", "booking": updated},
        status=status.HTTP_200_OK,
    )


# ============================================================
# 5. AI & ML ENGINE ENDPOINTS
# ============================================================
@api_view(["GET", "POST"])
def ai_recommend_slot(request):
    ensure_seeded()
    data = request.data if request.method == "POST" else request.query_params
    area_id = data.get("area_id")
    preferred_type = data.get("preferred_type", "CAR")

    area = areas_col().find_one({"id": area_id}) if area_id else areas_col().find_one({})
    if not area:
        return Response({"detail": "Parking area not found."}, status=status.HTTP_404_NOT_FOUND)

    area_slots = _clean_list(slots_col().find({"area_id": area["id"]}))
    recommendation = find_optimal_slot_astar(area_slots, preferred_type=preferred_type)

    if not recommendation:
        return Response(
            {"detail": "No available slots in this zone right now."},
            status=status.HTTP_404_NOT_FOUND,
        )

    return Response(
        {
            "area_id": area["id"],
            "area_name": area["name"],
            "recommendation": recommendation,
        },
        status=status.HTTP_200_OK,
    )


@api_view(["GET"])
def ai_predict(request):
    ensure_seeded()
    area_id = request.query_params.get("area_id")
    area = areas_col().find_one({"id": area_id}) if area_id else areas_col().find_one({})
    if not area:
        return Response({"detail": "Area not found."}, status=status.HTTP_404_NOT_FOUND)

    enriched = _enrich_area(area)
    prediction = predict_area_occupancy(area["id"], enriched["occupancy_pct"], hours_ahead=6)
    prediction["area_name"] = area["name"]
    return Response(prediction, status=status.HTTP_200_OK)


@api_view(["GET"])
def ai_benchmarks(request):
    models = get_ml_models()
    return Response({"benchmarks": models["benchmarks"]}, status=status.HTTP_200_OK)


# ============================================================
# 6. ADMIN DASHBOARD, AREA/SLOT MANAGEMENT & SETTINGS
# ============================================================
@api_view(["GET"])
def admin_overview(request):
    ensure_seeded()
    areas = [_enrich_area(a) for a in areas_col().find({})]
    all_bookings = _clean_list(bookings_col().find({}))
    all_bookings.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    all_payments = _clean_list(payments_col().find({}))
    all_payments.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    total_slots = sum(a["total_slots"] for a in areas)
    available_slots = sum(a["available_slots"] for a in areas)
    occupied_slots = sum(a["occupied_slots"] + a["reserved_slots"] for a in areas)
    occupancy_rate = round((occupied_slots / total_slots) * 100, 1) if total_slots > 0 else 0.0
    total_revenue = round(sum(float(p.get("amount", 0)) for p in all_payments), 2)
    active_bookings = sum(1 for b in all_bookings if b.get("status") in ("active", "reserved"))

    return Response(
        {
            "kpis": {
                "total_revenue": total_revenue,
                "active_bookings": active_bookings,
                "total_slots": total_slots,
                "available_slots": available_slots,
                "occupied_slots": occupied_slots,
                "occupancy_rate": occupancy_rate,
                "total_drivers": drivers_col().count_documents({"role": "driver"}),
            },
            "areas": areas,
            "recent_bookings": all_bookings[:20],
            "payments": all_payments[:20],
            "ml_benchmarks": get_ml_models()["benchmarks"],
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
def admin_create_area(request):
    ensure_seeded()
    data = request.data
    name = (data.get("name") or "").strip()
    address = (data.get("address") or "Karachi, Pakistan").strip()
    hourly_rate = int(data.get("hourly_rate") or 100)
    total_slots = max(5, min(120, int(data.get("total_slots") or 20)))

    if not name:
        return Response({"detail": "Area name is required."}, status=status.HTTP_400_BAD_REQUEST)

    area_id = f"area_{uuid.uuid4().hex[:6]}"
    area_doc = {
        "id": area_id,
        "name": name,
        "address": address,
        "lat": float(data.get("lat") or 24.8607),
        "lng": float(data.get("lng") or 67.0011),
        "hourly_rate": hourly_rate,
        "total_slots": total_slots,
        "features": data.get("features") or ["CCTV 24/7", "ANPR Gate"],
        "status": "active",
    }
    areas_col().insert_one(area_doc)

    slot_docs = []
    for idx in range(total_slots):
        num = idx + 1
        slot_type = "EV" if num % 10 == 0 else ("DISABLED" if num % 13 == 0 else ("BIKE" if num % 9 == 0 else "CAR"))
        slot_docs.append(
            {
                "id": f"{area_id}-{num}",
                "area_id": area_id,
                "area_name": name,
                "slot_number": num,
                "row": idx // 5 + 1,
                "col": idx % 5 + 1,
                "type": slot_type,
                "status": "available",
                "hourly_rate": hourly_rate,
                "sensor_health": "online",
            }
        )
    slots_col().insert_many(slot_docs)

    return Response(
        {"message": "Parking zone created.", "area": _enrich_area(area_doc)},
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH", "DELETE"])
def admin_manage_slot(request, slot_id):
    ensure_seeded()
    slot = slots_col().find_one({"id": slot_id})
    if not slot:
        return Response({"detail": "Slot not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "DELETE":
        slots_col().delete_one({"id": slot_id})
        return Response({"message": "Slot deleted."}, status=status.HTTP_200_OK)

    updates = {}
    if "status" in request.data:
        updates["status"] = request.data["status"]
    if "type" in request.data:
        updates["type"] = str(request.data["type"]).upper()
    if "hourly_rate" in request.data:
        updates["hourly_rate"] = float(request.data["hourly_rate"])

    if updates:
        slots_col().update_one({"id": slot_id}, {"$set": updates})

    updated = _clean(slots_col().find_one({"id": slot_id}))
    return Response({"message": "Slot updated.", "slot": updated}, status=status.HTTP_200_OK)


@api_view(["GET", "POST", "PATCH"])
def admin_settings(request):
    ensure_seeded()
    if request.method == "GET":
        doc = _clean(settings_col().find_one({"id": "global_settings"})) or {}
        return Response({"settings": doc}, status=status.HTTP_200_OK)

    updates = dict(request.data)
    updates.pop("id", None)
    updates.pop("_id", None)
    settings_col().update_one(
        {"id": "global_settings"},
        {"$set": updates},
        upsert=True,
    )
    doc = _clean(settings_col().find_one({"id": "global_settings"}))
    return Response({"message": "Settings saved.", "settings": doc}, status=status.HTTP_200_OK)