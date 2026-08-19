from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from facilities.models import Facility


class Review(models.Model):
    """A customer's rating + comment for a facility, after completing a booking."""

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews"
    )
    facility = models.ForeignKey(Facility, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        # One-review-per-customer-per-facility is enforced in the serializer
        # (a DB UniqueConstraint here would trip DRF's UniqueTogetherValidator
        # because `customer` is read-only for API clients).

    def __str__(self):
        return f"{self.customer.username} -> {self.facility.name} ({self.rating}/5)"
