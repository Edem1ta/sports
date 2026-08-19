from rest_framework import mixins, permissions, viewsets

from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer


class ReviewViewSet(
    mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet
):
    """Create reviews (customers only) and list them per facility.

      GET /api/reviews/?facility=<id>
      POST /api/reviews/  {facility, rating, comment}
    """

    queryset = Review.objects.select_related("customer")
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_serializer_class(self):
        if self.action == "create":
            return ReviewCreateSerializer
        return ReviewSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        facility = self.request.query_params.get("facility")
        if facility:
            qs = qs.filter(facility_id=facility)
        return qs
