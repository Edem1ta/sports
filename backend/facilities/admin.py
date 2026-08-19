from django.contrib import admin

from .models import Facility


@admin.register(Facility)
class FacilityAdmin(admin.ModelAdmin):
    list_display = ["name", "sport_type", "location", "price_per_hour", "owner"]
    list_filter = ["sport_type"]
