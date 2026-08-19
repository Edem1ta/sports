from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ["facility", "customer", "date", "start_time", "end_time", "total_price", "status"]
    list_filter = ["status", "date"]
