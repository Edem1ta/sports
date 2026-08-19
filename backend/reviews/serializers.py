from django.utils import timezone
from rest_framework import serializers

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    """Review payload. `customer_name` is a read-only convenience field."""

    customer_name = serializers.CharField(source="customer.username", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "customer", "customer_name", "facility", "rating", "comment", "created_at"]
        read_only_fields = ["customer", "created_at"]


class ReviewCreateSerializer(ReviewSerializer):
    """Write serializer: a customer may only review a facility they have a
    completed, past booking for, and only once per facility."""

    def validate(self, attrs):
        request = self.context["request"]
        user = request.user
        facility = attrs.get("facility")

        has_completed_booking = user.bookings.filter(
            facility=facility,
            status__in=["completed", "confirmed"],
            date__lt=timezone.localdate(),
        ).exists()
        if not has_completed_booking:
            raise serializers.ValidationError(
                "You can only review a facility after a completed booking."
            )

        already_reviewed = Review.objects.filter(customer=user, facility=facility).exists()
        if already_reviewed:
            raise serializers.ValidationError("You have already reviewed this facility.")
        return attrs

    def create(self, validated_data):
        validated_data["customer"] = self.context["request"].user
        return super().create(validated_data)
