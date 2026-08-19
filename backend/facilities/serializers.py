from rest_framework import serializers

from .models import Facility


class FacilitySerializer(serializers.ModelSerializer):
    """Facility payload. `owner` and `image_url` are read-only for clients."""

    owner = serializers.CharField(source="owner.username", read_only=True)
    image_url = serializers.SerializerMethodField()
    rating_avg = serializers.SerializerMethodField()

    class Meta:
        model = Facility
        fields = [
            "id",
            "owner",
            "name",
            "sport_type",
            "location",
            "description",
            "price_per_hour",
            "opening_time",
            "closing_time",
            "image",
            "image_url",
            "rating_avg",
            "created_at",
        ]
        extra_kwargs = {
            "image": {"required": False, "allow_null": True},
            "opening_time": {"help_text": "Format HH:MM, e.g. 08:00"},
            "closing_time": {"help_text": "Format HH:MM, e.g. 22:00"},
        }

    def get_image_url(self, obj):
        """Absolute URL to the uploaded image (the frontend can use it directly)."""
        if not obj.image:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url

    def get_rating_avg(self, obj):
        reviews = obj.reviews.all()
        if not reviews:
            return None
        return round(sum(r.rating for r in reviews) / len(reviews), 1)

    def validate(self, attrs):
        # attrs holds parsed values; fall back to the instance for partial updates
        opening = attrs.get("opening_time", getattr(self.instance, "opening_time", None))
        closing = attrs.get("closing_time", getattr(self.instance, "closing_time", None))
        if opening and closing and opening >= closing:
            raise serializers.ValidationError(
                {"closing_time": "Closing time must be after opening time."}
            )
        return attrs
