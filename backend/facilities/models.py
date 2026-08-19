from django.conf import settings
from django.db import models


class Facility(models.Model):
    """A bookable sports facility, owned by a user with the `owner` role."""

    SPORT_CHOICES = [
        ("football", "Football"),
        ("basketball", "Basketball"),
        ("tennis", "Tennis"),
        ("volleyball", "Volleyball"),
        ("badminton", "Badminton"),
        ("padel", "Padel"),
        ("swimming", "Swimming"),
        ("other", "Other"),
    ]

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="facilities"
    )
    name = models.CharField(max_length=120)
    sport_type = models.CharField(max_length=30, choices=SPORT_CHOICES, default="other")
    location = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    price_per_hour = models.DecimalField(max_digits=8, decimal_places=2)
    opening_time = models.TimeField(help_text="Facility opens at this time, e.g. 08:00")
    closing_time = models.TimeField(help_text="Facility closes at this time, e.g. 22:00")
    image = models.ImageField(upload_to="facilities/", blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.name

    @property
    def image_url(self):
        """Relative URL to the image, or None when no image was uploaded."""
        if self.image:
            return self.image.url
        return None
