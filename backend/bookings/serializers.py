from datetime import datetime, timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from .models import Booking


class BookingSerializer(serializers.ModelSerializer):
    """Create/list bookings. Requests send facility, date, start_time, end_time.

    The API computes total_price = hours * facility.price_per_hour and
    rejects any time range that overlaps an existing non-cancelled booking.
    """

    facility_name = serializers.CharField(source="facility.name", read_only=True)
    facility_sport = serializers.CharField(source="facility.sport_type", read_only=True)
    facility_location = serializers.CharField(source="facility.location", read_only=True)
    facility_image_url = serializers.URLField(source="facility.image_url", read_only=True)
    customer_name = serializers.CharField(source="customer.username", read_only=True)
    total_price = serializers.DecimalField(
        max_digits=8, decimal_places=2, read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "customer",
            "customer_name",
            "facility",
            "facility_name",
            "facility_sport",
            "facility_location",
            "facility_image_url",
            "date",
            "start_time",
            "end_time",
            "total_price",
            "status",
            "created_at",
        ]
        read_only_fields = ["customer", "status", "total_price"]
        extra_kwargs = {
            "start_time": {"help_text": "Format HH:MM, e.g. 09:00"},
            "end_time": {"help_text": "Format HH:MM, e.g. 10:00"},
        }

    def validate(self, attrs):
        facility = attrs.get("facility")
        date = attrs.get("date")
        start = attrs.get("start_time")
        end = attrs.get("end_time")

        if not all([facility, date, start, end]):
            raise serializers.ValidationError(
                "facility, date, start_time and end_time are required."
            )

        # 1. Start must be before end
        if start >= end:
            raise serializers.ValidationError(
                {"end_time": "End time must be after start time."}
            )

        # 2. The slot must fall inside the facility's opening hours
        if start < facility.opening_time or end > facility.closing_time:
            raise serializers.ValidationError(
                "The booking must be within the facility's opening hours "
                f"({facility.opening_time} - {facility.closing_time})."
            )

        # 3. Whole hours only, at least 1 hour (keeps the demo simple)
        minutes = (datetime.combine(date, end) - datetime.combine(date, start)).total_seconds() / 60
        if minutes < 60:
            raise serializers.ValidationError("Bookings must be at least 1 hour.")
        if minutes % 60 != 0:
            raise serializers.ValidationError("Bookings must be in whole hours.")

        # 4. No past dates
        if date < timezone.localdate():
            raise serializers.ValidationError(
                {"date": "You cannot book a date in the past."}
            )

        # 5. NO DOUBLE BOOKING - reject any overlap with existing active bookings
        #    (two slots conflict when start < existing.end AND end > existing.start)
        overlaps = Booking.objects.filter(
            facility=facility,
            date=date,
            status__in=[Booking.Status.CONFIRMED, Booking.Status.COMPLETED],
            start_time__lt=end,
            end_time__gt=start,
        )
        if self.instance is not None:  # exclude self on updates
            overlaps = overlaps.exclude(pk=self.instance.pk)
        if overlaps.exists():
            raise serializers.ValidationError(
                "This time slot overlaps an existing booking. Please choose another time."
            )

        # 6. Compute the price server-side
        attrs["total_price"] = Decimal(str(minutes / 60)) * facility.price_per_hour
        return attrs

    def create(self, validated_data):
        # Re-check under a row lock so two simultaneous requests cannot
        # both book the same slot (the DB unique constraint is a final backstop).
        with transaction.atomic():
            facility = validated_data["facility"]
            date = validated_data["date"]
            start = validated_data["start_time"]
            end = validated_data["end_time"]

            locked_overlaps = (
                Booking.objects.select_for_update()
                .filter(
                    facility=facility,
                    date=date,
                    status__in=[Booking.Status.CONFIRMED, Booking.Status.COMPLETED],
                    start_time__lt=end,
                    end_time__gt=start,
                )
                .exists()
            )
            if locked_overlaps:
                raise serializers.ValidationError(
                    "Sorry, that slot was just booked by someone else."
                )
            # `customer` is read-only for clients; set it from the request here
            validated_data["customer"] = self.context["request"].user
            return super().create(validated_data)
