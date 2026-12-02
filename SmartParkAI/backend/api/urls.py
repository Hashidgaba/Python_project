# ============================================================
# FILE: backend/api/urls.py
# URL Routing for SmartPark AI REST APIs
# ============================================================
from django.urls import path
from . import views

urlpatterns = [
    # Health & Auto-Seeder
    path("health/", views.health_check, name="health_check"),

    # Authentication
    path("auth/register/", views.auth_register, name="auth_register"),
    path("auth/login/", views.auth_login, name="auth_login"),
    path("auth/me/", views.auth_me, name="auth_me"),

    # Parking Areas & Slots
    path("areas/", views.list_areas, name="list_areas"),
    path("areas/<str:area_id>/", views.area_detail, name="area_detail"),
    path("slots/", views.list_slots, name="list_slots"),

    # Bookings & Payments
    path("bookings/", views.bookings_view, name="bookings_view"),
    path("bookings/<str:booking_id>/", views.booking_action, name="booking_action"),
    path("bookings/<str:booking_id>/cancel/", views.booking_action, name="booking_cancel"),

    # AI Pathfinding & ML Forecasting
    path("ai/recommend/", views.ai_recommend_slot, name="ai_recommend_slot"),
    path("ai/predict/", views.ai_predict, name="ai_predict"),
    path("ai/benchmarks/", views.ai_benchmarks, name="ai_benchmarks"),

    # Admin Operations
    path("admin/overview/", views.admin_overview, name="admin_overview"),
    path("admin/areas/", views.admin_create_area, name="admin_create_area"),
    path("admin/slots/<str:slot_id>/", views.admin_manage_slot, name="admin_manage_slot"),
    path("admin/settings/", views.admin_settings, name="admin_settings"),
]