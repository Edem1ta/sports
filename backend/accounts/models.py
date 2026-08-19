from django.contrib.auth.models import AbstractUser
from django.db import models

from .managers import CustomUserManager


class CustomUser(AbstractUser):
    """User model with a role field for Customer / Facility Owner."""

    class Role(models.TextChoices):
        CUSTOMER = "customer", "Customer"
        OWNER = "owner", "Facility Owner"

    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.CUSTOMER,
        help_text="customer = books facilities, owner = manages facilities",
    )

    objects = CustomUserManager()

    def __str__(self):
        return f"{self.username} ({self.role})"
