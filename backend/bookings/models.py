from django.conf import settings
from django.db import models

from facilities.models import Facility


class Booking(models.Model):
    """One reservation of a facility for a date and a time range."""

    class Status(models.TextChoices):
        CONFIRMED = "confirmed", "Confirmed"
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"  # past confirmed bookings

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookings"
    )
    facility = models.ForeignKey(Facility, on_delete=models.CASCADE, related_name="bookings")
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    total_price = models.DecimalField(max_digits=8, decimal_places=2)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.CONFIRMED
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["date", "start_time"]
        # NOTE: no unique_together / UniqueConstraint on the slot fields on purpose.
        # A hard constraint would also block REBOOKING a slot after a booking is
        # cancelled. Overlap protection lives in the serializer (+ row lock on
        # create), which also rejects partial overlaps, not just exact duplicates.

    def __str__(self):
        return f"{self.facility.name} | {self.date} {self.start_time}-{self.end_time} | {self.status}"

    def duration_hours(self):
        """Length of the booking in hours (float)."""
        from datetime import datetime

        start = datetime.combine(self.date, self.start_time)
        end = datetime.combine(self.date, self.end_time)
        return (end - start).total_seconds() / 3600
